// Saturday Verdict — routing, search and filter wiring.
//
// Routes (hash, so the whole site is static files):
//   #/                              the deal list
//   #/deal/<id>                     one deal, with verdict and comparison
//   #/how                           how prices were checked
// Filter state lives in the list route's query string
// (#/?q=airpods&cat=Audio&store=Amazon&minOff=50&newLows=1&sort=saved),
// so a filtered view is a shareable link.

import { deals } from "./data.js";
import { filterDeals, sortDeals } from "./filters.js";
import { listPage, dealPage, howPage } from "./views.js";

const app = document.getElementById("app");

function readState() {
  const raw = location.hash.replace(/^#\/\??/, "");
  const p = new URLSearchParams(raw);
  return {
    q: p.get("q") || "",
    category: p.get("cat") || "",
    store: p.get("store") || "",
    minOff: p.get("minOff") ? Number(p.get("minOff")) : 0,
    newLows: p.get("newLows") === "1",
    sort: p.get("sort") || "pct",
  };
}

function writeState(state) {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.category) p.set("cat", state.category);
  if (state.store) p.set("store", state.store);
  if (state.minOff) p.set("minOff", String(state.minOff));
  if (state.newLows) p.set("newLows", "1");
  if (state.sort && state.sort !== "pct") p.set("sort", state.sort);
  const qs = p.toString();
  history.replaceState(null, "", "#/" + (qs ? "?" + qs : ""));
}

function render() {
  const hash = location.hash || "#/";
  if (hash.startsWith("#/deal/")) {
    const id = decodeURIComponent(hash.slice("#/deal/".length).split("?")[0]);
    const d = deals.find((x) => x.id === id);
    app.innerHTML = d
      ? dealPage(d)
      : `<p class="empty">No deal with that name. <a href="#/">Back to all deals</a>.</p>`;
  } else if (hash.startsWith("#/how")) {
    app.innerHTML = howPage();
  } else {
    const state = readState();
    const visible = sortDeals(filterDeals(deals, state), state.sort);
    app.innerHTML = listPage(visible, state, deals.length);
    wire(state);
  }
  document.title = "Saturday Verdict — Real Black Friday Deals, Checked";
  window.__shotReady = true;
}

function wire(state) {
  const grab = (id) => document.getElementById(id);
  const update = (patch) => {
    writeState({ ...state, ...patch });
    render();
  };
  grab("q").addEventListener("input", (e) => update({ q: e.target.value }));
  grab("cat").addEventListener("change", (e) => update({ category: e.target.value }));
  grab("store").addEventListener("change", (e) => update({ store: e.target.value }));
  grab("minoff").addEventListener("change", (e) => update({ minOff: Number(e.target.value) || 0 }));
  grab("newlows").addEventListener("change", (e) => update({ newLows: e.target.checked }));
  grab("sort").addEventListener("change", (e) => update({ sort: e.target.value }));
}

window.addEventListener("hashchange", render);
render();
