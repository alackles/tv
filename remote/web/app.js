// Phone remote. Talks to the server on church over one WebSocket.
"use strict";

const $ = (sel) => document.querySelector(sel);

const REPEAT_DELAY = 400; // ms held before a button starts repeating
const REPEAT_EVERY = 110; // ms between repeats

let socket = null;
let state = { status: "starting", on: null, app: null };
let layout = { apps: [], repeat: [] };
let retryMs = 500;

// ---------- connection ----------

function connect() {
  if (socket && socket.readyState <= WebSocket.OPEN) return;
  const proto = location.protocol === "https:" ? "wss" : "ws";
  socket = new WebSocket(`${proto}://${location.host}/ws`);
  socket.onopen = () => { retryMs = 500; };
  socket.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.t === "state") { state = msg; render(); }
    else if (msg.t === "error") toast(friendly(msg.msg));
  };
  socket.onclose = () => {
    socket = null;
    render();
    setTimeout(connect, retryMs);
    retryMs = Math.min(retryMs * 2, 8000);
  };
}

function send(msg) {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    toast("Not connected to the remote server");
    connect();
    return false;
  }
  socket.send(JSON.stringify(msg));
  return true;
}

// Phones suspend pages in the background; reconnect as soon as we're visible again.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { retryMs = 500; connect(); }
});
setInterval(() => { if (socket?.readyState === WebSocket.OPEN) send({ t: "ping" }); }, 25000);

// ---------- status ----------

const STATUS_TEXT = {
  starting: "Starting…",
  searching: "Looking for the TV…",
  not_found: "Can't find the TV",
  unpaired: "Not paired",
  pairing: "Pairing…",
  connected: "Connected",
  reconnecting: "Reconnecting…",
};

function render() {
  const live = socket?.readyState === WebSocket.OPEN;
  const status = live ? state.status : "server";
  $("#status-text").textContent = live ? (STATUS_TEXT[status] ?? status) : "Can't reach church";
  if (live && status === "connected" && state.on === false) $("#status-text").textContent = "TV is off";
  $("#dot").className = "dot " + (status === "connected" ? "connected"
    : ["starting", "searching", "reconnecting", "pairing"].includes(status) ? "busy" : "");
  document.body.classList.toggle("offline", status !== "connected");
  document.querySelector(".power").classList.toggle("on", state.on === true && status === "connected");

  for (const btn of document.querySelectorAll("#apps .btn")) {
    btn.classList.toggle("active", btn.dataset.launch === state.app);
  }

  const needsPairing = live && (status === "unpaired" || status === "pairing");
  $("#pair").hidden = !needsPairing;
  if (needsPairing && status === "unpaired" && !pairBusy) resetPairCard();
}

function friendly(msg) {
  return msg.startsWith("TV not connected") ? "TV isn't connected right now" : msg;
}

let toastTimer;
function toast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2500);
}

// ---------- haptics ----------

const hapticSwitch = $("#haptic");
function buzz() {
  if (navigator.vibrate) navigator.vibrate(12);
  else hapticSwitch.click(); // iOS 18+: toggling a switch gives a light tap
}

// ---------- buttons ----------

// Press on finger-down (not on release) so it feels immediate; repeat while held if the layout says so.
function bindPress(btn, fire, canRepeat) {
  let delay = null, every = null;
  const stop = () => {
    clearTimeout(delay); clearInterval(every); delay = every = null;
    btn.classList.remove("pressed");
  };
  btn.addEventListener("pointerdown", (ev) => {
    ev.preventDefault();
    stop();
    btn.classList.add("pressed");
    buzz();
    fire();
    if (canRepeat()) {
      delay = setTimeout(() => { every = setInterval(fire, REPEAT_EVERY); }, REPEAT_DELAY);
    }
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) btn.addEventListener(ev, stop);
  btn.addEventListener("contextmenu", (ev) => ev.preventDefault());
}

for (const btn of document.querySelectorAll("[data-action]")) {
  const action = btn.dataset.action;
  bindPress(btn, () => send({ t: "press", action }), () => layout.repeat.includes(action));
}

async function loadLayout() {
  try {
    layout = await (await fetch("/api/layout", { cache: "no-store" })).json();
  } catch {
    setTimeout(loadLayout, 3000);
    return;
  }
  const box = $("#apps");
  box.replaceChildren();
  box.hidden = !layout.apps.length;
  for (const app of layout.apps) {
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = app.label;
    btn.dataset.launch = app.launch;
    if (app.color) btn.style.setProperty("--app-color", app.color);
    bindPress(btn, () => send({ t: "launch", app: app.id }), () => false);
    box.append(btn);
  }
  render();
}

// ---------- typing ----------

const sheet = $("#type-sheet");
const input = $("#type-input");

$("#open-type").addEventListener("click", () => {
  sheet.hidden = false;
  input.focus(); // inside the tap, so the phone keyboard opens
});
$("#close-type").addEventListener("click", () => {
  input.blur();
  sheet.hidden = true;
});
$("#type-form").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const text = input.value;
  if (!text) return;
  if (send({ t: "text", text })) { buzz(); input.value = ""; }
});

// ---------- pairing ----------

let pairBusy = false;

function resetPairCard() {
  $("#pair-msg").textContent =
    "This remote isn't paired with the TV yet. Turn the TV on, then tap below. A code will appear on the TV.";
  $("#pair-start").hidden = false;
  $("#pair-form").hidden = true;
}

async function post(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail ?? `Error ${res.status}`);
}

$("#pair-start").addEventListener("click", async () => {
  pairBusy = true;
  $("#pair-start").disabled = true;
  try {
    await post("/api/pair/start");
    $("#pair-msg").textContent = "Type the code shown on the TV.";
    $("#pair-start").hidden = true;
    $("#pair-form").hidden = false;
    $("#pair-code").value = "";
    $("#pair-code").focus();
  } catch (err) {
    $("#pair-msg").textContent = err.message;
  } finally {
    $("#pair-start").disabled = false;
    pairBusy = false;
  }
});

$("#pair-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  pairBusy = true;
  try {
    await post("/api/pair/finish", { code: $("#pair-code").value });
    $("#pair-msg").textContent = "Paired! Connecting…";
    $("#pair-code").blur();
  } catch (err) {
    $("#pair-msg").textContent = err.message;
    if (err.message.includes("cancelled")) resetPairCard();
  } finally {
    pairBusy = false;
  }
});

// ---------- go ----------

loadLayout();
connect();
render();
