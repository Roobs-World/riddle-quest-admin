import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {UnlockedAchievementSchema} from "../../../../../firebase-functions/src/validation/firestoreSchemas";
import {gameJoltRequest, assertGameJoltRequestTime, GameJoltDeadlineError} from "./client";
import {providerCredentials, type GameJoltCredentials} from "../auth/proof";
import type {GameJoltIdentity} from "../auth/identity";

/** Maps configured native IDs to values already committed by canonical game transactions. */
export async function deliverGameJoltAwards(identity: GameJoltIdentity, credentials: GameJoltCredentials) {
  const db = admin.firestore();
  const profile = (await db.doc(`users/${identity.uid}`).get()).data();
  if (!profile || profile.gameJoltAccountGeneration !== identity.accountGeneration) throw new Error("gamejolt-profile-unavailable");
  const earned = new Set(UnlockedAchievementSchema.array().parse(profile.unlockedAchievements ?? [])
    .map(entry => entry.achievementId));
  const native = providerCredentials(credentials);
  const table = process.env.GAMEJOLT_SCORE_TABLE_ID ?? "";
  const score = profile.stats?.totalScore;
  let scoreStatus = "unconfigured";
  if (/^[1-9][0-9]{0,11}$/u.test(table) && Number.isSafeInteger(score) && score > 0) {
    assertGameJoltRequestTime();
    const marker = createHash("sha256").update(`${identity.uid}\0${table}\0${score}`).digest("hex");
    const ref = db.collection("users").doc(identity.uid).collection("gameJoltDeliveries").doc(marker);
    const claimed = await db.runTransaction(async transaction => {
      const record = await transaction.get(ref);
      if (record.exists && record.data()?.status !== "deferred") return false;
      transaction.set(ref, {status: "pending", table, score, createdAt: admin.firestore.FieldValue.serverTimestamp()});
      return true;
    });
    if (claimed) {
      try {
        await gameJoltRequest("scores/add/", {...native, table_id: table, score: `${score} Points`, sort: String(score), extra_data: marker});
        await ref.update({status: "delivered"}); scoreStatus = "delivered";
      } catch (error) {
        scoreStatus = error instanceof GameJoltDeadlineError ? "deferred" : "uncertain";
        await ref.update({status: scoreStatus});
      }
    } else {
      scoreStatus = (await ref.get()).data()?.status ?? "uncertain";
      if (scoreStatus !== "delivered") {
        const result = await gameJoltRequest("scores/", {...native, table_id: table, limit: "100"});
        if (Array.isArray(result.scores) && result.scores.some(row => row?.extra_data === marker && Number(row.sort) === score)) {
          await ref.update({status: "delivered"}); scoreStatus = "delivered";
        }
        // API 1.2 has no score idempotency key. Uncertain writes are reconciled, never blindly resent.
      }
    }
  }
  const raw: unknown = JSON.parse(process.env.GAMEJOLT_TROPHY_MAP_JSON ?? "{}");
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || Object.keys(raw).length > 100) throw new Error("invalid-gamejolt-trophies");
  const ids = Object.entries(raw).filter(([achievement, id]) => earned.has(achievement) && typeof id === "string" && /^[1-9][0-9]{0,11}$/u.test(id));
  let pending = 0;
  for (const [achievement, id] of ids) {
    const ref = db.collection("users").doc(identity.uid).collection("gameJoltDeliveries").doc(`trophy_${id}`);
    if ((await ref.get()).data()?.status === "delivered") continue;
    // Keep provider calls below the HTTP function deadline even at their per-call timeout.
    if (++pending > 2) break;
    assertGameJoltRequestTime();
    const result = await gameJoltRequest("trophies/", {...native, trophy_id: id as string});
    if (!Array.isArray(result.trophies) || result.trophies.length !== 1) throw new Error("invalid-gamejolt-trophy");
    const achieved = result.trophies[0].achieved;
    if (achieved === false || achieved === "false") await gameJoltRequest("trophies/add-achieved/", {...native, trophy_id: id as string});
    else if (!achieved) throw new Error("invalid-gamejolt-trophy");
    await ref.set({status: "delivered", achievement, trophyId: id});
  }
  return {scoreStatus};
}
