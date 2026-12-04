import type {RemoteAction, RemoteControlPort, RemoteTextEditor} from "../../../../src/gameplay/remote/RemoteControls";

function available(element: HTMLElement | null) {
  if (!element?.isConnected || !element.getClientRects().length) return false;
  for (let current: HTMLElement | null = element; current; current = current.parentElement) {
    if (current.inert || current.hasAttribute("inert") || current.hidden || current.getAttribute("aria-hidden") === "true") return false;
  }
  return true;
}
export type ControllerView = {
  revision: number;
  actions: Array<{id: string; label: string; disabled: boolean}>;
  editor?: {id: string; label: string; locale: string; disabled: boolean; alphabet: readonly string[]};
};
export function createRemoteRegistry(onChange: () => void) {
  const actions = new Map<string, RemoteAction>();
  const editors = new Map<string, RemoteTextEditor>();
  let revision = 0;
  let queued = false;
  const changed = () => {
    revision++;
    if (queued) return;
    queued = true;
    void Promise.resolve().then(() => { queued = false; onChange(); });
  };
  const port: RemoteControlPort = {
    setAction(action) { actions.set(action.id, action); changed(); return () => {if (actions.get(action.id) === action) {actions.delete(action.id); changed();}}; },
    setEditor(editor) { editors.set(editor.id, editor); changed(); return () => {if (editors.get(editor.id) === editor) {editors.delete(editor.id); changed();}}; },
  };
  return {
    port,
    view(): ControllerView {
      const editor = [...editors.values()].find(row => available(row.element()));
      return {revision, actions: [...actions.values()].filter(row => available(row.element()) && row.label).map(({id, label, disabled}) => ({id, label, disabled})),
        ...(editor ? {editor: {id: editor.id, label: editor.label, locale: editor.locale, disabled: editor.disabled, alphabet: editor.alphabet}} : {})};
    },
    invoke(id: string, expectedRevision: number, text?: string) {
      if (expectedRevision !== revision) return false;
      if (text !== undefined) {
        const editor = editors.get(id);
        if (!editor || editor.disabled || !available(editor.element()) || text.length > 160 || /[\u0000-\u001f<>]/u.test(text)) return false;
        const permitted = new Set(editor.alphabet.reduce<string[]>((letters, letter) => letters.concat([...letter.toLocaleUpperCase(editor.locale)]), []));
        if ([...text.normalize("NFC").toLocaleUpperCase(editor.locale)].some(letter => !permitted.has(letter))) return false;
        editor.insert(text.normalize("NFC"));
      } else {
        const action = actions.get(id);
        if (!action || action.disabled || !available(action.element())) return false;
        action.invoke();
      }
      return true;
    },
    clear() { actions.clear(); editors.clear(); changed(); },
  };
}
