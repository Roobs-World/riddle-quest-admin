import {useSyncExternalStore} from "react";
import type {YouTubeLocale} from "../../../../../src/platform/contracts/localGamePolicy";
import type {PlaygamaAudio} from "./PlaygamaAudio";
import {playgamaAudioCopy} from "./PlaygamaAudioCopy";
import "./playgamaAudio.css";

export function PlaygamaAudioToggle({audio, locale, disabled = false}: {audio: PlaygamaAudio; locale: YouTubeLocale; disabled?: boolean}) {
  const muted = useSyncExternalStore(audio.subscribe, audio.getSnapshot, audio.getSnapshot);
  const copy = playgamaAudioCopy[locale];
  const label = muted ? copy.unmute : copy.mute;
  return <button type="button" className="playgama-audio-toggle" data-playgama-audio-toggle="true" disabled={disabled}
    aria-label={label} title={label} onClick={() => {
      audio.toggleMuted();
      audio.unlockFromGesture();
    }}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      {muted ? <path d="m16 9 6 6m0-6-6 6" /> : <><path d="M15 8a6 6 0 0 1 0 8" /><path d="M18 5a10 10 0 0 1 0 14" /></>}
    </svg>
    <span>{label}</span>
  </button>;
}
