import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {deleteAccountForUser} from "../../../../../firebase-functions/src/profile/accountDeletion/deleteAccountData";
import {getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {DISCORD_MAX_GENERATION, discordApplicationId} from "./config";
import {DISCORD_IDENTITIES, isDiscordUid, validDiscordGeneration} from "./identity";

/** A verified Firebase account may delete only its own server-bound generation. */
export async function deleteDiscordAccountGeneration(identity: {uid: string; accountGeneration: number}): Promise<number> {
  if (!isDiscordUid(identity.uid) || !validDiscordGeneration(identity.accountGeneration)) throw new Error("invalid-discord-deletion");
  const db = admin.firestore();
  const applicationId = discordApplicationId();
  const uidHash = createHash("sha256").update(identity.uid).digest("hex");
  const exhausted = identity.accountGeneration === DISCORD_MAX_GENERATION;
  const nextGeneration = exhausted ? identity.accountGeneration : identity.accountGeneration + 1;
  const matches = await db.collection(DISCORD_IDENTITIES).where("uid", "==", identity.uid).limit(2).get();
  if (matches.empty) {
    const completed = await db.collection(DISCORD_IDENTITIES).where("lastDeletedUidHash", "==", uidHash).limit(2).get();
    const value = completed.size === 1 ? completed.docs[0].data() : undefined;
    const guard = await getJestAccountDeletionRef(db, identity.uid).get();
    if (value?.provider !== "discord" || value.applicationId !== applicationId || value.identityId !== completed.docs[0]?.id ||
        value.accountGeneration !== nextGeneration || value.status !== (exhausted ? "exhausted" : "active") ||
        value.lastDeletedUidHash !== uidHash || guard.data()?.cleanupComplete !== true) throw new Error("discord-deletion-unavailable");
    return nextGeneration;
  }
  if (matches.size !== 1) throw new Error("discord-identity-conflict");
  const ref = matches.docs[0].ref;
  const valid = (value: FirebaseFirestore.DocumentData | undefined) => value?.provider === "discord" &&
    value.applicationId === applicationId && value.identityId === ref.id && /^discord_[a-f0-9]{64}$/u.test(ref.id) &&
    value.uid === identity.uid && value.accountGeneration === identity.accountGeneration;
  await db.runTransaction(async transaction => {
    const value = (await transaction.get(ref)).data();
    if (!valid(value) || !["active", "deleting"].includes(value!.status)) throw new Error("discord-identity-conflict");
    if (value!.status === "active") transaction.update(ref, {status: "deleting", deletionStartedAt: admin.firestore.FieldValue.serverTimestamp()});
  });
  await deleteAccountForUser(identity.uid);
  await db.runTransaction(async transaction => {
    const [provider, guard] = await transaction.getAll(ref, getJestAccountDeletionRef(db, identity.uid));
    if (!valid(provider.data()) || provider.data()?.status !== "deleting" || guard.data()?.cleanupComplete !== true) {
      throw new Error("discord-deletion-incomplete");
    }
    transaction.update(ref, {uid: null, accountGeneration: nextGeneration, generationStartedAtMs: null,
      status: exhausted ? "exhausted" : "active", lastDeletedUidHash: uidHash,
      lastDeletedAt: admin.firestore.FieldValue.serverTimestamp(), deletionStartedAt: admin.firestore.FieldValue.delete()});
  });
  return nextGeneration;
}
