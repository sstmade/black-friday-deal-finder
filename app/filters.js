// Saturday Verdict — filtering and sorting, pure functions only.
// Every function here takes plain data and returns plain data, so the
// list page, the screenshots and any test can share exactly one logic.

export function pctOff(deal) {
  if (!deal.was || deal.was <= deal.price) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function saved(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

export function money(n) {
  return "$" + n.toFixed(2).replace(/\.00$/, "");
}

// `state` is { q, category, store, minOff, newLows }.
// q matches title, store and category, case-insensitive.
export function filterDeals(all, state) {
  const q = (state.q || "").trim().toLowerCase();
  return all.filter((d) => {
    if (state.category && d.category !== state.category) return false;
    if (state.store && d.store !== state.store) return false;
    if (state.minOff && pctOff(d) < state.minOff) return false;
    if (state.newLows && d.verdict !== "new-low") return false;
    if (q) {
      const hay = (d.title + " " + d.store + " " + d.category).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// sort keys: "pct" (biggest % off), "saved" (most dollars saved),
// "price-asc" (cheapest first), "price-desc" (priciest first).
export function sortDeals(list, key) {
  const arr = [...list];
  if (key === "saved") arr.sort((a, b) => saved(b) - saved(a));
  else if (key === "price-asc") arr.sort((a, b) => a.price - b.price);
  else if (key === "price-desc") arr.sort((a, b) => b.price - a.price);
  else arr.sort((a, b) => pctOff(b) - pctOff(a) || saved(b) - saved(a));
  return arr;
}

export function verdictLabel(v) {
  return (
    { "new-low": "New low", strong: "Strong deal", routine: "Routine sale", modest: "Modest cut" }[v] ||
    v
  );
}

// Short human check time, e.g. "Sat Nov 28, 11:36 AM ET".
export function checkLabel(iso) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short",
  });
}
