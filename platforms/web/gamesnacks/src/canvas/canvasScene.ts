import {splitGraphemes} from "../../../../../src/gameplay/input/graphemes";
import type {YouTubeLocale} from "../../../../../src/gameplay/local/types";

export type CanvasNode = {
  id: string; x: number; y: number; width: number; height: number;
  kind: "text" | "button" | "input" | "tile" | "meter";
  label: string; lines: string[]; size: number; heading?: boolean;
  action?: () => void; checked?: boolean; expanded?: boolean;
  tone?: "primary" | "correct" | "present" | "absent" | "hint";
  symbol?: string; ratio?: number; active?: boolean;
};
export type CanvasScene = {nodes: CanvasNode[]; height: number; width: number; rtl: boolean};
const font = (size: number, strong = false): string => `${strong ? 700 : 500} ${size}px system-ui, sans-serif`;

/** Locale-aware measured wrapping preserves words and grapheme clusters, including IME scripts. */
function wrap(context: CanvasRenderingContext2D, value: string, width: number, locale: YouTubeLocale): string[] {
  const segments = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter(locale, {granularity: "word"}).segment(value), ({segment}) => segment)
    : splitGraphemes(value, locale);
  const lines: string[] = [];
  let line = "";
  for (const word of segments) {
    if (context.measureText(line + word).width <= width) { line += word; continue; }
    if (line.trim()) lines.push(line.trim());
    line = "";
    if (context.measureText(word).width <= width) { line = word.trimStart(); continue; }
    for (const character of splitGraphemes(word, locale)) {
      if (line && context.measureText(line + character).width > width) { lines.push(line); line = ""; }
      line += character;
    }
  }
  if (line.trim() || !lines.length) lines.push(line.trim());
  return lines;
}

/** Layout contains presentation only; all game actions delegate to the canonical authority. */
export class CanvasSceneBuilder {
  readonly nodes: CanvasNode[] = [];
  readonly rtl: boolean;
  readonly x: number;
  readonly contentWidth: number;
  readonly width: number;
  readonly locale: YouTubeLocale;
  private context: CanvasRenderingContext2D;
  private y = 24;
  constructor(context: CanvasRenderingContext2D, width: number, locale: YouTubeLocale) {
    this.context = context; this.width = width; this.locale = locale;
    this.rtl = locale === "ar";
    this.contentWidth = Math.min(720, width - 32);
    this.x = (width - this.contentWidth) / 2;
  }
  text(id: string, label: string, heading = false, size = heading ? 28 : 17): void {
    this.context.font = font(size, heading);
    const lines = wrap(this.context, label, this.contentWidth - 8, this.locale);
    const height = lines.length * size * 1.5 + 12;
    this.nodes.push({id, label, kind: "text", x: this.x + 4, y: this.y, width: this.contentWidth - 8, height, lines, size, heading});
    this.y += height + 6;
  }
  button(id: string, label: string, action: () => void, options: Partial<Pick<CanvasNode, "tone" | "checked" | "expanded">> = {}): void {
    this.context.font = font(18, true);
    const lines = wrap(this.context, label, this.contentWidth - 40, this.locale);
    const height = Math.max(54, lines.length * 27 + 24);
    this.nodes.push({id, label, action, kind: "button", x: this.x, y: this.y, width: this.contentWidth, height, lines, size: 18, ...options});
    this.y += height + 12;
  }
  input(label: string, composition: string): void {
    this.context.font = font(18);
    const lines = wrap(this.context, composition || label, this.contentWidth - 32, this.locale);
    const height = Math.max(56, lines.length * 27 + 24);
    this.nodes.push({id: "answer-input", label, kind: "input", x: this.x, y: this.y, width: this.contentWidth, height, lines, size: 18});
    this.y += height + 12;
  }
  tiles(id: string, tiles: {letter: string; label: string; tone?: CanvasNode["tone"]; symbol?: string; action?: () => void; active?: boolean}[]): void {
    const columns = Math.max(1, Math.min(tiles.length, Math.floor((this.contentWidth + 6) / 50)));
    const tileWidth = Math.min(64, (this.contentWidth - (columns - 1) * 6) / columns);
    tiles.forEach((tile, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const rowCount = Math.min(columns, tiles.length - row * columns);
      const offset = (this.contentWidth - (rowCount * (tileWidth + 6) - 6)) / 2;
      this.nodes.push({id: `${id}-${index}`, kind: "tile", x: this.x + offset + (this.rtl ? rowCount - column - 1 : column) * (tileWidth + 6),
        y: this.y + row * 76, width: tileWidth, height: 68, label: tile.label, lines: [tile.letter || "·"], size: 24,
        action: tile.action, tone: tile.tone, symbol: tile.symbol, active: tile.active});
    });
    this.y += Math.ceil(tiles.length / columns) * 76 + 8;
  }
  keys(keys: {id: string; label: string; action: () => void; display?: string}[]): void {
    const columns = Math.max(1, Math.floor((this.contentWidth + 6) / 50));
    const keyWidth = (this.contentWidth - (columns - 1) * 6) / columns;
    keys.forEach((key, index) => {
      this.nodes.push({id: key.id, kind: "button", label: key.label, lines: [key.display ?? key.label], size: 18, action: key.action,
        x: this.x + (this.rtl ? columns - index % columns - 1 : index % columns) * (keyWidth + 6),
        y: this.y + Math.floor(index / columns) * 54, width: keyWidth, height: 48});
    });
    this.y += Math.ceil(keys.length / columns) * 54 + 12;
  }
  meter(id: string, label: string, ratio: number): void {
    this.text(`${id}-label`, label, false, 16);
    this.nodes.push({id, label, kind: "meter", x: this.x, y: this.y, width: this.contentWidth, height: 12, lines: [], size: 16, ratio: Math.max(0, Math.min(1, ratio))});
    this.y += 28;
  }
  finish(): CanvasScene { return {nodes: this.nodes, height: this.y + 32, width: this.width, rtl: this.rtl}; }
}

