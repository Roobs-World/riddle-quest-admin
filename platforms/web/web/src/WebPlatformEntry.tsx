import {useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeDirection} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale, YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import {webCopy} from "./WebCopy";

export function WebPlatformEntry({sdk, beforeResultContinue}: {sdk: YouTubeSdkPort; beforeResultContinue?: () => Promise<void>}) {
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const copy = webCopy(locale);
  return <div className="web-host" lang={locale} dir={youtubeDirection(locale)}>
    <header className="web-header">
      <div><strong>Riddle Quest</strong><small>{copy.localSave}</small></div>
      <a href="https://roobsworld.com/privacy" target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
    </header>
    <div className="web-game"><YouTubePlayableApp sdk={sdk} onLocaleReady={setLocale} beforeResultContinue={beforeResultContinue} /></div>
  </div>;
}
