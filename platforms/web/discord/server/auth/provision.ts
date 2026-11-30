import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {DISCORD_IDENTITIES, discordFirebaseUid, discordIdentityId, validDiscordGeneration, readDiscordIdentityForUid, type DiscordIdentity} from "./identity";
import {createReservedDiscordUser} from "./user";

/** The server-created PKCE nonce predates the code; deletion invalidates every older nonce. */
export async function provisionDiscordIdentity(applicationId: string, discordUserId: string, secret: string, issuedAtMs: number, recreate: boolean): Promise<DiscordIdentity> {
  const db = admin.firestore(); const identityId = discordIdentityId(applicationId, discordUserId);
  const providerRef = db.collection(DISCORD_IDENTITIES).doc(identityId);
  return db.runTransaction(async transaction => {
    const provider = await transaction.get(providerRef); const value = provider.data();
    const generation = provider.exists ? value?.accountGeneration : 1;
    if (!validDiscordGeneration(generation) || provider.exists && (value?.provider !== "discord" || value.identityId !== identityId ||
      value.applicationId !== applicationId || value.discordUserId !== discordUserId || value.status !== "active")) throw new Error("discord-identity-unavailable");
    if (generation > 1) {
      const deletedAt = value?.lastDeletedAt?.toMillis?.();
      if (!Number.isSafeInteger(deletedAt) || issuedAtMs <= deletedAt) throw new Error("discord-fresh-authorization-required");
    }
    const uid = discordFirebaseUid(identityId, generation, secret);
    if (provider.exists && value?.uid !== null) {
      if (value?.uid !== uid) throw new Error("discord-identity-conflict");
      return readDiscordIdentityForUid(transaction, db, uid, generation);
    }
    if (provider.exists) {
      if (!recreate) throw new Error("discord-account-deleted");
      const priorUid = discordFirebaseUid(identityId, generation - 1, secret);
      const deletion = await transaction.get(getJestAccountDeletionRef(db, priorUid));
      if (value?.lastDeletedUidHash !== createHash("sha256").update(priorUid).digest("hex") || deletion.data()?.cleanupComplete !== true) throw new Error("discord-deletion-incomplete");
    }
    const [profile, deletion] = await transaction.getAll(db.doc(`users/${uid}`), getJestAccountDeletionRef(db, uid));
    assertJestAccountActive(deletion);
    if (profile.exists) throw new Error("discord-identity-conflict");
    const identity: DiscordIdentity = {uid, identityId, applicationId, discordUserId, accountGeneration: generation, generationStartedAtMs: Date.now()};
    transaction.set(providerRef, {...identity, provider: "discord", status: "active"}, {merge: true});
    transaction.create(profile.ref, createReservedDiscordUser(transaction, db, identity));
    return identity;
  });
}
