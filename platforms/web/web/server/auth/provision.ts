import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {WEB_CHALLENGE_COLLECTION} from "./challenge";
import {WEB_IDENTITY_COLLECTION, webFirebaseUid, webIdentityId, readWebIdentityRecord, validWebGeneration, type WebIdentity} from "./identity";
import {createReservedWebUser} from "./user";

export class WebRecreationRequired extends Error {constructor() {super("explicit-recreation-required");}}
export class WebDeletionInProgress extends Error {constructor() {super("deletion-in-progress");}}
export async function consumeWebIdentityChallenge(input: {subject: string; nonceHash: string; challengeId: string; origin: string}) {
  if (!/^[a-f0-9]{48}$/u.test(input.challengeId)) throw new Error("invalid-challenge");
  const db = admin.firestore();
  const identityId = webIdentityId(input.subject);
  const providerRef = db.collection(WEB_IDENTITY_COLLECTION).doc(identityId);
  return db.runTransaction(async transaction => {
    const [challenge, provider] = await transaction.getAll(db.collection(WEB_CHALLENGE_COLLECTION).doc(input.challengeId), providerRef);
    const challengeData = challenge.data();
    if (!challengeData || challengeData.consumed === true || challengeData.origin !== input.origin ||
        challengeData.nonceHash !== input.nonceHash || !Number.isSafeInteger(challengeData.createdAtMs) ||
        challengeData.createdAtMs > Date.now() || challengeData.expiresAtMs <= Date.now() ||
        !["signin", "delete"].includes(challengeData.purpose) || typeof challengeData.recreate !== "boolean") throw new Error("invalid-challenge");
    const value = provider.data();
    if (provider.exists && (value?.provider !== "web" || value.identityId !== identityId || !validWebGeneration(value.accountGeneration))) {
      throw new Error("web-identity-conflict");
    }
    if (challengeData.purpose === "delete") {
      if (!value || !["active", "deleting"].includes(value.status) || typeof value.uid !== "string") throw new Error("web-no-active-account");
      if (!Number.isSafeInteger(value.generationStartedAtMs) || challengeData.createdAtMs < value.generationStartedAtMs ||
          value.accountGeneration > 1 && challengeData.createdAtMs <= value.lastDeletedAtMs) throw new Error("web-deletion-proof-expired");
      const identity: WebIdentity = {identityId, uid: value.uid, accountGeneration: value.accountGeneration, generationStartedAtMs: value.generationStartedAtMs};
      transaction.update(challenge.ref, {consumed: true});
      return {purpose: "delete" as const, identity};
    }
    if (value?.status === "deleting") throw new WebDeletionInProgress();
    if (provider.exists && value?.status !== "active") throw new Error("web-identity-unavailable");
    const generation = value?.accountGeneration ?? 1;
    let fresh = !provider.exists;
    // A proof begun before deletion cannot authenticate either the pending or a newly recreated generation.
    if (generation > 1 && (!Number.isSafeInteger(value?.lastDeletedAtMs) || challengeData.createdAtMs <= value!.lastDeletedAtMs)) {
      throw new WebRecreationRequired();
    }
    if (provider.exists && value?.uid === null) {
      if (!challengeData.recreate) throw new WebRecreationRequired();
      const priorUid = webFirebaseUid(identityId, generation - 1);
      if (value.lastDeletedUidHash !== createHash("sha256").update(priorUid).digest("hex") ||
          (await transaction.get(getJestAccountDeletionRef(db, priorUid))).data()?.cleanupComplete !== true) throw new Error("web-deletion-incomplete");
      fresh = true;
    }
    const uid = webFirebaseUid(identityId, generation);
    const [profile, deletion] = await transaction.getAll(db.doc(`users/${uid}`), getJestAccountDeletionRef(db, uid));
    assertJestAccountActive(deletion);
    let identity: WebIdentity;
    if (fresh) {
      if (profile.exists) throw new Error("web-identity-conflict");
      identity = {identityId, uid, accountGeneration: generation, generationStartedAtMs: Date.now()};
      transaction.set(providerRef, {...value, ...identity, provider: "web", status: "active"});
      transaction.create(profile.ref, createReservedWebUser(transaction, db, identity));
    } else {
      identity = readWebIdentityRecord(value, identityId);
      if (identity.uid !== uid || profile.data()?.webIdentityId !== identityId || profile.data()?.webAccountGeneration !== generation) throw new Error("web-profile-unavailable");
    }
    transaction.update(challenge.ref, {consumed: true});
    return {purpose: "signin" as const, identity};
  });
}
