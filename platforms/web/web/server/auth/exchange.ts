import {webStripeSecretKey} from "../commerce/config";
import {getAppCheck} from "firebase-admin/app-check";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onProtectedJsonRequestWithSentry} from "../../../../../firebase-functions/src/shared/protectedJsonHttp";
import {runWithJestAccountOperationLease} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {webAuthConfig, webUidSecret, requireWebSecret, WEB_APP_CHECK_TTL_MS} from "./config";
import {assertWebClaims, readActiveWebIdentity} from "./identity";
import {createWebChallenge, verifyWebGoogleCredential} from "./challenge";
import {consumeWebIdentityChallenge, WebRecreationRequired, WebDeletionInProgress} from "./provision";
import {acceptWebIdentityRequest, consumeWebIdentityQuota, WEB_MAX_BODY_BYTES} from "./http";
import {deleteWebAccountGeneration} from "./deletion";

const options = {region: ["us-central1", "europe-west1"], minInstances: 0, timeoutSeconds: 60,
  invoker: "public" as const, secrets: [webUidSecret]};
const boundary = {maxDecodedBodyBytes: WEB_MAX_BODY_BYTES, acceptRequest: acceptWebIdentityRequest};
export const beginWebIdentity = onProtectedJsonRequestWithSentry("beginWebIdentity", options, async (request, response) => {
  try {
    if (!request.body || Object.keys(request.body).some(key => !["recreate", "purpose"].includes(key)) ||
        typeof request.body.recreate !== "boolean" || !["signin", "delete"].includes(request.body.purpose)) throw new Error("invalid-request");
    if (!await consumeWebIdentityQuota(request.ip ?? "unknown", requireWebSecret())) {response.status(429).json({error: "rate-limited"}); return;}
    response.json(await createWebChallenge(request.get("origin")!, request.body.recreate, request.body.purpose));
  } catch {response.status(400).json({error: "identity-unavailable"});}
}, boundary);

export const exchangeWebIdentity = onProtectedJsonRequestWithSentry("exchangeWebIdentity", {...options, secrets: [webUidSecret, webStripeSecretKey], timeoutSeconds: 120}, async (request, response) => {
  try {
    if (!request.body || Object.keys(request.body).some(key => !["credential", "challengeId"].includes(key)) ||
        typeof request.body.challengeId !== "string") throw new Error("invalid-request");
    if (!await consumeWebIdentityQuota(request.ip ?? "unknown", requireWebSecret())) {response.status(429).json({error: "rate-limited"}); return;}
    const proof = await verifyWebGoogleCredential(request.body.credential);
    const {purpose, identity} = await consumeWebIdentityChallenge({...proof, challengeId: request.body.challengeId, origin: request.get("origin")!});
    if (purpose === "delete") {
      await deleteWebAccountGeneration(identity.uid, identity.accountGeneration);
      response.json({deleted: true}); return;
    }
    const credentials = await runWithJestAccountOperationLease(identity.uid, 120, async () => {
      const [customToken, appCheck] = await Promise.all([
        admin.auth().createCustomToken(identity.uid, {provider: "web", accountGeneration: identity.accountGeneration}),
        getAppCheck().createToken(webAuthConfig().firebaseAppId, {ttlMillis: WEB_APP_CHECK_TTL_MS}),
      ]);
      await admin.firestore().runTransaction(transaction => readActiveWebIdentity(transaction, admin.firestore(), identity.uid, identity.accountGeneration));
      return {customToken, appCheckToken: appCheck.token, appCheckExpiresInMs: appCheck.ttlMillis,
        uid: identity.uid, accountGeneration: identity.accountGeneration};
    });
    response.json(credentials);
  } catch (error) {
    response.status(error instanceof WebRecreationRequired || error instanceof WebDeletionInProgress ? 409 : 401).json({
      error: error instanceof WebRecreationRequired ? "explicit-recreation-required" : error instanceof WebDeletionInProgress ? "deletion-in-progress" : "invalid-identity",
    });
  }
}, boundary);

export const renewWebAppCheck = onProtectedJsonRequestWithSentry("renewWebAppCheck", options, async (request, response) => {
  try {
    const authorization = request.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9_.-]{100,16384}$/u.test(authorization)) throw new Error("invalid-authentication");
    const claims = await admin.auth().verifyIdToken(authorization.slice(7), true);
    const generation = assertWebClaims(claims.uid, claims);
    const result = await runWithJestAccountOperationLease(claims.uid, 60, async () => {
      await admin.firestore().runTransaction(transaction => readActiveWebIdentity(transaction, admin.firestore(), claims.uid, generation));
      const appCheck = await getAppCheck().createToken(webAuthConfig().firebaseAppId, {ttlMillis: WEB_APP_CHECK_TTL_MS});
      return {appCheckToken: appCheck.token, appCheckExpiresInMs: appCheck.ttlMillis, uid: claims.uid, accountGeneration: generation};
    });
    response.json(result);
  } catch {response.status(401).json({error: "invalid-identity"});}
}, boundary);
