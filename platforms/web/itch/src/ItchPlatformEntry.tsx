import {useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeDirection} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {createItchSdkPort} from "./ItchSdkPort";
import {itchCopy} from "./ItchCopy";

export function ItchPlatformEntry() {
  const [sdk] = useState(createItchSdkPort);
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const copy = itchCopy(locale);

  return <div className="itch-host" lang={locale} dir={youtubeDirection(locale)}>
    <header className="itch-header">
      <div>
        <strong>itch.io</strong>
        <small>{copy.localSave}</small>
      </div>
      <a href="https://roobsworld.com/privacy" target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
    </header>
    <div className="itch-game">
      <YouTubePlayableApp sdk={sdk} onLocaleReady={setLocale} />
    </div>
  </div>;
}
