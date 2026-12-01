import {createItchSdkPort, ITCH_SAVE_KEY} from "./ItchSdkPort";

class BrowserDocument extends EventTarget {
  visibilityState: "visible" | "hidden" = "visible";
}

describe("itch.io local browser adapter", () => {
  const originalGlobals = new Map(["window", "document", "navigator"].map(name =>
    [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  let browserDocument: BrowserDocument;
  let browserWindow: EventTarget;
  let browserNavigator: {language: string};
  let saved: Map<string, string>;
  let storage: {getItem: jest.Mock<string | null, [string]>; setItem: jest.Mock<void, [string, string]>};

  beforeEach(() => {
    saved = new Map();
    storage = {
      getItem: jest.fn((key: string) => saved.get(key) ?? null),
      setItem: jest.fn((key: string, value: string) => { saved.set(key, value); }),
    };
    browserDocument = new BrowserDocument();
    browserWindow = Object.assign(new EventTarget(), {localStorage: storage});
    browserNavigator = {language: "fr-FR"};
    for (const [name, value] of Object.entries({window: browserWindow, document: browserDocument, navigator: browserNavigator})) {
      Object.defineProperty(globalThis, name, {value, configurable: true});
    }
  });

  afterEach(() => {
    for (const [name, descriptor] of originalGlobals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  });

  it("keeps progress across adapter instances using only the stable itch save key", async () => {
    saved.set("unrelated-progress", "other-game");
    const first = createItchSdkPort();
    expect(await first.loadData()).toBe("");
    await first.saveData("validated-game-save");
    expect(saved.get(ITCH_SAVE_KEY)).toBe("validated-game-save");
    expect(await createItchSdkPort().loadData()).toBe("validated-game-save");
    expect(saved.get("unrelated-progress")).toBe("other-game");
    expect(storage.setItem).toHaveBeenCalledTimes(1);
  });

  it("does not replace an unavailable save with empty progress or hide a failed write", async () => {
    const sdk = createItchSdkPort();
    storage.getItem.mockImplementationOnce(() => { throw new Error("storage access denied"); });
    await expect(sdk.loadData()).rejects.toThrow("storage access denied");
    expect(storage.setItem).not.toHaveBeenCalled();

    saved.set(ITCH_SAVE_KEY, "previous-save");
    storage.setItem.mockImplementationOnce(() => { throw new Error("quota exceeded"); });
    await expect(sdk.saveData("next-save")).rejects.toThrow("quota exceeded");
    expect(await sdk.loadData()).toBe("previous-save");
  });

  it("preserves malformed data for the shared game's explicit recovery flow", async () => {
    saved.set(ITCH_SAVE_KEY, "{broken");
    expect(await createItchSdkPort().loadData()).toBe("{broken");
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("uses the browser language and falls back to English when no language is available", async () => {
    const sdk = createItchSdkPort();
    expect(await sdk.getLanguage()).toBe("fr-FR");
    browserNavigator.language = "";
    expect(await sdk.getLanguage()).toBe("en");
    expect(sdk.inPlayablesEnvironment).toBe(false);
  });

  it("pauses immediately when hidden and only resumes a visible page", () => {
    const sdk = createItchSdkPort();
    browserDocument.visibilityState = "hidden";
    const pause = jest.fn();
    const resume = jest.fn();
    const removePause = sdk.onPause(pause);
    const removeResume = sdk.onResume(resume);
    expect(pause).toHaveBeenCalledTimes(1);

    browserWindow.dispatchEvent(new Event("focus"));
    browserWindow.dispatchEvent(new Event("pageshow"));
    expect(resume).not.toHaveBeenCalled();

    browserDocument.visibilityState = "visible";
    browserDocument.dispatchEvent(new Event("visibilitychange"));
    expect(resume).toHaveBeenCalledTimes(1);
    browserWindow.dispatchEvent(new Event("blur"));
    browserWindow.dispatchEvent(new Event("pagehide"));
    expect(pause).toHaveBeenCalledTimes(3);
    removePause();
    removeResume();
  });

  it("mutes hidden or unfocused pages and restores the visible page's audio", () => {
    const sdk = createItchSdkPort();
    const audio = jest.fn();
    const removeAudio = sdk.onAudioEnabledChange(audio);
    expect(sdk.isAudioEnabled()).toBe(true);
    browserDocument.visibilityState = "hidden";
    browserDocument.dispatchEvent(new Event("visibilitychange"));
    expect(sdk.isAudioEnabled()).toBe(false);
    browserDocument.visibilityState = "visible";
    browserDocument.dispatchEvent(new Event("visibilitychange"));
    browserWindow.dispatchEvent(new Event("blur"));
    browserWindow.dispatchEvent(new Event("focus"));
    browserWindow.dispatchEvent(new Event("pagehide"));
    browserWindow.dispatchEvent(new Event("pageshow"));
    expect(audio.mock.calls).toEqual([[false], [true], [false], [true], [false], [true]]);
    removeAudio();
  });

  it("removes all lifecycle listeners when the game unsubscribes", () => {
    const sdk = createItchSdkPort();
    const pause = jest.fn();
    const resume = jest.fn();
    const audio = jest.fn();
    const removePause = sdk.onPause(pause);
    const removeResume = sdk.onResume(resume);
    const removeAudio = sdk.onAudioEnabledChange(audio);
    removePause();
    removeResume();
    removeAudio();

    browserDocument.visibilityState = "hidden";
    browserDocument.dispatchEvent(new Event("visibilitychange"));
    for (const name of ["blur", "focus", "pagehide", "pageshow"]) browserWindow.dispatchEvent(new Event(name));
    browserDocument.visibilityState = "visible";
    browserDocument.dispatchEvent(new Event("visibilitychange"));
    expect(pause).not.toHaveBeenCalled();
    expect(resume).not.toHaveBeenCalled();
    expect(audio).not.toHaveBeenCalled();
  });
});
