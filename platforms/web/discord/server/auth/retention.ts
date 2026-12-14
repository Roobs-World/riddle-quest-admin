import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onScheduleWithSentry} from "../../../../../firebase-functions/src/shared/sentryHandlers";
/** Bounded cleanup also works before Firestore TTL is enabled; permanent identity/receipt guards are excluded. */
export const cleanDiscordEphemeralRecords = onScheduleWithSentry("cleanDiscordEphemeralRecords", {
  schedule: "every 10 minutes", timeZone: "Etc/UTC", timeoutSeconds: 60, maxInstances: 1,
}, async () => {
  const db = admin.firestore();
  for (const collection of ["discordAuthorizationRequests", "discordAuthorizationQuota", "discordActivityRooms", "discordCommerceEvents"]) {
    const expired = await db.collection(collection).where("expiresAt", "<=", new Date()).limit(200).get();
    if (expired.empty) continue;
    const batch = db.batch(); expired.docs.forEach(snapshot => batch.delete(snapshot.ref, {lastUpdateTime: snapshot.updateTime}));
    await batch.commit();
  }
});
