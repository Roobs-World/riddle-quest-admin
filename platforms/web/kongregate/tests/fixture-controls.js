(() => {
  const channel = "riddle-quest-local-sdk-fixture-v1";
  const frame = document.getElementById("game");
  const accounts = {guest: {id: 0, username: "Guest", guest: true}, alpha: {id: 101, username: "Alpha", guest: false}, beta: {id: 202, username: "Beta", guest: false}};
  let identity = {...accounts.guest};
  let writes = "normal";
  let failNextLoad = false;
  let loginCount = 0;
  let errorCount = 0;
  const statistics = [];
  const showIdentity = () => {document.getElementById("identity").textContent = `Selected identity: ${identity.username} (${identity.id})`;};
  const command = data => frame.contentWindow?.postMessage({channel, ...data}, location.origin);
  function reload() {
    const query = new URLSearchParams({id: String(identity.id), username: identity.username, writes, failLoad: String(failNextLoad)});
    document.getElementById("frame-status").textContent = "Loading fixture iframe…";
    frame.src = `/game/index.html?${query}`;
  }
  for (const button of document.querySelectorAll("[data-account]")) button.addEventListener("click", () => {
    identity = {...accounts[button.dataset.account]}; showIdentity(); command({kind: "identity", identity});
  });
  document.getElementById("rename").addEventListener("click", () => {
    if (identity.guest) return;
    identity = {...identity, username: identity.username.endsWith(" Renamed") ? identity.username.slice(0, -8) : `${identity.username} Renamed`};
    showIdentity(); command({kind: "identity", identity});
  });
  document.getElementById("reload").addEventListener("click", reload);
  for (const [control, width, height] of [["narrow", 375, 700], ["wide", 1000, 760]]) {
    document.getElementById(control).addEventListener("click", () => {
      frame.style.width = `${width}px`; frame.style.height = `${height}px`;
      document.getElementById("frame-size").textContent = `Frame size: ${Math.round(frame.getBoundingClientRect().width)} × ${height}`;
    });
  }
  const setWrites = mode => {writes = mode; command({kind: "writes", mode});};
  document.getElementById("fail-next-save").addEventListener("click", () => setWrites("next"));
  document.getElementById("fail-all-saves").addEventListener("click", () => setWrites("all"));
  document.getElementById("restore-saves").addEventListener("click", () => setWrites("normal"));
  document.getElementById("fail-next-load").addEventListener("click", () => {failNextLoad = true; command({kind: "fail-load"});});
  document.getElementById("refresh").addEventListener("click", () => command({kind: "diagnostics"}));
  window.addEventListener("message", event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.channel !== channel) return;
    const message = event.data;
    if (message.kind === "stat") {
      statistics.push(message);
      const row = document.createElement("tr");
      for (const value of [message.identity.id, message.name, message.value]) {const cell = document.createElement("td");cell.textContent = String(value);row.append(cell);}
      document.getElementById("stat-rows").append(row);
      document.getElementById("stats-count").textContent = `Statistic calls: ${statistics.length}`;
    }
    if (message.kind === "login") {loginCount++;document.getElementById("login-count").textContent = `Login dialog requests: ${loginCount}`;}
    if (message.kind === "browser-error") {errorCount++;document.getElementById("error-count").textContent = `Observed browser errors: ${errorCount} (${message.name})`;}
    if (message.kind === "diagnostics") {
      writes = message.writes;
      failNextLoad = message.failNextLoad;
      document.getElementById("frame-status").textContent = `Fixture SDK connected; ${message.identity.username} (${message.identity.id}); login listeners: ${message.loginListeners}`;
      document.getElementById("diagnostics").textContent = JSON.stringify({saveWriteMode: writes, failNextLoad,
        saveAttempts: message.saveAttempts, failedWrites: message.failedWrites, successfulWrites: message.successfulWrites,
        failedLoads: message.failedLoads, iframeLoads: message.iframeLoads}, null, 2);
      document.getElementById("saves").textContent = JSON.stringify(message.saves, null, 2);
    }
  });
  reload();
})();
