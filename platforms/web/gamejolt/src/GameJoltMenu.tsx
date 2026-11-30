import {useEffect, useState} from "react";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {GameJoltNativeClient} from "./nativeClient";
import {gameJoltCopy} from "./copy";

type Panel = "friends" | "catalog" | "leaderboard";
export function GameJoltMenu({native, locale}: {native: GameJoltNativeClient; locale: YouTubeLocale}) {
  const [panel, setPanel] = useState<Panel>();
  const [state, setState] = useState<{loading: boolean; failed: boolean; data?: Record<string, unknown>}>({loading: false, failed: false});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!panel) return;
    let active = true;
    setState({loading: true, failed: false});
    void native(panel).then(data => {if (active) setState({loading: false, failed: false, data});})
      .catch(() => {if (active) setState({loading: false, failed: true});});
    return () => {active = false;};
  }, [native, panel, attempt]);
  const rows = state.data?.[panel === "friends" ? "users" : panel === "catalog" ? "trophies" : "scores"];
  const timestamp = Number(state.data?.timestamp);
  const validTimestamp = Number.isSafeInteger(timestamp) && timestamp > 0 && timestamp < 8.64e12;
  return <section className="gj-native">
    <nav aria-label="Game Jolt">
      <button type="button" aria-pressed={panel === "friends"} onClick={() => setPanel("friends")}>{gameJoltCopy[locale].friends}</button>
      <button type="button" aria-pressed={panel === "catalog"} onClick={() => setPanel("catalog")}>{youtubeText(locale, "achievements")}</button>
      <button type="button" aria-pressed={panel === "leaderboard"} onClick={() => setPanel("leaderboard")}>{youtubeText(locale, "rank")}</button>
    </nav>
    {state.loading && <p role="status">{youtubeText(locale, "loading")}</p>}
    {state.failed && <p role="alert">{youtubeText(locale, "operationFailed")} <button type="button" onClick={() => setAttempt(value => value + 1)}>{youtubeText(locale, "retry")}</button></p>}
    {panel && state.data && <>
      {validTimestamp && <time dateTime={new Date(timestamp * 1000).toISOString()}>{new Date(timestamp * 1000).toLocaleDateString(locale)}</time>}
      {state.data.rank && <p>{youtubeText(locale, "rank")}: {String(state.data.rank)}</p>}
      <ul>{Array.isArray(rows) && rows.filter(row => row && typeof row === "object").slice(0, 100).map((row: Record<string, unknown>, index) => <li key={String(row.id ?? index)}>
        {String(row.username ?? row.user ?? row.title ?? "").slice(0, 200)}
        {row.score ? ` · ${String(row.score).slice(0, 100)}` : ""}
        {row.description ? <p>{String(row.description).slice(0, 1000)}</p> : null}
        {row.achieved && row.achieved !== "false" ? " ✓" : ""}
      </li>)}</ul>
      {Array.isArray(state.data.tables) && <ul>{state.data.tables.filter(row => row && typeof row === "object").slice(0, 50).map((table: Record<string, unknown>) => <li key={String(table.id)}>{String(table.name).slice(0, 200)}</li>)}</ul>}
    </>}
  </section>;
}
