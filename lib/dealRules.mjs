// Shared rules for the weekly deals: validation, expiry, duplicate detection and scoring.
// Plain JS so the website and the job scripts (scripts/*.mjs) run exactly the same logic.

export const GROUPS = {
  food:           { section: "/food-deals",        label: "Food",         category: "food" },
  restaurant:     { section: "/food-deals",        label: "Restaurants",  category: "food" },
  supermarket:    { section: "/supermarket-deals", label: "Supermarket",  category: "supermarket" },
  electronics:    { section: "/electronics-deals", label: "Electronics",  category: "electronics" },
  "ride-hailing": { section: "/ride-deals",        label: "Ride-hailing", category: "ride" },
  "car-sharing":  { section: "/ride-deals",        label: "Car sharing",  category: "ride" },
  event:          { section: "/weekend",           label: "SG events",    category: "weekend" },
};

const DAY = 86_400_000;
/** Deals with no published end date leave the site this many days after posting. */
export const ONGOING_DAYS = 21;

/** YYYY-MM-DD in Singapore time. */
export function sgDate(ms = Date.now()) {
  return new Date(ms + 8 * 3_600_000).toISOString().slice(0, 10);
}
export function addDays(iso, n) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}

/** Last day (inclusive, SGT) the deal may appear on the site. */
export function lastDay(d) {
  return d.validUntil ?? addDays(sgDate(Date.parse(d.postedAt ?? new Date().toISOString())), ONGOING_DAYS);
}
export function isActive(d, today = sgDate()) {
  return lastDay(d) >= today;
}

// ── Duplicate detection ──────────────────────────────────────────────────────

export function normalizeUrl(raw) {
  try {
    const u = new URL(raw);
    for (const k of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|igsh|ref$|source$|aff|mc_)/i.test(k)) u.searchParams.delete(k);
    }
    u.searchParams.sort();
    const q = u.searchParams.toString();
    return u.hostname.toLowerCase().replace(/^(www|m)\./, "") + u.pathname.replace(/\/+$/, "").toLowerCase() + (q ? `?${q}` : "");
  } catch {
    return "";
  }
}
const isDeepUrl = n => /\/.+/.test(n);

const STOP = new Set(("a an and the of for to from with at in on off up by or your you all any only new now get more is are be this that it its as " +
  "singapore sg deal deals promo promotion promotions offer offers sale save savings discount discounts special specials weekly till until valid " +
  "jan feb mar apr may jun jul aug sep sept oct nov dec january february march april june july august september october november december " +
  "mon tue wed thu fri sat sun 2026 2027 2028 2029 2030").split(" "));

