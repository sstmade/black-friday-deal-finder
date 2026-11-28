// Saturday Verdict — HTML for the list, deal and how-checked pages.
// Views return strings; main.js puts them in the page and wires the
// controls. Nothing here fetches anything: all content is local data.

import { deals, CATEGORIES, STORES, CHECKED } from "./data.js";
import { pctOff, saved, money, verdictLabel, checkLabel } from "./filters.js";

export function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dealLink(d) {
  return "#/deal/" + d.id;
}

function verdictBadge(v) {
  return `<span class="badge v-${v}">${verdictLabel(v)}</span>`;
}

function card(d) {
  const pct = pctOff(d);
  return `<article class="card">
    <h2><a href="${dealLink(d)}">${esc(d.title)}</a></h2>
    <p class="meta">${esc(d.store)} · ${esc(d.category)}</p>
    <p class="price"><strong>${money(d.price)}</strong> <s>${money(d.was)}</s>
      <span class="off">−${pct}%</span></p>
    <p class="save">You save ${money(saved(d))} ${verdictBadge(d.verdict)}</p>
    <p class="checked">Checked ${checkLabel(d.checked)}${d.ends ? ` · ends ${esc(d.ends)}` : ""}</p>
    <p><a class="store-link" href="${esc(d.url)}" rel="noopener" target="_blank">View at ${esc(d.store)} ↗</a></p>
  </article>`;
}

function options(list, current, allLabel) {
  const opts = [`<option value="">${allLabel}</option>`].concat(
    list.map((x) => `<option value="${esc(x)}"${x === current ? " selected" : ""}>${esc(x)}</option>`),
  );
  return opts.join("");
}

export function listPage(visible, state, total) {
  const newLows = deals.filter((d) => d.verdict === "new-low").length;
  const best = Math.max(...deals.map(pctOff));
  const anyFilter = state.q || state.category || state.store || state.minOff > 0 || state.newLows;
  const controls = `<section class="controls">
    <label>Search <input id="q" type="search" value="${esc(state.q || "")}" placeholder="AirPods, TV, Lego…"></label>
    <label>Category <select id="cat">${options(CATEGORIES, state.category, "All categories")}</select></label>
    <label>Store <select id="store">${options(STORES, state.store, "All stores")}</select></label>
    <label>Discount <select id="minoff">
      <option value="">Any discount</option>
      <option value="25"${state.minOff === 25 ? " selected" : ""}>25% off or more</option>
      <option value="40"${state.minOff === 40 ? " selected" : ""}>40% off or more</option>
      <option value="50"${state.minOff === 50 ? " selected" : ""}>50% off or more</option>
    </select></label>
    <label class="check"><input id="newlows" type="checkbox"${state.newLows ? " checked" : ""}> New lows only</label>
    <label>Sort <select id="sort">
      <option value="pct"${state.sort === "pct" ? " selected" : ""}>Biggest % off</option>
      <option value="saved"${state.sort === "saved" ? " selected" : ""}>Most dollars saved</option>
      <option value="price-asc"${state.sort === "price-asc" ? " selected" : ""}>Lowest price</option>
      <option value="price-desc"${state.sort === "price-desc" ? " selected" : ""}>Highest price</option>
    </select></label>
    ${anyFilter ? `<a class="clear" href="#/">Clear filters</a>` : ""}
  </section>`;
  const stats = `<p class="stats">Showing <strong>${visible.length} of ${total} deals</strong> · ${newLows} new lows · biggest cut ${best}% · all prices checked ${checkLabel(CHECKED)}</p>`;
  const grid =
    visible.length === 0
      ? `<p class="empty">No deals match those filters. <a href="#/">Clear the filters</a>.</p>`
      : `<div class="grid">${visible.map(card).join("")}</div>`;
  return `<section class="hero">
      <h1>44 Black Friday deals, checked today.</h1>
      <p>Every price below was read at its store or in a deals source that names the store, on Saturday, Nov 28, 2026 — and every deal carries an honest verdict: new low, strong deal, routine sale or modest cut.</p>
    </section>${controls}${stats}${grid}`;
}

export function dealPage(d) {
  const others = deals.filter((x) => x.id !== d.id && x.category === d.category).slice(0, 3);
  const rows = [{ store: d.store, price: d.price, here: true }]
    .concat((d.alsoAt || []).map((a) => ({ store: a.store, price: a.price, here: false })))
    .sort((a, b) => a.price - b.price);
  const compare =
    rows.length > 1
      ? `<h2>Same product, other stores</h2>
    <div class="table-wrap"><table class="compare"><thead><tr><th>Store</th><th>Price</th><th></th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${esc(r.store)}</td><td>${money(r.price)}</td><td>${r.here ? "This deal" : r.price === rows[0].price ? "Cheapest" : ""}</td></tr>`).join("")}
    </tbody></table></div>`
      : "";
  return `<p class="back"><a href="#/">← All deals</a></p>
  <article class="detail">
    <h1>${esc(d.title)}</h1>
    <p class="meta">${esc(d.store)} · ${esc(d.category)}</p>
    <div class="verdict-box">
      <h2>Verdict: ${verdictLabel(d.verdict)}</h2>
      <p>${esc(d.note)}</p>
    </div>
    <p class="price big"><strong>${money(d.price)}</strong> <s>${money(d.was)}</s>
      <span class="off">−${pctOff(d)}%</span> <span class="save">You save ${money(saved(d))}</span></p>
    <dl class="facts">
      <dt>Store</dt><dd>${esc(d.store)}</dd>
      <dt>Checked</dt><dd>${checkLabel(d.checked)}</dd>
      <dt>Source</dt><dd>${esc(d.source)}</dd>
      ${d.ends ? `<dt>Sale ends</dt><dd>${esc(d.ends)}</dd>` : ""}
    </dl>
    <p><a class="store-link big" href="${esc(d.url)}" rel="noopener" target="_blank">View at ${esc(d.store)} ↗</a></p>
    ${compare}
    ${
      others.length
        ? `<h2>More in ${esc(d.category)}</h2><div class="grid">${others.map(card).join("")}</div>`
        : ""
    }
  </article>`;
}

export function howPage() {
  return `<article class="how">
    <h1>How every price was checked</h1>
    <p>On Saturday, Nov 28, 2026, the agent behind this site read Black Friday roundups that name the store and the price for each deal — The Shortcut (prices checked Friday afternoon), CNN Underscored (updated Saturday morning), TradingView / Benzinga, FINCHANNEL, Domino, Popular Science, Tom's Guide and DealNews — and recorded the sale price, the usual price, the store and the source, deal by deal. All 44 prices carry the same check time: ${checkLabel(CHECKED)}.</p>
    <h2>The verdicts</h2>
    <ul>
      <li><strong>New low</strong> — the lowest price ever tracked for that product.</li>
      <li><strong>Strong deal</strong> — a genuinely good price, usually 30% or more off.</li>
      <li><strong>Routine sale</strong> — an ordinary seasonal cut, worth it if you need it now.</li>
      <li><strong>Modest cut</strong> — a small cut; compare before buying.</li>
    </ul>
    <h2>About the store links</h2>
    <p>Store product pages block automated reads, so each deal links to the store's own search for that exact product name — one tap from the product itself. Nothing on this site is fetched from the network: the deals, the pages and the styles are all files in this site.</p>
    <p><a href="#/">← Back to all deals</a></p>
  </article>`;
}
