import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onProtectedJsonRequestWithSentry} from "../../../../../firebase-functions/src/shared/protectedJsonHttp";
import {runWithJestAccountOperationLease} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {gameJoltAuthConfig, gameJoltUidSecret, gameJoltPrivateKey} from "../auth/config";
import {assertGameJoltClaims, gameJoltIdentityId, readActiveGameJoltIdentity, GAMEJOLT_IDENTITY_COLLECTION, isGameJoltUid, validGameJoltGeneration} from "../auth/identity";
import {parseGameJoltCredentials, providerCredentials, readGameJoltPublicUser, verifyGameJoltCredentials} from "../auth/proof";
import {acceptGameJoltIdentityRequest, consumeGameJoltIdentityQuota, GAMEJOLT_MAX_BODY_BYTES} from "../auth/http";
import {gameJoltRequest, GameJoltRejected, withGameJoltRequestDeadline} from "./client";
import {deliverGameJoltAwards} from "./delivery";
import {deleteGameJoltAccountGeneration} from "../auth/deletion";
import {gameJoltVerificationEpoch} from "../auth/provision";

export const gameJoltNative = onProtectedJsonRequestWithSentry("gameJoltNative", {
  region: ["us-central1", "europe-west1"], minInstances: 0, timeoutSeconds: 120, invoker: "public",
  secrets: [gameJoltUidSecret, gameJoltPrivateKey],
}, async (request, response) => withGameJoltRequestDeadline(async () => {
  try {
    const body = request.body as Record<string, unknown>;
    const credentials = parseGameJoltCredentials(body);
    if (Object.keys(body).some(key => !["username", "gameToken", "idToken", "operation", "value", "key"].includes(key)) ||
        (body.operation !== "resumeDeletion" && (typeof body.idToken !== "string" || body.idToken.length > 40_000)) || typeof body.operation !== "string") throw new Error("invalid-request");
    if (!await consumeGameJoltIdentityQuota(request.ip ?? "unknown", gameJoltUidSecret.value())) {
      response.status(429).json({error: "rate-limited"}); return;
    }
    const gameId = gameJoltAuthConfig().gameId;
    const candidate = await readGameJoltPublicUser(credentials);
    const identityId = gameJoltIdentityId(gameId, candidate.userId);
    const providerRef = admin.firestore().collection(GAMEJOLT_IDENTITY_COLLECTION).doc(identityId);
    const observedProvider = await providerRef.get();
    const verifiedEpoch = gameJoltVerificationEpoch(observedProvider);
    const user = await verifyGameJoltCredentials(credentials);
    if (user.userId !== candidate.userId) throw new Error("gamejolt-identity-changed");
    if (body.operation === "resumeDeletion") {
      // Fresh native proof can finish only a deletion already fenced by its authenticated owner.
      const provider = observedProvider.data();
      if (provider?.status !== "deleting" || provider.provider !== "gamejolt" || provider.gameId !== gameId ||
          provider.identityId !== identityId || typeof provider.uid !== "string" || !isGameJoltUid(provider.uid) ||
          !validGameJoltGeneration(provider.accountGeneration)) throw new Error("no-pending-deletion");
      await deleteGameJoltAccountGeneration({uid: provider.uid, accountGeneration: provider.accountGeneration, identityId}, credentials, verifiedEpoch);
      response.json({deleted: true}); return;
    }
    // Deletion retries may follow Firebase Auth removal; the signed, unexpired UID remains bound
    // to fresh native proof and the retained generation tombstone. Ordinary operations check revocation.
    const claims = await admin.auth().verifyIdToken(body.idToken as string, body.operation !== "deleteAccount");
    const generation = assertGameJoltClaims(claims.uid, claims);
    if (body.operation === "deleteAccount") {
      await deleteGameJoltAccountGeneration({uid: claims.uid, accountGeneration: generation, identityId}, credentials, verifiedEpoch);
      response.json({deleted: true}); return;
    }
    const result = await runWithJestAccountOperationLease(claims.uid, 120, async () => {
      const db = admin.firestore();
      const identity = await db.runTransaction(async transaction => {
        if (gameJoltVerificationEpoch(await transaction.get(providerRef)) !== verifiedEpoch) throw new Error("gamejolt-verification-epoch-changed");
        return readActiveGameJoltIdentity(transaction, db, {identityId, gameId, uid: claims.uid, accountGeneration: generation});
      });
      const native = providerCredentials(credentials);
      switch (body.operation) {
        case "open": return gameJoltRequest("sessions/open/", native);
        case "active": case "idle": return gameJoltRequest("sessions/ping/", {...native, status: body.operation});
        case "close": return gameJoltRequest("sessions/close/", native);
        case "friends": {
          const result = await gameJoltRequest("friends/", native);
          const ids = Array.isArray(result.friends) ? result.friends.map(row => String(row.friend_id)).filter(id => /^[1-9][0-9]{0,15}$/u.test(id)).slice(0, 50) : [];
          if (!ids.length) return {users: []};
          const users = await gameJoltRequest("users/", {user_id: ids.join(",")});
          return {users: Array.isArray(users.users) ? users.users.map(row => ({id: String(row.id), username: String(row.username).slice(0, 100)})) : []};
        }
        case "catalog": {
          const [tables, trophies, time] = await Promise.all([gameJoltRequest("scores/tables/"), gameJoltRequest("trophies/", native), gameJoltRequest("time/")]);
          const table = process.env.GAMEJOLT_SCORE_TABLE_ID ?? "";
          const profile = (await db.doc(`users/${identity.uid}`).get()).data();
          const sort = Number.isSafeInteger(profile?.stats?.totalScore) ? profile!.stats.totalScore : 0;
          const ranked = /^[1-9][0-9]{0,11}$/u.test(table) ? await gameJoltRequest("scores/get-rank/", {table_id: table, sort: String(sort)}) : null;
          return {tables: tables.tables, trophies: trophies.trophies, timestamp: time.timestamp, rank: ranked?.rank ?? null};
        }
        case "leaderboard": {
          const table = process.env.GAMEJOLT_SCORE_TABLE_ID ?? "";
          if (!/^[1-9][0-9]{0,11}$/u.test(table)) return {scores: []};
          const scores = await gameJoltRequest("scores/", {table_id: table, limit: "25"});
          return {scores: scores.scores};
        }
        case "syncAwards": return deliverGameJoltAwards(identity, credentials);
        case "read": case "write": case "remove": {
          if (body.key !== "preferences" && body.key !== "player") throw new Error("invalid-save-key");
          const key = `rq:${identity.uid}:${generation}:${body.key}`;
          if (body.operation === "write") {
            if (typeof body.value !== "string" || Buffer.byteLength(body.value, "utf8") > 80_000) throw new Error("invalid-save");
            JSON.parse(body.value);
            await gameJoltRequest("data-store/set/", {...native, key, data: body.value}); return {saved: true};
          }
          try {
            const result = await gameJoltRequest(body.operation === "read" ? "data-store/" : "data-store/remove/", {...native, key});
            return {data: body.operation === "read" ? result.data : null};
          } catch (error) {if (error instanceof GameJoltRejected && error.missingKey) return {data: null}; throw error;}
        }
        default: throw new Error("unsupported-gamejolt-operation");
      }
    });
    response.json(result);
  } catch {
    // Never log request bodies, provider errors, Firebase bearer tokens, or native credentials.
    response.status(400).json({error: "gamejolt-operation-unavailable"});
  }
}), {maxDecodedBodyBytes: GAMEJOLT_MAX_BODY_BYTES, acceptRequest: acceptGameJoltIdentityRequest});
