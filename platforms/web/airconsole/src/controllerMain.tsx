import {secureNonce} from "./secureNonce";
import {createRoot} from "react-dom/client";
import {useEffect, useRef, useState} from "react";
import {AIRCONSOLE_SCREEN, createAirConsole, record, type AirConsoleApi} from "./airconsoleApi";
import type {ControllerView} from "./remoteRegistry";
import {ControllerKeyboard} from "./ControllerKeyboard";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {translateLocalGameLabel, youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import {airconsoleCopy} from "./airconsoleCopy";
import "./airconsole.css";

type State = {locale: string; epoch: string; nonce: string; master: boolean; ready: boolean; paused: boolean; failed: boolean; view: ControllerView | null};
function parseState(value: unknown): State | null {
  if (!record(value) || value.rq !== 1 || value.kind !== "state" || typeof value.epoch !== "string" || value.epoch.length > 64 || typeof value.nonce !== "string" || typeof value.locale !== "string" || value.locale.length > 20 ||
    ![value.master,value.ready,value.paused,value.failed].every(item => typeof item === "boolean")) return null;
  if (value.view !== null) {
    if (!record(value.view) || !Number.isSafeInteger(value.view.revision) || !Array.isArray(value.view.actions) || value.view.actions.length > 100 ||
      !value.view.actions.every(item => record(item) && typeof item.id === "string" && item.id.length < 100 && typeof item.label === "string" && item.label.length < 500 && typeof item.disabled === "boolean")) return null;
    const editor = value.view.editor;
    if (editor !== undefined && (!record(editor) || typeof editor.id !== "string" || editor.id.length > 100 || typeof editor.label !== "string" || typeof editor.locale !== "string" || typeof editor.disabled !== "boolean" ||
      !Array.isArray(editor.alphabet) || editor.alphabet.length > 3000 || !editor.alphabet.every(letter => typeof letter === "string" && letter.length < 40 && !/[<>]/u.test(letter)))) return null;
  }
  return value as unknown as State;
}
function Controller() {
  const [state, setState] = useState<State | null>(null);
  const [locale, setLocale] = useState(resolveYouTubeLocale(navigator.language));
  const [connected, setConnected] = useState(false);
  const [sdkFailed, setSdkFailed] = useState(false);
  const [keyboardFailed, setKeyboardFailed] = useState(false);
  const [locallyPaused, setLocallyPaused] = useState(false);
  const apiRef = useRef<AirConsoleApi | null>(null);
  const nonce = useRef(secureNonce());
  const sequence = useRef(0);
  const lastState = useRef<State | null>(null);
  const lastSeen = useRef(0);
  const copy = airconsoleCopy(locale);
  const text = (key: Parameters<typeof youtubeText>[1]) => youtubeText(locale, key);
  useEffect(() => {
    let api: AirConsoleApi;
    let alive = true, ready = false, ad = false, nativePaused = false;
    const paused = () => {if (alive) setLocallyPaused(ad || nativePaused || document.hidden);};
    const heartbeat = () => {
      if (!ready) return;
      api.message(AIRCONSOLE_SCREEN, {rq: 1, kind: "heartbeat", nonce: nonce.current, sequence: ++sequence.current, visible: !document.hidden && !ad && !nativePaused});
      if (Date.now() - lastSeen.current > 8_000) {setConnected(false); api.message(AIRCONSOLE_SCREEN, {rq: 1, kind: "hello", nonce: nonce.current});}
    };
    try {api = createAirConsole("portrait"); apiRef.current = api;}
    catch {setSdkFailed(true); return;}
    api.onReady = () => {
      ready = true; setLocale(resolveYouTubeLocale(api.getLanguage(api.getDeviceId())));
      api.message(AIRCONSOLE_SCREEN, {rq: 1, kind: "hello", nonce: nonce.current}); heartbeat();
    };
    api.onConnect = device => {if (device === AIRCONSOLE_SCREEN) {api.message(AIRCONSOLE_SCREEN, {rq: 1, kind: "hello", nonce: nonce.current}); heartbeat();}};
    api.onDisconnect = device => {if (device === AIRCONSOLE_SCREEN) setConnected(false);};
    api.onMessage = (device, value) => {
      if (!alive || device !== AIRCONSOLE_SCREEN) return;
      const next = parseState(value);
      if (!next || next.nonce !== nonce.current) return;
      const previous = lastState.current;
      if (previous?.epoch === next.epoch && previous.view && next.view && next.view.revision < previous.view.revision) return;
      lastSeen.current = Date.now(); lastState.current = next; setState(next); setConnected(true);
    };
    api.onPause = () => {nativePaused = true; paused(); heartbeat();};
    api.onResume = () => {nativePaused = false; paused(); heartbeat();};
    api.onAdShow = () => {ad = true; paused(); heartbeat();};
    api.onAdComplete = () => {ad = false; paused(); heartbeat();};
    const visibility = () => {paused(); heartbeat();};
    document.addEventListener("visibilitychange", visibility);
    const timer = window.setInterval(heartbeat, 2000);
    const readyTimeout = window.setTimeout(() => {if (!ready) setSdkFailed(true);}, 15000);
    return () => {alive = false; window.clearTimeout(readyTimeout); window.clearInterval(timer); document.removeEventListener("visibilitychange", visibility); api.destroy(); apiRef.current = null;};
  }, []);
  const enabled = connected && state?.master && state.ready && !state.paused && !state.failed && !locallyPaused;
  const send = (id: string, inserted?: string, editorIdentity?: string) => {
    const current = lastState.current;
    if (!enabled || !current?.view || current !== state) return;
    if (editorIdentity && editorIdentity !== `${current.epoch}:${current.view.revision}:${current.view.editor?.id}`) return;
    apiRef.current?.message(AIRCONSOLE_SCREEN, {rq: 1, kind: "action", nonce: nonce.current, sequence: ++sequence.current,
      epoch: current.epoch, revision: current.view.revision, id, ...(inserted === undefined ? {} : {text: inserted})});
  };
  const actionLabel = (label: string) => translateLocalGameLabel(label, resolveYouTubeLocale(state?.locale ?? "en"), locale);
  const editor = enabled ? state?.view?.editor : undefined;
  const identity = `${state?.epoch}:${state?.view?.revision}:${editor?.id}`;
  return <main className="ac-controller" lang={locale} dir={youtubeDirection(locale)}>
    <h1>{text("title")}</h1>
    {sdkFailed ? <><p role="alert">{text("operationFailed")}</p><button onClick={() => location.reload()}>{text("retry")}</button></> : !connected ? <p role="status">{copy.connect}</p> : !state?.master ? <p role="status">{copy.waiting}</p> : <>
      <p>{copy.controls}</p>
      {(state.paused || locallyPaused) && !state.failed && <p role="status">{text("paused")}</p>}
      {state.failed && <><p role="alert">{text("operationFailed")}</p><button onClick={() => apiRef.current?.message(AIRCONSOLE_SCREEN, {rq: 1, kind: "reload", nonce: nonce.current, sequence: ++sequence.current, epoch: state.epoch})}>{text("retry")}</button></>}
      {keyboardFailed && <><p role="alert">{text("operationFailed")}</p><button onClick={() => location.reload()}>{text("retry")}</button></>}
      <div className="ac-controller-actions" inert={!enabled}>
        {state.view?.actions.map(action => <button key={action.id} type="button" disabled={!enabled || action.disabled} onClick={() => send(action.id)}>{actionLabel(action.label)}</button>)}
      </div>
    </>}
    <ControllerKeyboard identity={identity} editor={editor && !keyboardFailed ? {...editor, label: actionLabel(editor.label)} : null} phoneLocale={locale}
      onInsert={value => {if (editor) send(editor.id, value, identity);}} onFailure={() => setKeyboardFailed(true)} />
  </main>;
}
const root = document.getElementById("root");
if (!root) throw new Error("airconsole-controller-root-missing");
createRoot(root).render(<Controller />);
