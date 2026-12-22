import { check, normalize } from "./check.js";
import { decodeShare, encodeShare } from "./share.js";

const API = "https://api-loteria.pabloclementeperez.com/output/";
const STORAGE_KEY = "loteria-navidad.numbers";
const REFRESH_MS = 60_000;

const $ = (id) => document.getElementById(id);
const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

let data = null;
let searched = null;
let saved = load();
let shared = decodeShare(location.hash);

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
    return list.filter((e) => normalize(e.number) === e.number && e.stake > 0);
  } catch {
    return [];
  }
}

function store() {
  $("share-box").hidden = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    $("error").textContent = "This browser does not allow saving; numbers are lost on reload.";
  }
}

async function getJson(name) {
  const response = await fetch(API + name, { cache: "no-cache" });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  return response.json();
}

async function refresh() {
  try {
    const [results, status, summary] = await Promise.all([
      getJson("LoteriaNavidad.json"),
      getJson("LoteriaNavidadCurrentStatus.json"),
      getJson("LoteriaNavidadResumen.json"),
    ]);
    data = { results, status, summary };
    $("error").textContent = "";
  } catch (error) {
    $("error").textContent = `Could not load results (${error.message}). Retrying.`;
  }
  render();
}

function describe(number, stake) {
  if (!data) return { state: "pending", text: "Waiting for results" };
  const { state, euros: amount } = check(number, stake, data.results, data.status);
  const text = {
    won: `Won ${euros.format(amount)}`,
    "none-yet": "No prize yet",
    none: "No prize",
    pending: "Not drawn yet",
  }[state];
  return { state, text };
}

function row(number, stake, button) {
  const { state, text } = describe(number, stake);
  const item = document.createElement("li");
  item.className = state;
  const label = document.createElement("strong");
  label.textContent = number;
  const played = document.createElement("small");
  played.textContent = euros.format(stake);
  const result = document.createElement("span");
  result.textContent = text;
  item.append(label, played, result);
  if (button) item.append(button);
  return item;
}

function render() {
  if (data) {
    const { status, summary, results } = data;
    const updated = summary.year === status.year && summary.timestamp
      ? ` Updated ${new Date(summary.timestamp * 1000).toLocaleTimeString()}.`
      : "";
    const labels = [
      "The draw has not started.",
      "The draw is in progress.",
      "The draw has finished; awaiting verification.",
      "The draw has finished; official list available.",
      "Results verified against the official list.",
    ];
    $("status").textContent = `${status.year}: ${labels[status.status] ?? status.message}${updated}`;
    $("count").textContent = Number(results.year) === status.year
      ? `${Object.keys(results).filter((key) => /^\d+$/.test(results[key]) && !["status", "year"].includes(key)).length} winning numbers so far`
      : "";
  }

  $("search-result").replaceChildren(...(searched ? [row(searched.number, searched.stake)] : []));

  $("saved").replaceChildren(
    ...saved.map((entry, index) => {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${entry.number}`);
      remove.addEventListener("click", () => {
        saved.splice(index, 1);
        store();
        render();
      });
      return row(entry.number, entry.stake, remove);
    }),
  );
  $("empty").hidden = saved.length > 0;
  $("share").hidden = saved.length === 0;
  $("total").textContent = total(saved);

  $("shared-section").hidden = shared.length === 0;
  $("shared").replaceChildren(...shared.map((entry) => row(entry.number, entry.stake)));
  $("shared-total").textContent = total(shared);
}

function total(entries) {
  const sum = data
    ? entries.reduce((s, e) => s + check(e.number, e.stake, data.results, data.status).euros, 0)
    : 0;
  return sum > 0 ? `Total: ${euros.format(sum)}` : "";
}

function closeShared() {
  history.replaceState(null, "", location.pathname + location.search);
  shared = [];
  render();
}

$("share").addEventListener("click", async () => {
  const link = new URL(encodeShare(saved), location.href).href;
  // Also shown on screen, for browsers that refuse clipboard access.
  $("share-link").value = link;
  $("share-box").hidden = false;
  try {
    await navigator.clipboard.writeText(link);
    $("share-note").textContent = "Link copied.";
  } catch {
    $("share-link").select();
    $("share-note").textContent = "Copy the link above.";
  }
});

$("import").addEventListener("click", () => {
  // Numbers you already saved keep your own amount.
  const own = new Set(saved.map((e) => e.number));
  saved = [...saved, ...shared.filter((e) => !own.has(e.number))];
  store();
  closeShared();
});

$("close-shared").addEventListener("click", closeShared);

window.addEventListener("hashchange", () => {
  shared = decodeShare(location.hash);
  render();
});

$("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const number = normalize($("number").value);
  const stake = Number($("stake").value);
  if (!number || !(stake > 0)) return;
  searched = { number, stake };
  if (event.submitter?.value === "save") {
    // Saving a number again replaces its stake.
    saved = [...saved.filter((e) => e.number !== number), searched];
    store();
    searched = null;
    $("number").value = "";
  }
  render();
});

// Keep several open tabs in step.
window.addEventListener("storage", () => {
  saved = load();
  render();
});

render();
refresh();
setInterval(refresh, REFRESH_MS);
