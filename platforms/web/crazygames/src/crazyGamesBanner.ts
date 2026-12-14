import type {CrazyGamesApi} from "./crazyGamesSdk";

type Options = Readonly<{isAllowed: () => boolean; subscribe: (listener: () => void) => () => void;
  onUnavailable: () => void}>;

/** One visible menu placement, without background refreshes or hidden ad impressions. */
export function createCrazyGamesBanner(api: CrazyGamesApi, options: Options) {
  let active = true;
  let pending = false;
  let lastRequest = -Infinity;
  let detachCurrent = () => {};
  let updateCurrent = () => {};
  return {
    attach(container: HTMLElement) {
      detachCurrent();
      let attached = true;
      let displayed = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const clear = () => {
        // Clearing a placement that was never filled is still an ad call to the SDK; skip it.
        if (!displayed) return;
        displayed = false;
        try { api.banner?.clearBanner(container.id); } catch { /* An unavailable placement never blocks the menu. */ }
      };
      const visible = () => {
        const rect = container.getBoundingClientRect();
        return container.isConnected && rect.width >= 320 && rect.height >= 50 && rect.left >= 0 &&
          rect.top >= 0 && rect.right <= window.innerWidth && rect.bottom <= window.innerHeight;
      };
      const update = () => {
        if (timer) { clearTimeout(timer); timer = undefined; }
        if (!attached || !active || !options.isAllowed() || !visible()) { clear(); return; }
        if (pending || displayed || !api.banner) return;
        const wait = 20_000 - (performance.now() - lastRequest);
        if (wait > 0) { timer = setTimeout(update, wait); return; }
        pending = true;
        lastRequest = performance.now();
        void Promise.resolve().then(() => {
          if (!attached || !active || !options.isAllowed() || !visible()) return false;
          return api.banner!.requestResponsiveBanner(container.id).then(() => true);
        }).then(requested => {
          displayed = requested;
          if (!attached || !active || !options.isAllowed() || !visible()) clear();
        }).catch(() => {
          clear();
          if (active && attached) options.onUnavailable();
        }).finally(() => { pending = false; updateCurrent(); });
      };
      const observer = new IntersectionObserver(update, {threshold: 1});
      observer.observe(container);
      const unsubscribe = options.subscribe(update);
      window.addEventListener("resize", update);
      updateCurrent = update;
      update();
      const detach = () => {
        if (!attached) return;
        attached = false;
        if (timer) clearTimeout(timer);
        observer.disconnect(); unsubscribe(); window.removeEventListener("resize", update); clear();
      };
      detachCurrent = detach;
      return detach;
    },
    retire() { active = false; detachCurrent(); updateCurrent = () => {}; },
  };
}