export function tokens(text) {
  return new Set(
    String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/\b(?:1|one)\s*[- ]?\s*(?:for|4)\s*[- ]?\s*(?:1|one)\b|\bbuy\s*(?:1|one)\s*(?:get\s*)?(?:1|one)(?:\s*free)?\b|\bb1f1\b/g, " 1for1 ")
      .replace(/['’]/g, "")
      .replace(/(\d)[.,](\d)/g, "$1_$2")
      .replace(/[^a-z0-9_]+/g, " ")
      .split(" ")
      .map(t => (t.length > 3 ? t.replace(/s$/, "") : t))
      .filter(t => t && !STOP.has(t)),
  );
}

/** Share of the smaller set's words that also appear in the other. */
function containment(a, b) {
  if (!a.size || !b.size) return 0;
  const [s, l] = a.size <= b.size ? [a, b] : [b, a];
  let n = 0;
  for (const t of s) if (l.has(t)) n++;
  return n / s.size;
}
function jaccard(a, b) {
  let n = 0;
  for (const t of a) if (b.has(t)) n++;
  const u = a.size + b.size - n;
  return u ? n / u : 0;
}

const merchantKey = m => [...tokens(m)].join(" ");
function sameMerchant(a, b) {
  return containment(tokens(a), tokens(b)) === 1 || merchantKey(a) === merchantKey(b);
}

/** True when a retailer re-runs an offer: the new period starts after the old one ended. */
function isNewRun(next, prev) {
  return !!(prev.validUntil && next.validFrom && next.validFrom > prev.validUntil);
}

/**
 * Is `next` the same offer as the already posted weekly deal `prev`?
 * Returns the reason, or null when it is a different deal.
 */
export function duplicateReason(next, prev) {
  if (isNewRun(next, prev)) return null;
  const merch = sameMerchant(next.merchant, prev.merchant);
  if (merch && next.code && prev.code) {
    // Two different codes are two different offers, even when worded alike.
    return next.code.toUpperCase() === prev.code.toUpperCase() ? `same promo code ${next.code}` : null;
  }
  const a = tokens(next.title), b = tokens(prev.title);
  for (const t of [...tokens(next.merchant), ...tokens(prev.merchant)]) { a.delete(t); b.delete(t); }
  const url = normalizeUrl(next.url);
  if (merch && isDeepUrl(url) && url === normalizeUrl(prev.url) && containment(a, b) >= 0.5) return "same link and wording";
  if (merch && a.size && b.size && (containment(a, b) >= 0.8 || jaccard(a, b) >= 0.6)) return "same merchant and wording";
  return null;
}

/** Does a nightly Telegram post already cover this weekly deal (or the other way round)? */
export function postCoversDeal(post, deal) {
  const body = tokens(post.text);
  const merch = tokens(deal.merchant);
  const hasMerchant = merch.size > 0 && [...merch].every(t => body.has(t));
  if (deal.code && hasMerchant && new RegExp(`\\b${deal.code.replace(/[^\w]/g, ".")}\\b`, "i").test(post.text)) return true;
  const title = tokens(deal.title);
  for (const t of merch) title.delete(t);
  let n = 0;
  for (const t of title) if (body.has(t)) n++;
  const share = title.size ? n / title.size : 0;
  const url = normalizeUrl(deal.url);
  if (isDeepUrl(url) && url === normalizeUrl(post.moreInfoUrl) && share >= 0.4) return true;
  return hasMerchant && title.size >= 2 && share >= 0.75;
}

/** Drops reposts of the same text inside one Telegram list; the first (newest) copy stays. */
export function dropReposts(posts) {
  const kept = [];
  for (const p of posts) {
    const t = tokens(p.text);
    if (t.size >= 4 && kept.some(k => jaccard(k.t, t) >= 0.9)) continue;
    kept.push({ p, t });
  }
  return kept.map(k => k.p);
}

// ── Validation ───────────────────────────────────────────────────────────────

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const realDate = s => ISO.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && addDays(s, 0) === s;

export function validateDeal(d, today = sgDate()) {
  const e = [];
  if (!GROUPS[d.group]) e.push(`group must be one of ${Object.keys(GROUPS).join(", ")}`);
  if (!d.merchant?.trim()) e.push("merchant is missing");
  if (!d.title?.trim() || d.title.length > 90) e.push("title is missing or over 90 characters");
  if (!d.summary?.trim() || d.summary.length > 260) e.push("summary is missing or over 260 characters");
  for (const k of ["url", "sourceUrl"]) {
    try { if (new URL(d[k]).protocol !== "https:") throw 0; } catch { e.push(`${k} must be an https link`); }
  }
  if (!realDate(d.checkedOn ?? "") || d.checkedOn > today || d.checkedOn < addDays(today, -7)) e.push("checkedOn must be a date in the last 7 days");
  if (d.validFrom != null && !realDate(d.validFrom)) e.push("validFrom must be YYYY-MM-DD");
  if (d.validUntil == null) { if (d.ongoing !== true) e.push("validUntil is missing (set ongoing: true only if the source gives no end date)"); }
  else if (!realDate(d.validUntil)) e.push("validUntil must be YYYY-MM-DD");
  else if (d.validUntil < today) e.push(`already ended on ${d.validUntil}`);
  if (d.validFrom && d.validUntil && d.validFrom > d.validUntil) e.push("validFrom is after validUntil");
  if (d.validFrom && realDate(d.validFrom) && d.validFrom > addDays(today, d.group === "event" ? 45 : 7)) e.push("starts too far ahead");
  for (const k of ["price", "usualPrice", "discountPct", "saveAmount"]) {
    if (d[k] != null && !(typeof d[k] === "number" && Number.isFinite(d[k]) && d[k] >= 0)) e.push(`${k} must be a number`);
  }
  if (d.discountPct > 100) e.push("discountPct is over 100");
  if (d.price != null && d.usualPrice != null) {
    if (d.price >= d.usualPrice) e.push("price is not lower than usualPrice");
    else {
      const pct = Math.round((1 - d.price / d.usualPrice) * 100);
      if (d.discountPct != null && Math.abs(pct - d.discountPct) > 2) e.push(`discountPct ${d.discountPct} does not match the prices (${pct}%)`);
    }
  }
  const hasValue = d.discountPct != null || d.saveAmount != null || (d.price != null && d.usualPrice != null) || d.free === true;
  if (!hasValue) e.push("no measurable saving (discountPct, saveAmount, price + usualPrice, or free)");
  if (d.tags && !(Array.isArray(d.tags) && d.tags.every(t => /^#[a-z0-9]+$/.test(t)))) e.push("tags must look like #lowercase");
  return e;
}

// ── Scoring ──────────────────────────────────────────────────────────────────

export function percentOff(d) {
  if (d.price != null && d.usualPrice) return Math.round((1 - d.price / d.usualPrice) * 100);
  return d.discountPct ?? (d.free ? 100 : 0);
}
export function dollarsOff(d) {
  if (d.price != null && d.usualPrice != null) return d.usualPrice - d.price;
  return d.saveAmount ?? 0;
}

/** 0–100. Rewards real, provable savings that most people can actually use. */
export function scoreDeal(d, today = sgDate()) {
  let s = percentOff(d) * (d.upTo ? 0.25 : 0.5);             // "up to" headlines count half
  s += Math.min(25, Math.log10(1 + dollarsOff(d)) * 10);      // dollars saved, flattening out
  if (!d.requires) s += 15;                                   // no card, membership or new-user rule
  if (d.price != null && d.usualPrice != null) s += 5;        // both prices published
  if (d.validUntil && d.validUntil >= addDays(today, 6)) s += 5; // lasts the week
  if (d.free) s -= 15;                                        // free events are nice, but not a discount
  return Math.max(0, Math.min(100, Math.round(s)));
}
