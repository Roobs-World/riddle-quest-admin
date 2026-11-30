import type {AttemptRecoveryCapability} from "../../../../../src/platform/contracts/capabilities";
import {createRequestId} from "../../../../../src/gameplay/session/requestIds";
import type {CrazyGamesSession} from "../CrazyGamesSdkPort";

/** One server-bounded continuation after an observed SDK completion; never a currency grant. */
export function createCrazyGamesRewardedContinue(session: CrazyGamesSession, isCurrent: () => boolean): AttemptRecoveryCapability {
  let pending: {binding: string; requestId: string} | undefined;
  let busy = false;
  return {async request(input) {
    if (busy || !isCurrent()) return {status: "unavailable", message: "crazygames-continuation-unavailable"};
    busy = true;
    try {
      const binding = JSON.stringify([input.gameMode, input.riddleId, input.sessionToken]);
      if (pending?.binding !== binding) {
        pending = undefined;
        if (!session.getState().rewardedAvailable) return {status: "unavailable", message: "crazygames-continuation-unavailable"};
        const finished = await session.requestRewardedAd();
        if (!finished || !isCurrent()) return {status: "cancelled"};
        pending = {binding, requestId: createRequestId("crazygames-rewarded-continue")};
      }
      if (!isCurrent()) return {status: "unavailable", message: "crazygames-continuation-unavailable"};
      const [{firebaseFunctions}, {encryptedHttpsCallable}] = await Promise.all([
        import("../../../../../src/platform/firebase/browserClient"), import("../../../../../src/platform/firebase/encryptedCallable"),
      ]);
      if (!isCurrent()) return {status: "unavailable", message: "crazygames-continuation-unavailable"};
      const claim = encryptedHttpsCallable<typeof input & {requestId: string}, unknown>(firebaseFunctions, "grantCrazyGamesRewardedContinue");
      const result = (await claim({...input, requestId: pending.requestId})).data;
      if (!result || typeof result !== "object" || Array.isArray(result) || Object.keys(result).length !== 1 ||
        !("newCoins" in result) || !Number.isSafeInteger(result.newCoins) || (result.newCoins as number) < 0) {
        throw new Error("crazygames-invalid-continuation-response");
      }
      return isCurrent() ? {status: "success", value: {newCoins: result.newCoins as number}} :
        {status: "unavailable", message: "crazygames-continuation-unavailable"};
    } catch { return {status: "retryable-failure", message: "ErrorMessages.SERVICE_TEMPORARILY_UNAVAILABLE"}; }
    finally { busy = false; }
  }};
}
