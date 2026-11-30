import {DiscordSDK} from "@discord/embedded-app-sdk";
import {createRoot} from "react-dom/client";
import {useEffect, useState} from "react";
import {discordConfiguration} from "./configuration";
import {installDiscordNetwork} from "./network";
import {authenticateDiscord, DiscordDeletedAccount} from "./authenticateDiscord";
import {createDiscordNativeSession, type DiscordNativeSession} from "./nativeSession";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import "./discord.css";
function App() {
  const [attempt, setAttempt] = useState(0), [recreate, setRecreate] = useState(false);
  const [state, setState] = useState<{kind: "loading" | "error" | "deleted"} | {kind: "ready"; game: typeof import("./DiscordHostedGame")["default"]; owner: Awaited<ReturnType<typeof authenticateDiscord>>; native: DiscordNativeSession; locale: string}>({kind: "loading"});
  useEffect(() => {
    let active = true; const lifetime = new AbortController(); let owner: Awaited<ReturnType<typeof authenticateDiscord>> | undefined;
    let native: DiscordNativeSession | undefined; let sdk: DiscordSDK | undefined;
    const invalidated = () => {if (active) setState({kind: "error"}); active = false; lifetime.abort(); owner?.retire(); native?.retire();};
    void (async () => {try {
      const config = discordConfiguration(); if (!config) throw new Error("discord-not-configured");
      installDiscordNetwork(); sdk = new DiscordSDK(config.applicationId); await sdk.ready(); if (!active) return;
      owner = await authenticateDiscord(sdk, {signal: lifetime.signal, isCurrent: () => active, onInvalidated: invalidated}, recreate);
      if (!active) {owner.retire(); return;}
      const locale = await sdk.commands.userSettingsGetLocale().then(value => value.locale).catch(() => navigator.language);
      if (!active) return; native = createDiscordNativeSession(sdk, owner.discordUserId, invalidated);
      const {default: game} = await import("./DiscordHostedGame"); if (active) setState({kind: "ready", game, owner, native, locale});
    } catch (error) {if (active) setState({kind: error instanceof DiscordDeletedAccount ? "deleted" : "error"}); owner?.retire(); native?.retire();}})();
    return () => {active = false; lifetime.abort(); owner?.retire(); native?.retire(); native?.dispose(); sdk?.close(1000, "Activity retired");};
  }, [attempt, recreate]);
  if (state.kind === "ready") {const Game = state.game; return <Game owner={state.owner} native={state.native} locale={state.locale} onDeleted={() => setState({kind: "deleted"})} />;}
  const locale = resolveYouTubeLocale(navigator.language);
  return <main className="discord-start"><h1>Riddle Quest · Discord</h1><p role="status">{youtubeText(locale, state.kind === "loading" ? "loading" : state.kind === "deleted" ? "confirmResetBody" : "loadFailed")}</p>
    {state.kind !== "loading" && <button type="button" onClick={() => {setState({kind: "loading"}); if (state.kind === "deleted") setRecreate(true); setAttempt(value => value + 1);}}>{youtubeText(locale, state.kind === "deleted" ? "resetSave" : "retry")}</button>}
  </main>;
}
const root = document.getElementById("root"); if (!root) throw new Error("Missing game root"); createRoot(root).render(<App />);
