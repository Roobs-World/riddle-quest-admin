import {RemoteButton} from "../../remote/RemoteControls";
import {useId, useState} from "react";
import {SOLO_ACHIEVEMENT_DEFINITIONS} from "../../../progression/achievements/catalog/soloAchievements";
import {achievementText} from "../../../localization/copy/achievementCopy";
import {youtubeText, type YouTubeCopyKey} from "../../../localization/copy/localGameCopy";
import {type YouTubeAuthoritySnapshot} from "../../local/LocalSoloAuthority.contract.ts";
import type {YouTubeLocale} from "../../../platform/contracts/localGamePolicy";
import {LocalGameIcon, localAchievementIcon} from "./LocalGameIcon";
/** Earned badge with the actual localized name and requirement. */
export function AchievementIcon({id, locale}: {id: string; locale: YouTubeLocale}) {
  const definition = SOLO_ACHIEVEMENT_DEFINITIONS.find((achievement) => achievement.id === id);
  const name = definition ? achievementText(locale, definition.nameKey, definition.name) : youtubeText(locale, "achievements");
  const description = definition ? achievementText(locale, definition.descriptionKey, definition.description) : "";
  return <div className="yt-earned-badge">
    <LocalGameIcon kind={localAchievementIcon(id)} label={name} />
    <strong>{name}</strong>
    {description && <small>{description}</small>}
  </div>;
}
/** Renders the persistent YouTube player economy and save status. */
export function StatusHeader({
  snapshot,
  locale,
}: {
  /** Stores snapshot. */
  snapshot: YouTubeAuthoritySnapshot;
  /** Stores locale. */
  locale: YouTubeLocale;
}) {
  return (
    <header className="yt-status">
      <strong>{youtubeText(locale, "title")}</strong>
      <span className="yt-coin-balance">
        <LocalGameIcon kind="coin" label={youtubeText(locale, "coins")} /> {snapshot.save.progression.coins}
      </span>
      {snapshot.busy && <span role="status">{youtubeText(locale, "saving")}</span>}
    </header>
  );
}

const GUIDANCE_TILES = [
  {letter: "A", feedback: "green", copy: "guideCorrect"},
  {letter: "B", feedback: "yellow", copy: "guidePresent"},
  {letter: "C", feedback: "red", copy: "guideAbsent"},
] satisfies ReadonlyArray<{letter: string; feedback: string; copy: YouTubeCopyKey}>;

export function LocalGameGuidance({locale, inputDevice, disabled, onComplete}: {
  locale: YouTubeLocale;
  inputDevice?: "desktop" | "touch";
  disabled: boolean;
  onComplete: () => void;
}) {
  const titleId = useId();
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(() => new Set());
  const text = (key: YouTubeCopyKey): string => youtubeText(locale, key);
  return <section className="yt-panel yt-guidance" aria-labelledby={titleId}>
    <h1 id={titleId}>{text("howToPlay")}</h1>
    <p>{text(inputDevice === "desktop" ? "guideDesktop" : "guideTouch")}</p>
    <p>{text("guideFeedback")}</p>
    <div className="yt-guidance-grid">
      {GUIDANCE_TILES.map(({letter, feedback, copy}) => {
        const isRevealed = revealed.has(feedback);
        return <div className="yt-guidance-example" key={feedback}>
          <RemoteButton className={`yt-tile ${isRevealed ? feedback : ""}`} disabled={disabled}
            aria-label={isRevealed ? `${letter}: ${text(copy)}` : `${text("guideFeedback")} ${letter}`}
            aria-pressed={isRevealed}
            onClick={() => setRevealed((previous) => new Set([...previous, feedback]))}>
            {letter}
          </RemoteButton>
          <p aria-live="polite">{isRevealed ? text(copy) : "\u00a0"}</p>
        </div>;
      })}
    </div>
    <RemoteButton className="yt-primary" disabled={disabled || revealed.size !== GUIDANCE_TILES.length} onClick={onComplete}>
      {text("continueToMenu")}
    </RemoteButton>
  </section>;
}
/** Renders the recoverable YouTube save failure action. */
export function SaveBanner({
  text,
  retry,
}: {
  /** Stores text. */
  text: (key: YouTubeCopyKey) => string;
  /** Stores retry. */
  retry: () => void;
}) {
  return (
    <div className="yt-banner error" role="alert">
      <span>{text("saveFailed")}</span>
      <RemoteButton onClick={retry}>{text("retry")}</RemoteButton>
    </div>
  );
}
