import {getAppCheck} from "firebase-admin/app-check";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onProtectedJsonRequestWithSentry} from "../../../../../firebase-functions/src/shared/protectedJsonHttp";
import {runWithJestAccountOperationLease} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {gameJoltAuthConfig, gameJoltUidSecret, gameJoltPrivateKey, requireGameJoltUidSecret, GAMEJOLT_APP_CHECK_TTL_MS} from "./config";
import {readActiveGameJoltIdentity, gameJoltIdentityId, GAMEJOLT_IDENTITY_COLLECTION} from "./identity";
import {provisionGameJoltIdentity, GameJoltRecreationRequired, readGameJoltVerificationEpoch} from "./provision";
import {parseGameJoltCredentials, readGameJoltPublicUser, verifyGameJoltCredentials} from "./proof";
import {acceptGameJoltIdentityRequest, consumeGameJoltIdentityQuota, GAMEJOLT_MAX_BODY_BYTES} from "./http";
import {withGameJoltRequestDeadline} from "../api/client";

export const exchangeGameJoltIdentity = onProtectedJsonRequestWithSentry("exchangeGameJoltIdentity", {
  region: ["us-central1", "europe-west1"], minInstances: 0, timeoutSeconds: 60, invoker: "public",
  secrets: [gameJoltUidSecret, gameJoltPrivateKey],
}, async (request, response) => withGameJoltRequestDeadline(async () => {
  try {
    const config = gameJoltAuthConfig();
    const secret = requireGameJoltUidSecret(gameJoltUidSecret.value());
    const proof = parseGameJoltCredentials(request.body);
    if (Object.keys(request.body).some(key => !["username", "gameToken", "recreate"].includes(key)) ||
        typeof request.body.recreate !== "boolean") throw new Error("invalid-request");
    if (!await consumeGameJoltIdentityQuota(request.ip ?? "unknown", secret)) {
      response.status(429).json({error: "rate-limited"}); return;
    }
    const candidate = await readGameJoltPublicUser(proof);
    const epoch = await readGameJoltVerificationEpoch(config.gameId, candidate.userId);
    const verified = await verifyGameJoltCredentials(proof);
    if (verified.userId !== candidate.userId) throw new Error("gamejolt-identity-changed");
    const provider = await admin.firestore().collection(GAMEJOLT_IDENTITY_COLLECTION).doc(gameJoltIdentityId(config.gameId, verified.userId)).get();
    if (provider.data()?.status === "deleting") {response.status(409).json({error: "deletion-in-progress"}); return;}
    const identity = await provisionGameJoltIdentity(config.gameId, verified.userId, secret, proof.gameToken, request.body.recreate, epoch);
    const credentials = await runWithJestAccountOperationLease(identity.uid, 60, async () => {
      const [customToken, appCheck] = await Promise.all([
        admin.auth().createCustomToken(identity.uid, {provider: "gamejolt", accountGeneration: identity.accountGeneration}),
        getAppCheck().createToken(config.firebaseAppId, {ttlMillis: GAMEJOLT_APP_CHECK_TTL_MS}),
      ]);
      await admin.firestore().runTransaction(transaction => readActiveGameJoltIdentity(transaction, admin.firestore(), identity));
      return {customToken, appCheckToken: appCheck.token, appCheckExpiresInMs: appCheck.ttlMillis,
        uid: identity.uid, accountGeneration: identity.accountGeneration, username: verified.username};
    });
    response.json(credentials);
  } catch (error) {
    // Provider exceptions can include bearer credentials; never forward or log their contents.
    response.status(error instanceof GameJoltRecreationRequired ? 409 : 401)
      .json({error: error instanceof GameJoltRecreationRequired ? "rotated-token-and-recreation-required" : "invalid-identity"});
  }
}, 45_000), {maxDecodedBodyBytes: GAMEJOLT_MAX_BODY_BYTES, acceptRequest: acceptGameJoltIdentityRequest});
