import {onRequest, HttpsError} from "firebase-functions/v2/https";
import {z} from "zod";
import {gamePixUidSecret} from "../auth/config";
import {acceptGamePixRequest, consumeGamePixQuota} from "../auth/http";
import {verifyGamePixToken} from "../auth/token";
import {provisionGamePixIdentity} from "../auth/provision";
import {gamePixAccountBinding, readGamePixRequestIdentity} from "../auth/requestIdentity";
import {deleteGamePixAccountGeneration, resumeGamePixDeletion} from "../auth/deletion";
import {dispatchGamePix, GAMEPIX_OPERATIONS} from "./dispatch";
import {liveRaceGatewayFailure} from "../../../../../firebase-functions/src/race/live/raceLiveFailures";
import {classifyRaceMatchFailure} from "../../../../../src/races/contracts/index";

const envelope = z.object({operation: z.string().refine(value => GAMEPIX_OPERATIONS.has(value)), payload: z.unknown(),
  generation: z.number().int().min(1).max(1_000_000).optional(), binding: z.string().regex(/^[a-f0-9]{64}$/u).optional()}).strict();

/** Bearer headers never reach logging, telemetry, persistence or canonical callable payloads. */
export const gamePixGateway = onRequest({secrets: [gamePixUidSecret], invoker: "public", minInstances: 0,
  timeoutSeconds: 60, region: "europe-west1"}, async (request, response) => {
  if (!acceptGamePixRequest(request, response)) return;
  let operation: string | undefined;
  let verified = false;
  try {
    const input = envelope.parse(request.body); operation = input.operation;
    const secret = gamePixUidSecret.value();
    if (["bootstrap", "account.resumeDeletion"].includes(operation) && !(await consumeGamePixQuota(request.ip ?? "unknown", "bootstrap", secret))) {
      response.status(429).json({error: "rate-limited"}); return;
    }
    let proof;
    try {proof = await verifyGamePixToken((request.get("authorization") ?? "").slice(7));}
    catch {response.status(401).json({error: "authentication-required"}); return;}
    if (!(await consumeGamePixQuota(`${proof.gameId}\0${proof.userId}`, "gameplay", secret))) {
      response.status(429).json({error: "rate-limited"}); return;
    }
    if (operation === "account.resumeDeletion") {
      if (input.generation !== undefined || input.binding !== undefined) throw new Error("gamepix-invalid-request");
      z.object({}).strict().parse(input.payload);
      await resumeGamePixDeletion(proof, secret);
      response.json({ok: true, result: {deleted: true, recreationRequired: true}}); return;
    }
    if (operation === "bootstrap") {
      if (input.generation !== undefined || input.binding !== undefined) throw new Error("gamepix-invalid-request");
      const payload = z.object({recreate: z.boolean().default(false)}).strict().parse(input.payload);
      const identity = await provisionGamePixIdentity(proof.gameId, proof.userId, secret, proof.issuedAtMs, payload.recreate);
      response.json({ok: true, result: {uid: identity.uid, accountGeneration: identity.accountGeneration,
        binding: gamePixAccountBinding(identity, secret)}}); return;
    }
    if (input.generation === undefined || input.binding === undefined) throw new Error("gamepix-account-changed");
    const identity = await readGamePixRequestIdentity(proof, {generation: input.generation, binding: input.binding}, secret,
      operation === "account.delete");
    verified = true;
    if (operation === "account.delete") {
      z.object({}).strict().parse(input.payload);
      await deleteGamePixAccountGeneration(identity);
      response.json({ok: true, result: {success: true}}); return;
    }
    response.json({ok: true, result: await dispatchGamePix(identity, operation, input.payload)});
  } catch (error) {
    if (verified && operation?.startsWith("race.live.")) {
      const failure = liveRaceGatewayFailure(error); response.status(failure.status).json(failure.body); return;
    }
    if (verified && operation === "race.match") {
      const matchmaking = classifyRaceMatchFailure(error);
      response.status(matchmaking.reason === "access-denied" ? 403 : matchmaking.reason === "invalid-request" ? 400 :
        matchmaking.reason === "search-budget-exceeded" ? 429 : matchmaking.recovery === "new-intent" ? 409 : 503)
        .json({error: "race-matchmaking-failed", matchmaking}); return;
    }
    const reason = error instanceof Error ? error.message : "";
    const named = ["gamepix-recreation-required", "gamepix-account-changed", "gamepix-identity-unavailable",
      "gamepix-deletion-incomplete", "gamepix-deletion-pending", "fresh-identity-required"].includes(reason) ? reason : undefined;
    if (named) {response.status(409).json({error: named}); return;}
    const code = error instanceof HttpsError ? error.code : error instanceof z.ZodError ? "invalid-argument" : "unavailable";
    response.status(code === "invalid-argument" ? 400 : code === "permission-denied" ? 403 :
      ["failed-precondition", "not-found"].includes(code) ? 409 : 503).json({error: "request-failed", code});
  }
});
