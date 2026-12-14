import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {deleteAccountForUser} from "../../../../../firebase-functions/src/profile/accountDeletion/deleteAccountData";
import {getJestAccountDeletionRef, assertNoActiveJestAccountOperations} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {retireWebStripeCheckouts} from "../commerce/deletion";
import {prepareWebFinancialDeletion} from "../commerce/accountLedger";
import {WEB_MAX_GENERATION} from "./config";
import {WEB_IDENTITY_COLLECTION, isWebUid, validWebGeneration} from "./identity";

export async function deleteWebAccountGeneration(uid: string, generation: number): Promise<void> {
  if (!isWebUid(uid) || !validWebGeneration(generation)) throw new Error("invalid-web-deletion");
  const db = admin.firestore();
  const uidHash = createHash("sha256").update(uid).digest("hex");
  const guard = getJestAccountDeletionRef(db, uid);
  const matches = await db.collection(WEB_IDENTITY_COLLECTION).where("uid", "==", uid).limit(2).get();
  if (matches.empty) {
    const completed = await db.collection(WEB_IDENTITY_COLLECTION).where("lastDeletedUidHash", "==", uidHash).limit(2).get();
    if (completed.size !== 1 || completed.docs[0].data().provider !== "web" ||
        (await guard.get()).data()?.cleanupComplete !== true) throw new Error("web-deletion-unavailable");
    return;
  }
  if (matches.size !== 1) throw new Error("web-identity-conflict");
  const ref = matches.docs[0].ref;
  const valid = (value: FirebaseFirestore.DocumentData | undefined) => value?.provider === "web" && value.identityId === ref.id &&
    /^web_[a-f0-9]{64}$/u.test(ref.id) && value.uid === uid && value.accountGeneration === generation;
  await db.runTransaction(async transaction => {
    const value = (await transaction.get(ref)).data();
    if (!valid(value) || !["active", "deleting"].includes(value!.status)) throw new Error("web-identity-conflict");
    if (value!.status === "active") transaction.update(ref, {status: "deleting"});
  });
  await guard.set({schemaVersion: 1, recreationBlocked: true, deletedAt: admin.firestore.FieldValue.serverTimestamp()}, {merge: true});
  await assertNoActiveJestAccountOperations(guard);
  await prepareWebFinancialDeletion(ref.id, uid, generation);
  await retireWebStripeCheckouts(uid, generation);
  await deleteAccountForUser(uid);
  await db.runTransaction(async transaction => {
    const [provider, deleted] = await transaction.getAll(ref, guard);
    if (!valid(provider.data()) || provider.data()?.status !== "deleting" || deleted.data()?.cleanupComplete !== true) throw new Error("web-deletion-incomplete");
    transaction.update(ref, {uid: null, accountGeneration: Math.min(generation + 1, WEB_MAX_GENERATION), generationStartedAtMs: null,
      status: generation === WEB_MAX_GENERATION ? "exhausted" : "active", lastDeletedUidHash: uidHash, lastDeletedAtMs: Date.now()});
  });
}
