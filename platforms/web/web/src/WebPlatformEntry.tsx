import {lazy, Suspense, useCallback, useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {WebLocalFullGame} from "./WebLocalFullGame";
import {youtubeDirection} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale, YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import {webCopy} from "./WebCopy";
import {webAccountCopy} from "./webAccountCopy";
import type {LifecycleCapability} from "../../../../src/platform/contracts/capabilities";

const OnlineApp = lazy(() => import("./WebOnlineApp").then(module => ({default: module.WebOnlineApp})));

export function WebPlatformEntry({sdk, beforeResultContinue, requestRewardedContinue, lifecycle, externalInteractionBlocked}: {
  sdk: YouTubeSdkPort; beforeResultContinue?: () => Promise<void>; lifecycle?: LifecycleCapability; externalInteractionBlocked?: boolean;
  /** Guest-only Google reward break; signed-in web play receives no ads. */
  requestRewardedContinue?: () => Promise<"earned" | "dismissed" | "unavailable">;
}) {
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const [online, setOnline] = useState(false);
  const exitOnline = useCallback(() => {window.google?.accounts.id.disableAutoSelect(); setOnline(false);}, []);
  const copy = webCopy(locale);
  const onlineAvailable = __WEB_ONLINE_CONFIG__.status === "configured" && location.origin === __WEB_ONLINE_CONFIG__.origin;
  const openOnline = useCallback(() => setOnline(true), []);
  if (online) return <Suspense fallback={<div aria-busy="true">Riddle Quest</div>}><OnlineApp locale={locale} onLocaleReady={setLocale} onExit={exitOnline}
    lifecycle={lifecycle} externalInteractionBlocked={externalInteractionBlocked} /></Suspense>;
  return <div className="web-host web-hosted" lang={locale} dir={youtubeDirection(locale)}>
    <header className="web-header">
      <div><strong>Riddle Quest</strong><small>{copy.localSave}</small></div>
      <a href="https://roobsworld.com/privacy" target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
      {__WEB_ONLINE_CONFIG__.status === "configured" && location.origin === __WEB_ONLINE_CONFIG__.origin &&
        <button type="button" onClick={() => setOnline(true)}>{webAccountCopy(locale).online}</button>}
    </header>
    <WebLocalFullGame sdk={sdk} multiplayerSignIn={onlineAvailable ? openOnline : undefined} beforeResultContinue={beforeResultContinue}
      requestRewardedContinue={requestRewardedContinue} lifecycle={lifecycle} externalInteractionBlocked={externalInteractionBlocked} />
  </div>;
}
