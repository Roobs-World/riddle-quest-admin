import {afterEach, beforeEach, expect, it, jest} from "@jest/globals";
import type {GameSessionState} from "../../../session/gameSession";
const refs: {current: unknown}[] = [];
let refIndex = 0; let effectIndex = 0;
const effects: {deps: readonly unknown[]; cleanup?: () => void}[] = [];
const effect = (fn: () => void | (() => void), deps: readonly unknown[]) => {
  const index = effectIndex++; const old = effects[index];
  if (old && deps.length === old.deps.length && deps.every((v, i) => Object.is(v, old.deps[i]))) return;
  old?.cleanup?.(); effects[index] = {deps, cleanup: fn() || undefined};
};
jest.mock("react", () => ({useRef: (value: unknown) => refs[refIndex++] ?? (refs[refIndex - 1] = {current: value}), useCallback: <T>(fn: T) => fn, useEffect: effect, useLayoutEffect: effect}));
jest.mock("../../../../settings/browser/playerPreferences", () => ({setPlayerMuted: jest.fn()}));
import {setPlayerMuted} from "../../../../settings/browser/playerPreferences";
import {useGameAudio} from "../useGameAudio";
let doc: EventTarget & {hidden: boolean};
let descriptor: PropertyDescriptor | undefined;
const state = (muted = false, paused = false) => ({muted, paused} as GameSessionState);
const render = (value: GameSessionState, blocked = false) => {refIndex = effectIndex = 0; return useGameAudio(value, blocked);};
beforeEach(() => {doc = Object.assign(new EventTarget(), {hidden: false}); descriptor = Object.getOwnPropertyDescriptor(globalThis, "document"); Object.defineProperty(globalThis, "document", {value: doc, configurable: true}); refs.splice(0); effects.splice(0); jest.mocked(setPlayerMuted).mockClear();});
afterEach(() => {effects.splice(0).forEach(row => row.cleanup?.()); if (descriptor) Object.defineProperty(globalThis, "document", descriptor); else Reflect.deleteProperty(globalThis, "document");});
function mount() {
  const game = render(state());
  const music = {paused: true, play: jest.fn(async () => {music.paused = false;}), pause: jest.fn(() => {music.paused = true;})};
  game.musicRef.current = music as unknown as HTMLAudioElement;
  doc.dispatchEvent(new Event("pointerup"));
  return music;
}
it("temporary target pause synchronously silences audio without changing the player's mute preference", () => {
  const music = mount(); expect(music.paused).toBe(false);
  render(state(), true); expect(music.paused).toBe(true);
  doc.dispatchEvent(new Event("keydown")); expect(music.paused).toBe(true);
  expect(setPlayerMuted).toHaveBeenCalledTimes(1); expect(setPlayerMuted).toHaveBeenCalledWith(false);
  render(state(), false); expect(music.paused).toBe(false);
});
it("ending an ad cannot override a player mute or hidden document", () => {
  const music = mount(); render(state(true), true); render(state(true), false); expect(music.paused).toBe(true);
  doc.hidden = true; render(state(false), false); expect(music.paused).toBe(true);
  doc.dispatchEvent(new Event("pointerup")); expect(music.paused).toBe(true);
});
it("ending an ad cannot override the game's independent pause", () => {
  const music = mount(); render(state(false, true), true); render(state(false, true), false); expect(music.paused).toBe(true);
});
