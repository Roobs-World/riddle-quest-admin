import {createHash, randomUUID} from "node:crypto";
import {HttpsError} from "firebase-functions/v2/https";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onCallWithSentry} from "../../../../../firebase-functions/src/shared/sentryHandlers";
import {browserCallableSecurityOptions} from "../../../../../firebase-functions/src/shared/callableSecurity";
import {assertRaceAccess} from "../../../../../firebase-functions/src/race/access/raceRollout";
import {joinLiveRaceForUser} from "../../../../../firebase-functions/src/race/live/raceLiveService";
import {getLiveRaceChallengeForUser} from "../../../../../firebase-functions/src/race/invitations/raceLiveInvitation";
import {JoinLiveRaceSchema, LiveRaceViewSchema} from "../../../../../src/races/contracts/index";
import {assertDiscordClaims, readDiscordIdentityForUid} from "../auth/identity";
import {discordBotToken} from "../auth/config";
import {validDiscordInstance, verifyDiscordMembership} from "./membership";

/** Every live seat is discovered from verified native membership, never a client challenge/roster. */
export const joinDiscordActivityRace = onCallWithSentry("joinDiscordActivityRace", {
  ...browserCallableSecurityOptions, region: "europe-west1", secrets: [discordBotToken],
}, async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Authentication required.");
  const uid = request.auth.uid; const generation = assertDiscordClaims(uid, request.auth.token);
  const instanceId = request.auth.token.discordInstanceId;
  if (!validDiscordInstance(instanceId)) throw new HttpsError("permission-denied", "Discord Activity is unavailable.");
  const input = JoinLiveRaceSchema.parse(request.data);
  if (input.challengeId || input.rematchOfTicketId || input.facebookContextId || input.resumeTicketId || input.expectedOwnerId && input.expectedOwnerId !== uid) {
    throw new HttpsError("invalid-argument", "Join the current Discord Activity lobby.");
  }
  const db = admin.firestore();
  const identity = await db.runTransaction(transaction => readDiscordIdentityForUid(transaction, db, uid, generation));
  await verifyDiscordMembership(instanceId, identity.discordUserId);
  await assertRaceAccess(uid, input.locale);
  const roomId = createHash("sha256").update(`${identity.applicationId}\0${instanceId}\0${input.locale}\0${input.categoryId}`).digest("hex");
  const ref = db.doc(`discordActivityRooms/${roomId}`);
  const initial = await ref.get(); const existing = initial.data();
  if (typeof existing?.challengeId === "string") {
    try {
      const challenge = await getLiveRaceChallengeForUser(uid, existing.challengeId);
      if (["available", "accepted", "own"].includes(challenge.status)) {
        return LiveRaceViewSchema.parse(await joinLiveRaceForUser(uid, {...input, createChallenge: undefined, waitForPlayer: undefined,
          challengeId: challenge.challengeId, expectedOwnerId: uid, retirementAware: true}));
      }
    } catch (error) {
      // Only an unavailable/expired invitation releases discovery. Infrastructure failures do not fork a lobby.
      if (!(error instanceof HttpsError) || !["not-found", "failed-precondition"].includes(error.code)) throw error;
    }
  }
  const candidate = randomUUID();
  const selected = await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref); const room = snapshot.data();
    if (snapshot.exists !== initial.exists || snapshot.exists && !snapshot.updateTime?.isEqual(initial.updateTime!)) {
      throw new HttpsError("aborted", "The Activity lobby changed. Try again.");
    }
    if (room?.state === "preparing" && room.expiresAt?.toMillis?.() > Date.now()) {
      if (room.creatorUid !== uid || room.requestId !== input.requestId) throw new HttpsError("aborted", "Another player is preparing the lobby. Try again.");
      return room.epoch as string;
    }
    transaction.set(ref, {state: "preparing", epoch: candidate, creatorUid: uid, requestId: input.requestId,
      expiresAt: new Date(Date.now() + 90_000)});
    return candidate;
  });
  const view = LiveRaceViewSchema.parse(await joinLiveRaceForUser(uid, {...input, createChallenge: true, waitForPlayer: undefined,
    expectedOwnerId: uid, retirementAware: true, requiresReady: true}));
  if (!view.challengeId) throw new HttpsError("failed-precondition", "Finish the current race before opening an Activity lobby.");
  await db.runTransaction(async transaction => {
    const room = await transaction.get(ref);
    if (room.data()?.epoch !== selected || room.data()?.creatorUid !== uid) throw new HttpsError("aborted", "The Activity lobby changed.");
    transaction.update(ref, {state: "ready", challengeId: view.challengeId, expiresAt: new Date(Date.now() + 86_400_000)});
  });
  return view;
});
