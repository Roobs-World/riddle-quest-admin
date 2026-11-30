import {useLayoutEffect, useRef, useState, type RefObject} from "react";
import {YouTubeNativeAnswerInput} from "../../../../../src/gameplay/components/local/LocalAnswerInput";
import type {YouTubeLocale} from "../../../../../src/gameplay/local/types";
import {CanvasSceneBuilder, paintCanvasScene, type CanvasNode} from "./canvasScene";

export type CanvasAnswerEditor = {
  ref: RefObject<HTMLInputElement | null>;
  onText: (text: string) => void; onBackspace: () => void; onSubmit: () => void;
  onComposition: (value: string) => void;
};

/** Canvas paints all visible UI; aligned transparent semantics provide native keyboard, touch and IME access. */
export function CanvasSurface({locale, screen, build, answer, announcement = "", paused = false}: {
  locale: YouTubeLocale; screen: string; build: (scene: CanvasSceneBuilder) => void;
  answer?: CanvasAnswerEditor; announcement?: string; paused?: boolean;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const semantics = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({width: Math.max(120, window.innerWidth), height: Math.max(120, window.innerHeight)});
  const [focused, setFocused] = useState<string | null>(null);
  const focusOwner = useRef<{id: string; screen: string; temporarilyRemoved: boolean} | null>(null);
  const [measurement] = useState(() => {
    const context = document.createElement("canvas").getContext("2d");
    if (!context) throw new Error("gamesnacks-canvas-unavailable");
    return context;
  });
  const builder = new CanvasSceneBuilder(measurement, size.width, locale);
  build(builder);
  const scene = builder.finish();
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const resize = (): void => setSize({width: Math.max(120, element.clientWidth), height: Math.max(120, element.clientHeight)});
    const resizeViewport = (): void => {
      const parent = element.parentElement;
      const padding = parent ? getComputedStyle(parent) : null;
      const available = parent ? parent.clientHeight - Number.parseFloat(padding?.paddingTop || "0") - Number.parseFloat(padding?.paddingBottom || "0") : window.innerHeight;
      const visual = window.visualViewport;
      const visibleHeight = visual ? visual.offsetTop + visual.height - element.getBoundingClientRect().top : available;
      element.style.height = `${Math.max(1, Math.min(available, visibleHeight))}px`;
      resize();
      const active = document.activeElement;
      if (active instanceof HTMLInputElement && element.contains(active)) active.scrollIntoView({block: "nearest"});
    };
    resizeViewport();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    window.addEventListener("resize", resizeViewport);
    window.visualViewport?.addEventListener("resize", resizeViewport);
    return () => { observer.disconnect(); window.removeEventListener("resize", resizeViewport); window.visualViewport?.removeEventListener("resize", resizeViewport); };
  }, []);
  useLayoutEffect(() => {
    const element = viewport.current;
    const target = canvas.current;
    const context = target?.getContext("2d");
    if (!element || !target || !context) return;
    // Cap the bitmap density and height; achievements never allocate a giant scrolling bitmap.
    const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    target.width = Math.ceil(size.width * ratio);
    target.height = Math.ceil(size.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const draw = (): void => paintCanvasScene(context, scene, size.height, element.scrollTop, focused);
    draw();
    let frame = 0;
    const scroll = (): void => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
    };
    element.addEventListener("scroll", scroll, {passive: true});
    return () => { element.removeEventListener("scroll", scroll); cancelAnimationFrame(frame); };
  }, [scene, size, focused]);
  useLayoutEffect(() => {
    focusOwner.current = null;
    if (viewport.current) viewport.current.scrollTop = 0;
    semantics.current?.querySelector<HTMLElement>("h1")?.focus({preventScroll: true});
  }, [screen]);
  useLayoutEffect(() => {
    const owner = focusOwner.current;
    if (!owner || owner.screen !== screen) return;
    const active = document.activeElement;
    if (active !== document.body && !semantics.current?.contains(active)) { focusOwner.current = null; return; }
    const node = Array.from(semantics.current?.querySelectorAll<HTMLElement>("[data-node]") ?? [])
      .find((element) => element.dataset.node === owner.id);
    if (!node && active === document.body) owner.temporarilyRemoved = true;
    else if (node && owner.temporarilyRemoved && active === document.body) {
      owner.temporarilyRemoved = false;
      (node.querySelector<HTMLInputElement>("input") ?? node).focus({preventScroll: true});
    }
  }, [scene, screen]);
  const style = (node: CanvasNode) => ({left: node.x, top: node.y, width: node.width, height: node.height});
  return <main ref={viewport} className="gs-viewport" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
    <div className="gs-scene" style={{height: Math.max(size.height, scene.height)}}>
      <canvas ref={canvas} className="gs-canvas" style={{width: size.width, height: size.height}} aria-hidden="true" />
      <div ref={semantics} className="gs-semantics" inert={paused} onFocusCapture={(event) => {
        const id = (event.target as HTMLElement).closest<HTMLElement>("[data-node]")?.dataset.node ?? null;
        focusOwner.current = id ? {id, screen, temporarilyRemoved: false} : null;
        setFocused(id);
      }} onBlurCapture={(event) => {
        if (event.target.isConnected) focusOwner.current = null;
        setFocused(null);
      }}>
        {scene.nodes.map((node) => {
          const props = {key: node.id, "data-node": node.id, className: "gs-semantic", style: style(node)};
          if (node.kind === "input" && answer) return <div {...props} className="gs-semantic gs-editor"
            onCompositionUpdate={(event) => answer.onComposition(event.data)} onCompositionEnd={() => answer.onComposition("")}>
            <YouTubeNativeAnswerInput ref={answer.ref} disabled={false} locale={locale} label={node.label}
              onText={answer.onText} onBackspace={answer.onBackspace} onSubmit={answer.onSubmit} />
          </div>;
          if (node.action) return <button {...props} type="button" onClick={node.action}
            aria-pressed={node.checked} aria-expanded={node.expanded}>{node.label}</button>;
          if (node.kind === "meter") return <div {...props} role="progressbar" aria-label={node.label}
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((node.ratio ?? 0) * 100)} />;
          if (node.heading) return <h1 {...props} tabIndex={-1}>{node.label}</h1>;
          return <p {...props}>{node.label}</p>;
        })}
      </div>
    </div>
    <div className="gs-live" role="status" aria-live="polite" aria-atomic="true">{announcement}</div>
  </main>;
}
