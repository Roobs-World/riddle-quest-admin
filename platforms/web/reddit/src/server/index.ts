import {context, createServer, getServerPort, payments, reddit, redis, settings, realtime} from "@devvit/web/server";
import {serve} from "@hono/node-server";
import {Hono, type Context} from "hono";
import {createSignedGatewayAssertion} from "./gatewayAssertion";
import {normalizeIdentitySessionResult} from "./featureFallback";
import {normalizeRedditAvatar} from "./redditProfile";
import type {PaymentHandlerResponse, SettingsValues} from "@devvit/web/server";
import type {MenuItemRequest, UiResponse} from "@devvit/web/shared";
import {parseRedditPaymentHook} from "./redditPaymentOrder";
import {attachRedditReferralEnvironment} from "./redditReferralRequest";
import {REDDIT_RECOVERY_METADATA_KEY, redditCommerceRecoveryKey} from "./redditCommerceRecovery";
import {recoverRedditCommerceOrders} from "./recoverRedditCommerce";
import {ensureCanonicalPost} from "./canonicalPost";
import {fetchRedditGateway} from "./redditGatewayTransport";
import {redditPayloadProtection} from "./redditPayloadProtection";
import {publishRedditLiveSignal, shouldSignalRedditLiveMutation} from "./redditLiveSignals";
import deploymentConfig from "../../devvit.json" with {type: "json"};
import {projectRedditSessionCapabilities, redditCommerceGate, redditDeploymentCommerceEnabled} from "./deploymentCapabilities";
import {createRedditStartupDiagnostics} from "./redditStartupDiagnostics";
import {REDDIT_GOLD_PRODUCTS} from "../shared/redditCatalog";
import {reconcileRedditProducts} from "./redditProducts";

type RedditRequestEnvironment = {Variables: {settingsSnapshot?: Promise<SettingsValues>}};

const app = new Hono<RedditRequestEnvironment>();
app.onError((_error, request) => request.json({ok: false, error: "gateway-unavailable"}, 500));
const startupDiagnostics = createRedditStartupDiagnostics();
app.use("/api/*", startupDiagnostics.middleware);
app.use("/api/*", redditPayloadProtection);
const commerceEnabled = redditDeploymentCommerceEnabled(deploymentConfig);
app.use("/api/commerce/*", redditCommerceGate(commerceEnabled));
app.use("/api/purchases/*", redditCommerceGate(commerceEnabled));
app.use("/internal/payments/*", redditCommerceGate(commerceEnabled));

/** Share one lazy settings read within a request, including concurrent order recovery. */
function getRequestSettings(request: Context<RedditRequestEnvironment>): Promise<SettingsValues> {
  let snapshot = request.get("settingsSnapshot");
  if (!snapshot) {
    snapshot = settings.getAll();
    request.set("settingsSnapshot", snapshot);
  }
  return snapshot;
}

/** Ensures riddle quest post. */
async function ensureRiddleQuestPost() {
  /** Capture the installation scope before the asynchronous creation claim. */
  const subredditName = context.subredditName;
  if (!subredditName) throw new Error("subreddit-context-required");
  return ensureCanonicalPost({
    redis,
    getPost: (id) => reddit.getPostById(id),
    createPost: () => reddit.submitCustomPost({
      subredditName,
      title: "Play Riddle Quest",
      entry: "default",
    }),
  });
}

/** Provides call firebase behavior. */
async function callFirebase(
  request: Context<RedditRequestEnvironment>,
  operation: string,
  functionName: string,
  payload: unknown = {},
  trusted?: {
    /** Stores user id. */
    userId: string; /** Stores post id. */
    /** Stores post id. */
    postId: string;
  },
): Promise<{
  /** Stores payload. */
  payload: unknown; /** Stores status. */
  /** Stores status. */
  status: number;
}> {
  /** Provides r id. */
  const userId = trusted?.userId ?? context.userId;
  /** Provides post id behavior. */
  const postId = trusted?.postId ?? context.postId;
  if (!userId) return {payload: {ok: false, error: "login-required"}, status: 401};
  if (!postId) return {payload: {ok: false, error: "post-context-required"}, status: 400};
  /** Provides gateway secret behavior. */
  const gatewaySecret = (await getRequestSettings(request)).redditGatewaySecret;
  if (typeof gatewaySecret !== "string" || Buffer.byteLength(gatewaySecret, "utf8") < 32) {
    return {payload: {ok: false, error: "gateway-not-configured"}, status: 503};
  }
  /** Provides signed behavior. */
  const signed = createSignedGatewayAssertion(
    {
      appName: context.appSlug,
      installationId: `${context.appSlug}:${context.subredditId}`,
      subredditId: context.subredditId,
      postId,
      userId,
      operation,
    },
    gatewaySecret,
    payload,
  );
  return fetchRedditGateway(functionName, {signature: signed.signature,
    body: JSON.stringify({assertion: signed.assertion, payload: signed.payload})});
}

