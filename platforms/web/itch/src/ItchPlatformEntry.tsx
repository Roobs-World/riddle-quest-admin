import {useMemo, useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {LocalFullGame} from "../../../../src/app/components/LocalFullGame";
import {youtubeDirection} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {createItchSdkPort} from "./ItchSdkPort";
import {itchCopy} from "./ItchCopy";

/** Multiplayer needs an account, which lives on the online web edition. */
const openOnlineGame = () => {window.open("https://riddle-quest-web.vercel.app/", "_blank", "noopener");};

export function ItchPlatformEntry() {
  const [sdk] = useState(createItchSdkPort);
  const [locale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const store = useMemo(() => ({load: () => sdk.loadData(), save: (value: string) => sdk.saveData(value)}), [sdk]);
  const copy = itchCopy(locale);

  return <div className="itch-host itch-full" lang={locale} dir={youtubeDirection(locale)}>
    <header className="itch-header">
      <div>
        <strong>itch.io</strong>
        <small>{copy.localSave}</small>
      </div>
      <a href="https://roobsworld.com/privacy" target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
    </header>
    <LocalFullGame store={store} multiplayerSignIn={openOnlineGame} />
  </div>;
}
