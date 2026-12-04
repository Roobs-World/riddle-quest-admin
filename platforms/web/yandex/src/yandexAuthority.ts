import type {HostServices} from "../../../../src/platform/contracts/hostServices";

/** Implemented only after the assigned game's signed identity and App Check contract is verified. */
export interface YandexAuthorityConnector {
  connect(input: {
    appId: string;
    presentationPlayerId: string;
    signedPlayerAssertion: string;
    refreshSignedAssertion(): Promise<string>;
    signal: AbortSignal;
  }): Promise<YandexAuthorityBinding>;
}

/** These claims must come from the verified server exchange, never browser profile fields. */
export interface YandexAuthorityBinding {
  readonly verified: {provider: "yandex"; appId: string; playerId: string; uid: string; generation: number};
  readonly services: HostServices;
  readonly canUpdateUsername: boolean;
  readonly canUpdateAvatar: boolean;
  /** Synchronously deny new operations and invalidate callback ownership. */
  revoke(): void;
  /** Release only this named Firebase app/auth lifetime, including its subscriptions. */
  dispose(): void | Promise<void>;
}

export interface YandexGameConfiguration {
  /** Actual assigned Console ID; null is deliberately unconfigured. */
  readonly appId: string | null;
  /** No default exchange, anonymous auth, mock authority or neutral game fallback. */
  readonly authority: YandexAuthorityConnector | null;
}

export const UNCONFIGURED_YANDEX_GAME: YandexGameConfiguration = Object.freeze({appId: null, authority: null});
