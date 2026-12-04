import {createContext, useContext, useId, useLayoutEffect, useRef, type ButtonHTMLAttributes, type ReactNode} from "react";

export type RemoteAction = Readonly<{
  id: string;
  label: string;
  disabled: boolean;
  element: () => HTMLElement | null;
  invoke: () => void;
}>;
export type RemoteTextEditor = Readonly<{
  id: string;
  label: string;
  locale: string;
  disabled: boolean;
  element: () => HTMLElement | null;
  alphabet: readonly string[];
  insert: (value: string) => void;
}>;
export interface RemoteControlPort {
  setAction(action: RemoteAction): () => void;
  setEditor(editor: RemoteTextEditor): () => void;
}
export const RemoteControlsContext = createContext<RemoteControlPort | null>(null);

function labelText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(labelText).join(" ");
  if (node && typeof node === "object" && "props" in node) return labelText((node.props as {children?: ReactNode}).children);
  return "";
}

/** A remote host calls the same committed callback as this real game control. */
export function RemoteButton({onClick, children, ...props}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {onClick?: () => void}) {
  const port = useContext(RemoteControlsContext);
  const id = useId();
  const element = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!port || !onClick) return;
    return port.setAction({id, label: props["aria-label"] || labelText(children).replace(/\s+/g, " ").trim(),
      disabled: Boolean(props.disabled), element: () => element.current, invoke: onClick});
  });
  const activate = () => {
    for (let current: HTMLElement | null = element.current; current; current = current.parentElement) {
      if (current.hasAttribute("inert")) return;
    }
    if (!props.disabled) onClick?.();
  };
  return <button {...props} ref={element} onClick={activate}>{children}</button>;
}

export function RemoteTextInput({label, locale, disabled, alphabet, onText}: {
  label: string; locale: string; disabled: boolean; alphabet: readonly string[]; onText: (value: string) => void;
}) {
  const port = useContext(RemoteControlsContext);
  const id = useId();
  const element = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => port?.setEditor({id, label, locale, disabled, alphabet, element: () => element.current, insert: onText}));
  return <p ref={element} className="remote-text-prompt">{label}</p>;
}
