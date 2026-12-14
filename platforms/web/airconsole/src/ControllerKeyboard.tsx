import {useId, useLayoutEffect, useRef} from "react";
import {splitGraphemes} from "../../../../src/gameplay/input/graphemes";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {escapeKeyboardText, type KeyboardKey, type KeyboardOptions, type OfficialKeyboard} from "./keyboardApi";
import type {ControllerView} from "./remoteRegistry";

type Editor = NonNullable<ControllerView["editor"]>;
export function ControllerKeyboard({editor, identity, phoneLocale, onInsert, onFailure}: {
  editor: Editor | null; identity: string; phoneLocale: YouTubeLocale; onInsert: (text: string) => void; onFailure: () => void;
}) {
  const containerId = useId(), inputId = useId();
  const retainedAlphabet = useRef<readonly string[]>([]);
  if (editor) retainedAlphabet.current = editor.alphabet;
  const alphabetKey = JSON.stringify(retainedAlphabet.current);
  const latest = useRef({identity, editor, onInsert, onFailure});
  const openedIdentity = useRef("");
  const keyboard = useRef<OfficialKeyboard | null>(null);
  const optionsRef = useRef<KeyboardOptions | null>(null);
  useLayoutEffect(() => {latest.current = {identity, editor, onInsert, onFailure};});
  useLayoutEffect(() => {
    const alphabet = JSON.parse(alphabetKey) as string[];
    if (!alphabet.length) return;
    const Constructor = window.AirConsoleKeyboard;
    if (!Constructor) {latest.current.onFailure(); return;}
    const pages = Math.max(1, Math.ceil(alphabet.length / 32));
    const layouts: KeyboardKey[][][] = Array.from({length: pages}, (_, page) => {
      const letters = alphabet.slice(page * 32, (page + 1) * 32);
      const rows: KeyboardKey[][] = [];
      for (let index = 0; index < letters.length; index += 8) rows.push(letters.slice(index, index + 8).map(letter => ({label: escapeKeyboardText(letter), html: escapeKeyboardText(letter)})));
      if (pages > 1) rows.push([{label: `‹ ${page + 1}/${pages}`, layout: (page + pages - 1) % pages}, {label: `${page + 1}/${pages} ›`, layout: (page + 1) % pages}]);
      return rows;
    });
    const instance = new Constructor(containerId, {layouts, prevent_body_click: true}); keyboard.current = instance;
    let active = true;
    const options: KeyboardOptions = {
      onShow: () => {openedIdentity.current = latest.current.identity;},
      onDone: (_id, value) => {
        const current = latest.current;
        if (!active || !current.editor || current.editor.disabled || openedIdentity.current !== current.identity) return;
        if (value.length > 160) {current.onFailure(); return;}
        current.onInsert(value);
        instance.setValue(inputId, "");
      },
      keyDisabled: (key, before, after) => {
        if (!latest.current.editor || latest.current.editor.disabled) return true;
        if (!key || typeof key !== "object" || !("html" in key) || typeof key.html !== "string") return false;
        return before.length + key.html.length + after.length > 160;
      },
    };
    optionsRef.current = options;
    instance.setValue(inputId, "");
    instance.bind(inputId, options);
    return () => {
      active = false; instance.setValue(inputId, ""); instance.hide();
      keyboard.current = null; optionsRef.current = null;
      const container = document.getElementById(containerId);
      while (container?.firstChild) container.removeChild(container.firstChild);
    };
  }, [alphabetKey, containerId, inputId, phoneLocale]);
  useLayoutEffect(() => {
    const instance = keyboard.current;
    openedIdentity.current = "";
    if (instance) {instance.setValue(inputId, ""); instance.hide();}
  }, [identity, inputId]);
  const enabled = Boolean(editor && !editor.disabled);
  const insertBatch = () => {
    const current = latest.current, instance = keyboard.current;
    if (!instance || !current.editor || current.editor.disabled || openedIdentity.current !== current.identity) return;
    const value = instance.valueText(inputId);
    if (value.length > 160) {current.onFailure(); return;}
    if (value) current.onInsert(value);
    instance.setValue(inputId, ""); instance.hide(); openedIdentity.current = "";
  };
  const erase = () => {
    const current = latest.current, instance = keyboard.current;
    if (!instance || !current.editor || current.editor.disabled || openedIdentity.current !== current.identity) return;
    const value = splitGraphemes(instance.valueText(inputId), current.editor.locale).slice(0, -1).join("");
    instance.setValue(inputId, escapeKeyboardText(value));
  };
  const cancel = () => {const instance = keyboard.current; if (instance) {instance.setValue(inputId, ""); instance.hide();} openedIdentity.current = "";};
  return <section className="ac-editor" hidden={!enabled} inert={!enabled} aria-label={editor?.label}>
    <p>{editor?.label}</p>
    <div key={`${alphabetKey}:${phoneLocale}`} id={inputId} className="ac-keyboard-input" role="button" tabIndex={enabled ? 0 : -1} aria-label={editor?.label}
      onKeyDown={event => {if (enabled && (event.key === "Enter" || event.key === " ") && optionsRef.current) {event.preventDefault(); keyboard.current?.show(inputId, optionsRef.current);}}} />
    <div id={containerId} />
    <div className="ac-keyboard-actions">
      <button type="button" disabled={!enabled} onClick={erase}>{youtubeText(phoneLocale, "backspace")}</button>
      <button type="button" disabled={!enabled} onClick={insertBatch} aria-label={editor?.label}>✓</button>
      <button type="button" disabled={!enabled} onClick={cancel}>{youtubeText(phoneLocale, "cancel")}</button>
    </div>
  </section>;
}
