import {lazy, Suspense, useEffect, useState} from "react";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import {detectDeviceLanguage} from "../../../../src/localization/browser/i18n";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import type {GamePixSdkPort} from "./GamePixSdkPort";
import {gamePixCopy} from "./copy";
import {gamePixBackendUrl} from "./hosted/config";
import {boundedSdkCall} from "./hosted/GamePixClient";
import {parseGamePixInvite} from "./hosted/matchmaking";
const Hosted = lazy(() => import("./hosted/GamePixHostedGame").then(module => ({default: module.GamePixHostedGame})));

export function GamePixEntry({port}: {port: GamePixSdkPort}) {
  const sdk = window.GamePix!;
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(sdk.lang()));
  const [user, setUser] = useState<{id: string; label: string} | null>(null);
  const [online, setOnline] = useState(window.location.hash.startsWith("#online"));
  const [incoming, setIncoming] = useState<string | undefined>(() => /^#online=(live_[a-f0-9]{64})$/u.exec(window.location.hash)?.[1]);
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(!port.isAudioEnabled());
  useEffect(() => port.onAudioEnabledChange(enabled => setPaused(!enabled)), [port]);
  const [failed, setFailed] = useState(false);
  const configured = gamePixBackendUrl() !== null;
  useEffect(() => {detectDeviceLanguage(locale);}, [locale]);
  useEffect(() => {
    let active = true;
    const receive = (params: unknown) => {
      if (!active) return;
      try {
        const invite = parseGamePixInvite(params);
        if (invite) {setIncoming(invite.challengeId); setOnline(true); window.location.hash = `online=${invite.challengeId}`;}
      } catch {setFailed(true);}
    };
    receive(sdk.multiplayer.inviteParams);
    sdk.multiplayer.addJoinRoomListener(receive);
    void boundedSdkCall(sdk.user.getUser()).then(auth => {
      if (!active) return;
      if (auth.success && auth.code === 200 && typeof auth.user?.id === "string") {
        setUser({id: auth.user.id, label: (auth.user.displayName ?? auth.user.username ?? "GamePix").slice(0, 80)});
        if (sdk.multiplayer.isInstantMultiplayer) setOnline(true);
      }
    }).catch(() => {if (active) setFailed(true);});
    return () => {active = false; sdk.multiplayer.removeJoinRoomListener(receive);};
  }, [sdk]);
  const copy = gamePixCopy[locale];
  const hosted = configured && online && user !== null;
  return <div lang={locale} dir={youtubeDirection(locale)}>
    <header className="gpx-header" inert={paused}><strong>{user?.label ?? "GamePix · Riddle Quest"}</strong>
      {!user && <button type="button" disabled={busy} onClick={() => {
        if (busy) return;
        setBusy(true); setFailed(false);
        if (configured) window.location.hash = incoming ? `online=${incoming}` : "online";
        // Invoke synchronously inside the tap so the provider can open its login window.
        let request;
        try {request = sdk.user.requestLogin();} catch {setFailed(true); setBusy(false); return;}
        void boundedSdkCall(request, 120_000).then(auth => {
          if (auth.success && auth.code === 200 && typeof auth.user?.id === "string") {
            setUser({id: auth.user.id, label: (auth.user.displayName ?? auth.user.username ?? "GamePix").slice(0, 80)}); setOnline(true);
          }
        }).catch(() => setFailed(true)).finally(() => setBusy(false));
      }}>{copy.login}</button>}
      {user && !hosted && <button type="button" disabled={!configured} onClick={() => {window.location.hash = "online"; setOnline(true);}}>{copy.online}</button>}
    </header>
    {!configured && <p className="gpx-notice">{copy.onlineUnavailable} {copy.shopUnavailable}</p>}
    {failed && <p className="gpx-notice" role="alert">{youtubeText(locale, "operationFailed")}</p>}
    {hosted ? <Suspense fallback={<p role="status">{youtubeText(locale, "loading")}</p>}>
      <Hosted sdk={sdk} port={port} subject={user.id} locale={locale} onLocaleReady={setLocale}
        incoming={incoming} instant={!incoming && sdk.multiplayer.isInstantMultiplayer} onExit={() => {
          sdk.multiplayer.leftRoom(); window.location.hash = ""; setOnline(false); setIncoming(undefined);
        }} />
    </Suspense> : <YouTubePlayableApp sdk={port} onLocaleReady={setLocale} onCompletionCommitted={port.reportCompletion}
      onGameplayActivityChange={port.onGameplayActivityChange} beforeResultDismiss={port.beforeResultDismiss} />}
  </div>;
}
