import {defineSecret} from "firebase-functions/params";
import {z} from "zod";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onRequestWithSentry} from "../../../../../firebase-functions/src/shared/sentryHandlers";
import {crazyGamesIdentityId, readActiveCrazyGamesIdentity} from "../auth/identity";
import {crazyGamesCommerceConfiguration} from "./configuration";
import {applyCrazyGamesOrder} from "./ledger";
import {parseCrazyGamesOrder, verifyCrazyGamesWebhook} from "./webhookContract";

const webhookSecret = defineSecret("CRAZYGAMES_XSOLLA_WEBHOOK_SECRET");
const validation = z.object({notification_type: z.literal("user_validation"),
  settings: z.object({project_id: z.number().int().positive()}), user: z.object({id: z.string().min(1).max(128)})});

export const crazyGamesXsollaWebhook = onRequestWithSentry("crazyGamesXsollaWebhook", {
  invoker: "public", cors: false, timeoutSeconds: 60, minInstances: 0, secrets: [webhookSecret],
}, async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {response.status(405).end(); return;}
  const config = crazyGamesCommerceConfiguration(true);
  if (!config) {response.status(503).end(); return;}
  let body: unknown;
  try {body = verifyCrazyGamesWebhook(request.rawBody, request.get("authorization"), webhookSecret.value());}
  catch {response.status(400).json({error: {code: "INVALID_SIGNATURE", message: "Invalid signature."}}); return;}
  const user = validation.safeParse(body);
  if (user.success) {
    if (user.data.settings.project_id !== config.projectId || process.env.CRAZYGAMES_COMMERCE_ENABLED !== "1") {
      response.status(400).json({error: {code: "INVALID_USER", message: "Purchase is unavailable."}}); return;
    }
    try {
      await admin.firestore().runTransaction(transaction => readActiveCrazyGamesIdentity(transaction, admin.firestore(), {
        identityId: crazyGamesIdentityId(config.gameId, user.data.user.id), gameId: config.gameId,
      }));
    } catch {response.status(400).json({error: {code: "INVALID_USER", message: "Player is unavailable."}}); return;}
    response.status(204).end(); return;
  }
  let order;
  try {order = parseCrazyGamesOrder(body, config);}
  catch {response.status(400).json({error: {code: "INVALID_PARAMETER", message: "Unsupported order."}}); return;}
  // Failures remain retryable; raw payloads, customer fields and secrets are never logged.
  await applyCrazyGamesOrder(admin.firestore(), order, config);
  response.status(204).end();
});
