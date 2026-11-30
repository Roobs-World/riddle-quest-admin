import {logger} from "firebase-functions/v2";
import {CallableRequest, HttpsError} from "firebase-functions/v2/https";
import {browserCallableSecurityOptions} from "../../shared/callableSecurity";
import {captureException} from "../../shared/sentry";
import {getSafeErrorMetadata} from "../../shared/errorMetadata";
import {deleteAccountForUser} from "./deleteAccountData";
import {onCallWithSentry} from "../../shared/sentryHandlers";
import {isJestAccountDeletionBusyError} from "../../shared/accountDeletion";
import {isJestFirebaseUid, jestFirebaseUid, jestGenerationFromClaims} from "../../../../platforms/web/jest/server/jestSecurity";
import {deleteJestAccountGeneration} from "../../../../platforms/web/jest/server/jestAccountLifecycle";
import {isFacebookFirebaseUid} from "../../../../platforms/web/facebook/server/facebookSecurity";
import {deleteFacebookAccountGeneration} from "../../../../platforms/web/facebook/server/facebookAccountDeletion";
import {defineSecret} from "firebase-functions/params";
import {isCrazyGamesUid, assertCrazyGamesClaims} from "../../../../platforms/web/crazygames/server/auth/identity";
import {deleteCrazyGamesAccountGeneration} from "../../../../platforms/web/crazygames/server/auth/deletion";
import {isWebUid, assertWebClaims} from "../../../../platforms/web/web/server/auth/identity";
import {deleteWebAccountGeneration} from "../../../../platforms/web/web/server/auth/deletion";
import {webStripeSecretKey} from "../../../../platforms/web/web/server/commerce/config";
import {isDiscordUid, assertDiscordClaims} from "../../../../platforms/web/discord/server/auth/identity";
import {deleteDiscordAccountGeneration} from "../../../../platforms/web/discord/server/auth/deletion";
import {isGameJoltUid, assertGameJoltClaims} from "../../../../platforms/web/gamejolt/server/auth/identity";

/** Provides facebook uid secret behavior. */
const facebookUidSecret = defineSecret("FACEBOOK_UID_SECRET");

/** Callable boundary for permanent Riddle Quest account deletion. */
export const deleteAccount = onCallWithSentry(
  "deleteAccount",
  {
    ...browserCallableSecurityOptions,
    timeoutSeconds: 540,
    secrets: [facebookUidSecret, webStripeSecretKey],
  },
  async (request: CallableRequest<unknown>) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "The function must be called while authenticated.");
    /** Provides jest player id behavior. */
    const jestPlayerId =
      typeof request.auth.token?.jestPlayerId === "string" && request.auth.token.jestPlayerId.length > 0
        ? request.auth.token.jestPlayerId
        : undefined;
    if (isJestFirebaseUid(request.auth.uid) && !jestPlayerId) {
      throw new HttpsError("failed-precondition", "Refresh the Jest session before deleting this account.");
    }
    if (jestPlayerId && jestFirebaseUid(jestPlayerId, jestGenerationFromClaims(request.auth.token)) !== request.auth.uid) {
      throw new HttpsError("failed-precondition", "The authenticated Jest identity is inconsistent.");
    }
    /** Provides facebook generation behavior. */
    const facebookGeneration =
      request.auth.token?.provider === "facebook" && Number.isSafeInteger(request.auth.token.accountGeneration)
        ? (request.auth.token.accountGeneration as number)
        : undefined;
    if (isFacebookFirebaseUid(request.auth.uid) && facebookGeneration === undefined) {
      throw new HttpsError("failed-precondition", "Refresh the Facebook session before deleting this account.");
    }
    if (facebookGeneration !== undefined && !isFacebookFirebaseUid(request.auth.uid)) {
      throw new HttpsError("failed-precondition", "The authenticated Facebook identity is inconsistent.");
    }
    try {
      if (isWebUid(request.auth.uid) || request.auth.token.provider === "web") {
        await deleteWebAccountGeneration(request.auth.uid, assertWebClaims(request.auth.uid, request.auth.token));
      } else if (isDiscordUid(request.auth.uid) || request.auth.token.provider === "discord") {
        await deleteDiscordAccountGeneration({uid: request.auth.uid, accountGeneration: assertDiscordClaims(request.auth.uid, request.auth.token)});
      } else if (isGameJoltUid(request.auth.uid) || request.auth.token.provider === "gamejolt") {
        assertGameJoltClaims(request.auth.uid, request.auth.token);
        throw new HttpsError("failed-precondition", "Use the Game Jolt account deletion flow to remove native cloud data.");
      } else if (isCrazyGamesUid(request.auth.uid) || request.auth.token.provider === "crazygames") {
        const accountGeneration = assertCrazyGamesClaims(request.auth.uid, request.auth.token);
        await deleteCrazyGamesAccountGeneration({uid: request.auth.uid, accountGeneration});
      } else if (facebookGeneration !== undefined) {
        await deleteFacebookAccountGeneration(
          {uid: request.auth.uid, accountGeneration: facebookGeneration},
          {uidSecret: facebookUidSecret.value()},
        );
      } else if (jestPlayerId) {
        await deleteJestAccountGeneration(jestPlayerId, request.auth.uid);
      } else {
        await deleteAccountForUser(request.auth.uid, jestPlayerId);
      }
      return {success: true as const};
    } catch (error) {
      if (isJestAccountDeletionBusyError(error)) {
        throw new HttpsError("aborted", "Account deletion is waiting for an earlier operation. Retry shortly.");
      }
      logger.error("Account deletion failed.", getSafeErrorMetadata(error));
      captureException(error);
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("internal", "An unexpected error occurred while deleting the account.");
    }
  },
  {skipJestAccountOperationLease: true},
);