app.get("/api/health", (request) => request.json({ok: true, service: "riddle-quest-reddit-gateway"}));
app.post("/internal/menu/post-create", async (request) => {
  try {
    await request.req.json<MenuItemRequest>();
    /** Provides post behavior. */
    const post = await ensureRiddleQuestPost();
    return request.json<UiResponse>({navigateTo: post});
  } catch {
    return request.json<UiResponse>({
      showToast: {text: "Could not create the Riddle Quest post. Please try again.", appearance: "neutral"},
    });
  }
});
/** Ensures post for lifecycle. */
const ensurePostForLifecycle = async () => {
  try {
    /** Provides post behavior. */
    const post = await ensureRiddleQuestPost();
    return Response.json({ok: true, postId: post.id});
  } catch {
    return Response.json({ok: false, error: "post-create-failed"}, {status: 500});
  }
};
app.post("/internal/triggers/app-install", () => ensurePostForLifecycle());
app.post("/internal/triggers/app-upgrade", () => ensurePostForLifecycle());
app.post("/api/session", async (request) => {
  if (!context.userId) return request.json({ok: true, authenticated: false});
  /** Provides environment behavior. */
  const environment = (await getRequestSettings(request)).redditEnvironment;
  if (environment !== "sandbox" && environment !== "production") {
    startupDiagnostics.observeResult(request, {status: 503, payload: {error: "reddit-environment-not-configured"}});
    return request.json({ok: false, error: "reddit-environment-not-configured"}, 503);
  }
  /** Provides payload behavior. */
  let payload: {
    /** Stores environment. */
    environment: "sandbox" | "production"; /** Stores profile. */
    /** Stores profile. */
    profile?: {
      /** Stores username. */
      username: string; /** Stores avatar url. */
      /** Stores avatar url. */
      avatarUrl: string | null;
    };
  } = {environment};
  try {
    /** Provides r. */
    const user = await reddit.getCurrentUser();
    if (user && user.id === context.userId)
      payload = {environment, profile: {username: user.username, avatarUrl: normalizeRedditAvatar(context.snoovatar)}};
  } catch {
    // Identity remains available when Reddit's optional public-profile lookup is unavailable.
  }
  /** Provides result behavior. */
  const result = projectRedditSessionCapabilities(normalizeIdentitySessionResult(
    await callFirebase(request, "identity.exchange", "exchangeRedditIdentity", payload),
  ), commerceEnabled);
  startupDiagnostics.observeResult(request, result);
  return new Response(JSON.stringify(result.payload), {
    status: result.status,
    headers: {"content-type": "application/json", "cache-control": "no-store"},
  });
});
app.post("/api/account/delete", async (request) => {
  /** Provides payload behavior. */
  let payload: unknown;
  try {
    payload = await request.req.json();
  } catch {
    return request.json({ok: false, error: "invalid-json"}, 400);
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload) ||
    Object.keys(payload).length !== 1 ||
    !("accountGeneration" in payload) ||
    !Number.isSafeInteger(payload.accountGeneration) ||
    (payload.accountGeneration as number) < 1 ||
    (payload.accountGeneration as number) > 1_000_000
  ) {
    return request.json({ok: false, error: "invalid-account-generation"}, 400);
  }
  /** Provides result behavior. */
  const result = await callFirebase(request, "account.delete", "deleteRedditAccount", payload);
  return new Response(JSON.stringify(result.payload), {
    status: result.status,
    headers: {"content-type": "application/json", "cache-control": "no-store"},
  });
});
app.post("/api/storage/read", async (request) => {
  /** Provides result behavior. */
  const result = await callFirebase(request, "storage.read", "redditStorage");
  startupDiagnostics.observeResult(request, result);
  return new Response(JSON.stringify(result.payload), {
    status: result.status,
    headers: {"content-type": "application/json", "cache-control": "no-store"},
  });
});
app.post("/api/storage/write", async (request) => {
  /** Provides payload behavior. */
  let payload: unknown;
  try {
    payload = await request.req.json();
  } catch {
    return request.json({ok: false, error: "invalid-json"}, 400);
  }
  /** Provides result behavior. */
  const result = await callFirebase(request, "storage.write", "redditStorage", payload);
  startupDiagnostics.observeResult(request, result);
  return new Response(JSON.stringify(result.payload), {
    status: result.status,
    headers: {"content-type": "application/json", "cache-control": "no-store"},
  });
});
app.post("/api/storage/clear", async (request) => {
  /** Provides result behavior. */
  const result = await callFirebase(request, "storage.clear", "redditStorage");
  return new Response(JSON.stringify(result.payload), {
    status: result.status,
    headers: {"content-type": "application/json", "cache-control": "no-store"},
  });
});
/** Provides recovery scope behavior. */
const recoveryScope = async (request: Context<RedditRequestEnvironment>) => {
  if (!context.userId) throw new Error("login-required");
  /** Provides secret behavior. */
  const secret = (await getRequestSettings(request)).redditGatewaySecret;
  if (typeof secret !== "string") throw new Error("gateway-not-configured");
  return {userId: context.userId, key: redditCommerceRecoveryKey(context.appSlug, context.userId, secret)};
};
app.post("/api/commerce/products", async (request) => {
  request.header("cache-control", "no-store");
  if (!context.userId) return request.json({ok: false, error: "login-required"}, 401);
  if (!context.postId) return request.json({ok: false, error: "post-context-required"}, 400);
  try {
    const environment = (await getRequestSettings(request)).redditEnvironment;
    if (environment !== "sandbox" && environment !== "production") {
      return request.json({ok: false, error: "commerce-environment-not-configured"}, 503);
    }
    const native = await payments.getProducts({skus: REDDIT_GOLD_PRODUCTS.map(({productId}) => productId)});
    const products = reconcileRedditProducts(native.products, environment);
    return request.json({ok: true, products});
  } catch {
    return request.json({ok: false, error: "commerce-products-unavailable"}, 503);
  }
});
app.post("/api/commerce/key", async (request) => {
  try {
    /** Provides {key} behavior. */
    const {key} = await recoveryScope(request);
    return request.json({ok: true, key, metadataKey: REDDIT_RECOVERY_METADATA_KEY});
  } catch {
    return request.json({ok: false, error: "commerce-recovery-unavailable"}, 503);
  }
});
app.post("/api/commerce/recover", async (request) => {
  try {
    /** Provides {user id, key} behavior. */
    const {userId, key} = await recoveryScope(request);
    /** Provides post id behavior. */
    const postId = context.postId;
    if (!postId) throw new Error("post-context-required");
    /** Provides configured environment behavior. */
    const configuredEnvironment = (await getRequestSettings(request)).redditEnvironment;
    if (configuredEnvironment !== "sandbox" && configuredEnvironment !== "production") {
      throw new Error("commerce-environment-not-configured");
    }
    /** Provides recovered behavior. */
    const recovered = await recoverRedditCommerceOrders({
      recoveryKey: key,
      environment: configuredEnvironment,
      getPage: (cursor) => payments.getOrders({limit: 100, buyer: userId, ...(cursor ? {cursor} : {})}),
      grant: async (order) => {
        /** Provides result behavior. */
        const result = await callFirebase(
          request,
          "gameplay.commerce.fulfill",
          "redditGameplay",
          {
            orderId: order.orderId,
            productId: order.productId,
            environment: order.environment,
            purchasedAtMs: order.purchasedAtMs,
          },
          {userId, postId},
        );
        if (
          result.status < 200 ||
          result.status >= 300 ||
          typeof result.payload !== "object" ||
          result.payload === null ||
          (
            result.payload as {
              /** Stores ok. */
              ok?: unknown;
            }
          ).ok !== true
        ) {
          throw new Error("commerce-recovery-grant-failed");
        }
      },
    });
    return request.json({ok: true, recovered});
  } catch {
    return request.json({ok: false, error: "commerce-recovery-unavailable"}, 503);
  }
});
app.post("/api/game/:operation", async (request) => {
  /** Provides operation behavior. */
  const operation = request.req.param("operation");
  /** Provides allowed behavior. */
  const allowed = new Set([
    "profile.load",
    "riddle.classic",
    "riddle.classic-buffer",
    "riddle.daily",
    "guess.submit",
    "game.complete",
    "hint.request",
    "coins.spend",
    "riddle.skip",
    "leaderboard.list",
    "profile.username",
    "race.access",
    "race.categories",
    "race.start",
    "race.ready",
    "race.guess",
    "race.hint",
    "race.skip",
    "race.resume",
    "race.abandon",
    "race.publish",
    "race.challenge",
    "race.entry",
    "race.outcome",
    "race.inbox",
    "race.match",
    "race.live.join",
    "race.live.retire",
    "race.live.receipt",
    "race.live.update",
    "race.live.history",
    "race.live.inbox",
    "race.live.challenge",
    "tournament.list",
    "tournament.record",
    "presence.poll",
    "presence.disconnect",
    "safety.block",
    "safety.report",
    "referral.issue",
    "referral.bind",
  ]);
  if (!allowed.has(operation)) return request.json({ok: false, error: "operation-not-found"}, 404);
  /** Provides payload behavior. */
  let payload: unknown;
  try {
    payload = await request.req.json();
  } catch {
    return request.json({ok: false, error: "invalid-json"}, 400);
  }
  if (operation === "referral.issue" || operation === "referral.bind") {
    /** Provides environment behavior. */
    const environment = (await getRequestSettings(request)).redditEnvironment;
    try {
      payload = attachRedditReferralEnvironment(operation, payload, environment);
    } catch {
      return request.json({ok: false, error: "referral-environment-not-configured"}, 503);
    }
  }
  /** Provides result behavior. */
  const result = await callFirebase(request, `gameplay.${operation}`, "redditGameplay", payload);
  if (shouldSignalRedditLiveMutation(operation, payload, result)) {
    await publishRedditLiveSignal({redis, send: (channel, message) => realtime.send(channel, message)});
  }
  return new Response(JSON.stringify(result.payload), {
    status: result.status,
    headers: {"content-type": "application/json", "cache-control": "no-store"},
  });
});
/** Handles payment. */
const handlePayment = async (request: Context<RedditRequestEnvironment>, kind: "fulfill" | "refund") => {
  try {
    /** Provides order behavior. */
    const order = parseRedditPaymentHook(await request.req.json(), kind);
    if (context.userId && context.userId !== order.userId) {
      return Response.json({success: false, reason: "Payment identity mismatch"} satisfies PaymentHandlerResponse, {
        status: 403,
      });
    }
    /** Provides result behavior. */
    const result = await callFirebase(
      request,
      `gameplay.commerce.${kind}`,
      "redditGameplay",
      kind === "fulfill"
        ? {
            orderId: order.orderId,
            productId: order.productId,
            environment: order.environment,
            purchasedAtMs: order.occurredAtMs,
          }
        : {
            orderId: order.orderId,
            productId: order.productId,
            environment: order.environment,
            refundedAtMs: order.occurredAtMs,
          },
      {userId: order.userId, postId: order.postId},
    );
    return Response.json(
      result.status >= 200 &&
        result.status < 300 &&
        typeof result.payload === "object" &&
        result.payload !== null &&
        (
          result.payload as {
            /** Stores ok. */
            ok?: unknown;
          }
        ).ok === true
        ? ({success: true} satisfies PaymentHandlerResponse)
        : ({success: false, reason: "Authoritative fulfillment failed"} satisfies PaymentHandlerResponse),
      {status: result.status >= 200 && result.status < 300 ? 200 : 502},
    );
  } catch {
    return Response.json({success: false, reason: "Invalid payment order"} satisfies PaymentHandlerResponse, {
      status: 400,
    });
  }
};
app.post("/internal/payments/fulfill", (request) => handlePayment(request, "fulfill"));
app.post("/internal/payments/refund", (request) => handlePayment(request, "refund"));
app.notFound((request) => request.json({ok: false, error: "route-not-found"}, 404));

serve({fetch: app.fetch, createServer, port: getServerPort()});
