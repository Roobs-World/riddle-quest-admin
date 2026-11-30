import {z} from "zod";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {runWithJestAccountOperationLease} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {SUPPORTED_LOCALES} from "../../../../../src/localization/locales";

const preferences = z.object({locale: z.enum(SUPPORTED_LOCALES).optional(), muted: z.boolean().optional(),
  reducedMotion: z.boolean().optional(), onboardingComplete: z.boolean().optional(), firstMilestoneMarked: z.boolean().optional(),
  presenceEnabled: z.boolean().optional(), registrationPromptDismissedAt: z.number().int().nonnegative().optional()}).strict();
const keys = z.enum(["preferences", "player"]);
const projection = z.object({schemaVersion: z.literal(1), updatedAt: z.number().int().nonnegative(),
  profile: z.unknown().optional(), activeGame: z.record(z.string(), z.unknown()).nullable().optional()}).strict();

/** Recovery drafts are never imported into canonical progress, balances or rewards. */
export async function gamePixStorage(uid: string, operation: string, payload: unknown): Promise<unknown> {
  const input = operation === "storage.write" ? z.object({key: keys, value: z.unknown()}).strict().parse(payload)
    : z.object({key: keys}).strict().parse(payload);
  const ref = admin.firestore().doc(`users/${uid}/platformState/gamepix-${input.key}`);
  return runWithJestAccountOperationLease(uid, 60, async () => {
    if (operation === "storage.read") return {value: (await ref.get()).data()?.value ?? null};
    if (operation === "storage.remove") {await ref.delete(); return {success: true};}
    if (!("value" in input) || Buffer.byteLength(JSON.stringify(input.value), "utf8") > 48 * 1024) {
      throw new Error("gamepix-storage-invalid");
    }
    const parsed = input.key === "preferences" ? preferences.parse(input.value) : projection.parse(input.value);
    if (parsed === null) throw new Error("gamepix-storage-invalid");
    // Profile projection is reloaded from authority; only the recoverable input draft is retained.
    const value = input.key === "player" && "schemaVersion" in parsed
      ? {schemaVersion: parsed.schemaVersion, updatedAt: parsed.updatedAt, ...(parsed.activeGame === undefined ? {} : {activeGame: parsed.activeGame})}
      : parsed;
    await ref.set({value, updatedAt: admin.firestore.FieldValue.serverTimestamp()});
    return {success: true};
  });
}
