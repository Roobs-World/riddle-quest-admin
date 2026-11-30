import {lazy, Suspense, useCallback, useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeDirection} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale, YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import {webCopy} from "./WebCopy";
import {webAccountCopy} from "./webAccountCopy";

const OnlineApp = lazy(() => import("./WebOnlineApp").then(module => ({default: module.WebOnlineApp})));

export function WebPlatformEntry({sdk, beforeResultContinue}: {sdk: YouTubeSdkPort; beforeResultContinue?: () => Promise<void>}) {
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const [online, setOnline] = useState(() => __WEB_ONLINE_CONFIG__.status === "configured" && location.origin === __WEB_ONLINE_CONFIG__.origin);
  const exitOnline = useCallback(() => {window.google?.accounts.id.disableAutoSelect(); setOnline(false);}, []);
  const copy = webCopy(locale);
  if (online) return <Suspense fallback={<div aria-busy="true">Riddle Quest</div>}><OnlineApp locale={locale} onLocaleReady={setLocale} onExit={exitOnline} /></Suspense>;
  return <div className="web-host" lang={locale} dir={youtubeDirection(locale)}>
    <header className="web-header">
      <div><strong>Riddle Quest</strong><small>{copy.localSave}</small></div>
      <a href="https://roobsworld.com/privacy" target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
      {__WEB_ONLINE_CONFIG__.status === "configured" && location.origin === __WEB_ONLINE_CONFIG__.origin &&
        <button type="button" onClick={() => setOnline(true)}>{webAccountCopy(locale).online}</button>}
    </header>
    <div className="web-game"><YouTubePlayableApp sdk={sdk} onLocaleReady={setLocale} beforeResultContinue={beforeResultContinue} /></div>
  </div>;
}
