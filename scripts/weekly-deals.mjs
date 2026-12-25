#!/usr/bin/env node
// Job 1: post this week's researched deals to their sections.
//   node scripts/weekly-deals.mjs post candidates.json   validate, drop duplicates, publish the rest
//   node scripts/weekly-deals.mjs list                   what is live now (check before researching)
//   node scripts/weekly-deals.mjs check                  verify the data files (run before every push)
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { validateDeal, duplicateReason, isActive, sgDate, addDays, lastDay, scoreDeal, GROUPS } from "../lib/dealRules.mjs";

const FILE = new URL("../data/weekly-deals.json", import.meta.url);
const HOT  = new URL("../data/hot-deals.json", import.meta.url);
const read = f => JSON.parse(readFileSync(f, "utf8"));
const KEEP_DAYS = 90; // ended deals stay in the file (hidden) this long so they can't be re-posted

const [cmd, arg] = process.argv.slice(2);
const db = read(FILE);
const today = sgDate();

if (cmd === "post") {
  const input = read(arg);
  const candidates = Array.isArray(input) ? input : input.deals;
  const now = new Date().toISOString();
  const report = { posted: [], duplicate: [], rejected: [] };

  for (const c of candidates) {
    const name = `${c.merchant} | ${c.title}`;
    const errors = validateDeal(c, today);
    if (errors.length) { report.rejected.push(`${name}: ${errors.join("; ")}`); continue; }
    let hit = null;
    for (const prev of db.deals) {
      const why = duplicateReason(c, prev);
      if (why) { hit = `${name}: ${why} as "${prev.title}" (${prev.id})`; break; }
    }
    if (hit) { report.duplicate.push(hit); continue; }
    const id = "w" + createHash("sha1").update([c.merchant, c.title, c.code ?? "", c.validUntil ?? now].join("|").toLowerCase()).digest("hex").slice(0, 10);
    db.deals.push({ id, ...c, postedAt: now });
    report.posted.push(`[${GROUPS[c.group].section}] ${name}`);
  }

  db.deals = db.deals.filter(d => lastDay(d) >= addDays(today, -KEEP_DAYS));
  db.lastRunAt = now;
  db.lastRun = { posted: report.posted.length, duplicate: report.duplicate.length, rejected: report.rejected.length };
  writeFileSync(FILE, JSON.stringify(db, null, 2) + "\n");
  for (const [k, v] of Object.entries(report)) { console.log(`\n${k.toUpperCase()} (${v.length})`); v.forEach(x => console.log("  " + x)); }
} else if (cmd === "list") {
  for (const d of db.deals.filter(d => isActive(d, today))) {
    console.log([d.id, d.group, d.merchant, d.title, d.code ?? "-", `until ${d.validUntil ?? "ongoing"}`, `score ${scoreDeal(d, today)}`].join(" | "));
  }
} else if (cmd === "check") {
  const problems = [];
  const ids = new Set();
  db.deals.forEach((d, i) => {
    if (ids.has(d.id)) problems.push(`repeated id ${d.id}`);
    ids.add(d.id);
    // Old posts are allowed to be expired / checked long ago; everything else must still hold.
    const asOf = sgDate(Date.parse(d.postedAt));
    validateDeal(d, asOf).forEach(e => problems.push(`${d.id}: ${e}`));
    db.deals.slice(0, i).forEach(p => { const why = duplicateReason(d, p); if (why) problems.push(`${d.id} duplicates ${p.id}: ${why}`); });
  });
  const hot = read(HOT);
  const hotIds = [...hot.picks, ...hot.reserves].map(p => p.id);
  if (new Set(hotIds).size !== hotIds.length) problems.push("a hot deal is listed twice");
  hotIds.forEach(id => { if (!ids.has(id)) problems.push(`hot deal ${id} does not exist`); });
  if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
  console.log(`OK: ${db.deals.length} deals, ${db.deals.filter(d => isActive(d, today)).length} live, ${hot.picks.length} hot`);
} else {
  console.error("usage: weekly-deals.mjs post <file> | list | check"); process.exit(1);
}
