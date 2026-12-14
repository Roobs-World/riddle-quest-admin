import {getAppCheck} from "firebase-admin/app-check";
import {logger} from "firebase-functions";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onProtectedJsonRequestWithSentry} from "../../../../../firebase-functions/src/shared/protectedJsonHttp";
import {runWithJestAccountOperationLease} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {crazyGamesAuthConfig, crazyGamesUidSecret, requireCrazyGamesUidSecret, CRAZYGAMES_APP_CHECK_TTL_MS} from "./config";
import {readActiveCrazyGamesIdentity} from "./identity";
import {provisionCrazyGamesIdentity, CrazyGamesFreshTokenRequiredError} from "./provision";
import {verifyCrazyGamesUserToken} from "./token";
import {acceptCrazyGamesIdentityRequest, parseCrazyGamesIdentityBody, consumeCrazyGamesIdentityQuota, CRAZYGAMES_MAX_BODY_BYTES} from "./http";

export const exchangeCrazyGamesIdentity = onProtectedJsonRequestWithSentry("exchangeCrazyGamesIdentity", {
  region: ["us-central1", "europe-west1"], minInstances: 0, timeoutSeconds: 60, invoker: "public", secrets: [crazyGamesUidSecret],
}, async (request, response) => {
  try {
    const config = crazyGamesAuthConfig();
    const uidSecret = requireCrazyGamesUidSecret(crazyGamesUidSecret.value());
    const token = parseCrazyGamesIdentityBody(request.body);
    if (!await consumeCrazyGamesIdentityQuota(request.ip ?? "unknown", uidSecret)) {
      response.status(429).json({error: "rate-limited"}); return;
    }
    const verified = await verifyCrazyGamesUserToken(token, config.gameId);
    const identity = await provisionCrazyGamesIdentity(config.gameId, verified.userId, uidSecret, verified.issuedAtMs);
    const credentials = await runWithJestAccountOperationLease(identity.uid, 60, async () => {
      const [customToken, appCheck] = await Promise.all([
        admin.auth().createCustomToken(identity.uid, {provider: "crazygames", accountGeneration: identity.accountGeneration}),
        getAppCheck().createToken(config.firebaseAppId, {ttlMillis: CRAZYGAMES_APP_CHECK_TTL_MS}),
      ]);
      await admin.firestore().runTransaction(transaction => readActiveCrazyGamesIdentity(transaction, admin.firestore(), identity));
      if (Date.now() >= verified.expiresAtMs || appCheck.ttlMillis !== CRAZYGAMES_APP_CHECK_TTL_MS) throw new Error("crazygames-identity-expired");
      return {customToken, appCheckToken: appCheck.token, appCheckExpiresInMs: appCheck.ttlMillis,
        uid: identity.uid, accountGeneration: identity.accountGeneration};
    });
    response.json(credentials);
  } catch (error) {
    // Never log assertions, provider profile data, credentials or unchecked library error contents.
    logger.warn("CrazyGames identity exchange rejected");
    response.status(error instanceof CrazyGamesFreshTokenRequiredError ? 409 : 401)
      .json({error: error instanceof CrazyGamesFreshTokenRequiredError ? "fresh-identity-required" : "invalid-identity"});
  }
}, {maxDecodedBodyBytes: CRAZYGAMES_MAX_BODY_BYTES, acceptRequest: acceptCrazyGamesIdentityRequest});
