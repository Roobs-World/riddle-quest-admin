export type KeyboardKey = {label: string; html?: string; action?: number; layout?: number};
export type KeyboardOptions = {onShow?: (id: string) => void; onDone: (id: string, text: string, html: string) => void; onHide?: () => void; keyDisabled?: (key: unknown, before: string, after: string) => boolean};
export type OfficialKeyboard = {bind(id: string, opts: KeyboardOptions): void; show(id: string, opts: KeyboardOptions): void; hide(): void; setValue(id: string, html: string): void; valueText(id: string): string};
declare global {interface Window {AirConsoleKeyboard?: new (id: string, options: {layouts: KeyboardKey[][][]; prevent_body_click: boolean}) => OfficialKeyboard;}}
export const escapeKeyboardText = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
