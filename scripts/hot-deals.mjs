#!/usr/bin/env node
// Job 2: choose the top 5 for the home page. Refuses to run until job 1 has finished for the week.
//   node scripts/hot-deals.mjs shortlist                ranked candidates to choose from
//   node scripts/hot-deals.mjs set picks.json           [{ "id": "...", "why": "..." }] x5, best first
//   node scripts/hot-deals.mjs auto                     top 5 by score, no editorial choice
import { readFileSync, writeFileSync } from "node:fs";
import { isActive, sgDate, addDays, scoreDeal, percentOff, GROUPS } from "../lib/dealRules.mjs";

const HOT = new URL("../data/hot-deals.json", import.meta.url);
const read = f => JSON.parse(readFileSync(f, "utf8"));
const db = read(new URL("../data/weekly-deals.json", import.meta.url));
const hot = read(HOT);
const today = sgDate();
const fail = m => { console.error(m); process.exit(1); };

const COUNT = 5, RESERVES = 5, MAX_PER_SECTION = 2;
if (!db.lastRunAt || Date.now() - Date.parse(db.lastRunAt) > 2 * 86_400_000) {
  fail("Job 1 (weekly-deals.mjs post) has not run in the last 2 days. Run it first.");
}

const previous = new Set(hot.picks.map(p => p.id));
const section = d => GROUPS[d.group].section;
const live = db.deals
  .filter(d => isActive(d, today) && !(d.validUntil && d.validUntil < addDays(today, 2)) && !(d.validFrom && d.validFrom > addDays(today, 7)))
  .map(d => ({ d, score: scoreDeal(d, today) }))
  .sort((a, b) => b.score - a.score || (a.d.id < b.d.id ? -1 : 1));
// Prefer deals that were not hot last week; fall back to them only when there aren't enough.
const ranked = [...live.filter(x => !previous.has(x.d.id)), ...live.filter(x => previous.has(x.d.id))];

function fill(chosen, n, cap) {
  const out = [];
  const used = new Set(chosen.map(d => d.id));
  const per = {};
  chosen.forEach(d => { per[section(d)] = (per[section(d)] ?? 0) + 1; });
  for (const { d } of ranked) {
    if (out.length === n) break;
    if (used.has(d.id) || (per[section(d)] ?? 0) >= cap) continue;
    per[section(d)] = (per[section(d)] ?? 0) + 1;
    out.push(d);
  }
  return out;
}
function save(picks) {
  const chosen = picks.map(p => db.deals.find(d => d.id === p.id));
  // Reserves step in when a pick ends mid-week, so the home page keeps showing five.
  const reserves = fill(chosen, RESERVES, MAX_PER_SECTION + 1).map(d => ({ id: d.id }));
  writeFileSync(HOT, JSON.stringify({ updatedAt: new Date().toISOString(), basedOnRun: db.lastRunAt, picks, reserves }, null, 2) + "\n");
  console.log("HOT DEALS");
  chosen.forEach((d, i) => console.log(`  ${i + 1}. ${d.merchant} | ${d.title} (score ${scoreDeal(d, today)})`));
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === "shortlist") {
  ranked.slice(0, 15).forEach(({ d, score }) => console.log(
    [score, d.id, d.group, d.merchant, d.title, `${percentOff(d)}%${d.upTo ? " (up to)" : ""}`, d.requires ? `needs: ${d.requires}` : "open to all", `until ${d.validUntil ?? "ongoing"}`, previous.has(d.id) ? "HOT LAST WEEK" : ""].join(" | ")));
} else if (cmd === "set") {
  const picks = read(arg).map(p => ({ id: p.id, why: String(p.why ?? "").trim() }));
  if (picks.length !== COUNT) fail(`Exactly ${COUNT} picks are needed, got ${picks.length}.`);
  if (new Set(picks.map(p => p.id)).size !== COUNT) fail("The same deal is picked twice.");
  const per = {};
  for (const p of picks) {
    const x = ranked.find(r => r.d.id === p.id);
    if (!x) fail(`${p.id} is not live, ends within 2 days, or does not exist.`);
    if (!p.why || p.why.length > 90) fail(`${p.id}: "why" is missing or over 90 characters.`);
    per[section(x.d)] = (per[section(x.d)] ?? 0) + 1;
    if (per[section(x.d)] > MAX_PER_SECTION) fail(`More than ${MAX_PER_SECTION} picks from ${section(x.d)}.`);
  }
  save(picks);
} else if (cmd === "auto") {
  const picks = fill([], COUNT, MAX_PER_SECTION);
  if (picks.length < COUNT) fail(`Only ${picks.length} suitable deals are live.`);
  save(picks.map(d => ({ id: d.id, why: "" })));
} else fail("usage: hot-deals.mjs shortlist | set <file> | auto");
