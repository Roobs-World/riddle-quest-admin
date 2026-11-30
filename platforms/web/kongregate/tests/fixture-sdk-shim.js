(() => {
  const channel = "riddle-quest-local-sdk-fixture-v1";
  const savePrefix = "riddle-quest:kongregate:save:v1:";
  const params = new URLSearchParams(location.search);
  const id = [0, 101, 202].includes(Number(params.get("id"))) ? Number(params.get("id")) : 0;
  let identity = {id, username: params.get("username") || (id === 0 ? "Guest" : id === 101 ? "Alpha" : "Beta"), guest: id === 0};
  let writes = ["normal", "next", "all"].includes(params.get("writes")) ? params.get("writes") : "normal";
  let failNextLoad = params.get("failLoad") === "true";
  let saveAttempts = 0, failedWrites = 0, successfulWrites = 0, failedLoads = 0;
  const loginListeners = new Set();
  const nativeGet = Storage.prototype.getItem;
  const nativeSet = Storage.prototype.setItem;
  const publish = data => window.parent.postMessage({channel, ...data}, location.origin);
  const loadCounterKey = "riddle-quest:fixture:iframe-loads";
  const iframeLoads = Number(nativeGet.call(sessionStorage, loadCounterKey) || 0) + 1;
  nativeSet.call(sessionStorage, loadCounterKey, String(iframeLoads));
  function saves() {
    const summaries = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key?.startsWith(savePrefix)) continue;
      const raw = nativeGet.call(localStorage, key);
      let save;
      try {save = JSON.parse(raw);} catch {summaries.push({account: key.slice(savePrefix.length), bytes: raw?.length ?? 0, validJson: false});continue;}
      summaries.push({account: key.slice(savePrefix.length), bytes: raw?.length ?? 0, revision: save?.revision,
        coins: save?.progression?.coins, totalWins: save?.progression?.totalWins,
        highestClassicLevel: save?.progression?.highestClassicLevel, bestDailyStreak: save?.progression?.bestDailyStreak,
        hasActiveGame: Boolean(save?.activeGame)});
    }
    return summaries.sort((a, b) => a.account.localeCompare(b.account));
  }
  function diagnostics() {
    publish({kind: "diagnostics", identity, writes, failNextLoad, saveAttempts, failedWrites, successfulWrites, failedLoads,
      loginListeners: loginListeners.size, iframeLoads, saves: saves()});
  }
  Storage.prototype.getItem = function(key) {
    if (this === localStorage && String(key).startsWith(savePrefix) && failNextLoad) {
      failNextLoad = false; failedLoads++; diagnostics(); throw new DOMException("Local fixture forced a save-load failure", "SecurityError");
    }
    return nativeGet.call(this, key);
  };
  Storage.prototype.setItem = function(key, value) {
    if (this !== localStorage || !String(key).startsWith(savePrefix)) return nativeSet.call(this, key, value);
    saveAttempts++;
    if (writes !== "normal") {
      if (writes === "next") writes = "normal";
      failedWrites++; diagnostics(); throw new DOMException("Local fixture forced a save-write failure", "QuotaExceededError");
    }
    nativeSet.call(this, key, value); successfulWrites++; diagnostics();
  };
  const api = {
    services: {
      getUserId: () => identity.id,
      getUsername: () => identity.username,
      isGuest: () => identity.guest,
      isKongregate: () => true,
      showRegistrationBox: () => publish({kind: "login", identity}),
      addEventListener(event, callback) {if (event === "login" && typeof callback === "function") {loginListeners.add(callback);diagnostics();}},
    },
    stats: {submit(name, value) {publish({kind: "stat", name, value, identity: {...identity}});diagnostics();}},
  };
  window.kongregateAPI = {loadAPI: callback => callback(), getAPI: () => api};
  window.addEventListener("message", event => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.channel !== channel) return;
    const message = event.data;
    if (message.kind === "identity") {
      const next = message.identity;
      if (![0, 101, 202].includes(next?.id) || typeof next.username !== "string" || !next.username || next.username.length > 80 || next.guest !== (next.id === 0)) return;
      identity = {...next};
      for (const callback of loginListeners) callback();
    } else if (message.kind === "writes" && ["normal", "next", "all"].includes(message.mode)) writes = message.mode;
    else if (message.kind === "fail-load") failNextLoad = true;
    diagnostics();
  });
  window.addEventListener("error", event => publish({kind: "browser-error", name: event.error?.name ?? "Error"}));
  window.addEventListener("unhandledrejection", event => publish({kind: "browser-error", name: event.reason?.name ?? "UnhandledRejection"}));
  diagnostics();
})();