/** A single viewport-sized bitmap is repainted on demand, independent of scrollable content length. */
export function paintCanvasScene(context: CanvasRenderingContext2D, scene: CanvasScene, viewportHeight: number, scroll: number, focused: string | null): void {
  const background = context.createLinearGradient(0, 0, scene.width, viewportHeight);
  background.addColorStop(0, "#17152f"); background.addColorStop(1, "#080f21");
  context.fillStyle = background; context.fillRect(0, 0, scene.width, viewportHeight);
  context.save(); context.translate(0, -scroll);
  context.direction = scene.rtl ? "rtl" : "ltr";
  context.textBaseline = "middle";
  for (const node of scene.nodes) {
    if (node.y + node.height < scroll || node.y > scroll + viewportHeight) continue;
    const isBox = node.kind !== "text";
    if (isBox) {
      context.fillStyle = node.tone === "primary" ? "#7753d4" : node.tone === "correct" ? "#126349" : node.tone === "present" ? "#74540b" : node.tone === "hint" ? "#284b82" : "#25253e";
      context.beginPath(); context.roundRect(node.x, node.y, node.width, node.height, node.kind === "meter" ? 6 : 12); context.fill();
      if (node.kind === "meter") {
        context.fillStyle = "#66e4cc";
        context.fillRect(scene.rtl ? node.x + node.width * (1 - (node.ratio ?? 0)) : node.x, node.y, node.width * (node.ratio ?? 0), node.height);
        continue;
      }
      context.strokeStyle = focused === node.id ? "#ffffff" : node.active ? "#80f5e0" : "#77728e";
      context.lineWidth = focused === node.id || node.active ? 3 : 1;
      context.stroke();
    }
    context.fillStyle = node.heading ? "#cfc1ff" : "#ffffff";
    context.font = font(node.size, node.heading || isBox);
    context.textAlign = node.kind === "tile" ? "center" : scene.rtl ? "right" : "left";
    const textX = node.kind === "tile" ? node.x + node.width / 2 : scene.rtl ? node.x + node.width - (isBox ? 16 : 0) : node.x + (isBox ? 16 : 0);
    const lineHeight = node.size * 1.5;
    const top = node.y + (node.height - node.lines.length * lineHeight) / 2 + lineHeight / 2 - (node.symbol ? 7 : 0);
    node.lines.forEach((line, index) => context.fillText(line, textX, top + index * lineHeight, node.width - (node.kind === "tile" ? 8 : isBox ? 32 : 0)));
    if (node.symbol) { context.font = font(13, true); context.fillText(node.symbol, textX, node.y + node.height - 12); }
  }
  context.restore();
}
