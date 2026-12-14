import type {MiddlewareHandler} from "hono";

/** Deployment permission can restrict, but never grant, authoritative commerce. */
export function redditDeploymentCommerceEnabled(config: {permissions?: {payments?: unknown}}): boolean {
  return config.permissions?.payments === true;
}

/** Keeps a free-play deployment from advertising a backend-enabled paid capability. */
export function projectRedditSessionCapabilities<T extends {status: number; payload: unknown}>(result: T, commerceEnabled: boolean): T {
  if (commerceEnabled || result.status < 200 || result.status >= 300 ||
    typeof result.payload !== "object" || result.payload === null || Array.isArray(result.payload)) return result;
  const payload = result.payload as Record<string, unknown>;
  if (payload.ok !== true || payload.authenticated === false ||
    typeof payload.features !== "object" || payload.features === null || Array.isArray(payload.features)) return result;
  return {...result, payload: {...payload, features: {...payload.features, commerce: false}}};
}

/** Rejects disabled commerce before reading an order, settings or any provider data. */
export function redditCommerceGate(commerceEnabled: boolean): MiddlewareHandler {
  return async (request, next) => {
    if (!commerceEnabled) return request.json({ok: false, error: "commerce-unavailable"}, 503);
    await next();
  };
}
