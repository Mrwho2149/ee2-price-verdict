// Puts the price-verdict changes into an Exiled Exchange 2 source tree.
// Usage: node apply-custom.mjs <path to Exiled-Exchange-2 checkout>
//
// Instead of a fixed patch it looks for small, stable anchors in the code, so
// it keeps working when Exiled Exchange 2 changes the files around them.
// If a required anchor is missing it stops with an error (the GitHub build
// then fails and sends an email); optional parts only print a warning.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2];
if (!root) {
  console.error("usage: node apply-custom.mjs <Exiled-Exchange-2 folder>");
  process.exit(1);
}
const pc = path.join(root, "renderer/src/web/price-check");
const warnings = [];

function edit(file, required, fn) {
  const full = path.join(pc, file);
  // Windows checkouts use CRLF; the anchors are written for LF.
  const before = fs.readFileSync(full, "utf8").replace(/\r\n/g, "\n");
  let after;
  try {
    after = fn(before);
  } catch (e) {
    if (required) throw new Error(`${file}: ${e.message}`);
    warnings.push(`${file}: ${e.message} (skipped)`);
    return;
  }
  fs.writeFileSync(full, after);
  console.log("edited", file);
}

function insertOnce(text, re, insert, where, what) {
  const m = text.match(re);
  if (!m) throw new Error(`anchor not found: ${what}`);
  const at = where === "before" ? m.index : m.index + m[0].length;
  return text.slice(0, at) + insert + text.slice(at);
}

function addImportAndComponent(text, name, from) {
  if (text.includes(`import ${name} from`)) return text;
  text = insertOnce(text, /<script lang="ts">\n/, `import ${name} from "${from}";\n`, "after", "<script> tag");
  text = insertOnce(text, /components:\s*\{\n/, `    ${name},\n`, "after", "components: {");
  return text;
}

// 1. New files
for (const f of ["price-verdict.ts", "PriceVerdict.vue", "VerdictSettings.vue"]) {
  fs.copyFileSync(path.join(here, "custom", f), path.join(pc, "trade", f));
  console.log("copied", f);
}

// 2. The coloured rows above the listings (required)
edit("trade/TradeListing.vue", true, (s) => {
  if (s.includes("<price-verdict")) return s;
  s = insertOnce(
    s,
    /\n[ \t]*<div class="layout-column overflow-y-auto/,
    `\n\n    <price-verdict v-if="list" :results="groupedResults" />`,
    "before",
    "listings table container",
  );
  if (!/groupedResults/.test(s.split("<script")[1] ?? ""))
    throw new Error("groupedResults no longer exists");
  return addImportAndComponent(s, "PriceVerdict", "./PriceVerdict.vue");
});

// 3. Search right away for every item, rares included (required)
edit("CheckedItem.vue", true, (s) => {
  if (s.includes("Boolean(true ||")) return s;
  const re = /doSearch\.value = Boolean\(\s*\n/;
  if (!re.test(s)) throw new Error("anchor not found: doSearch.value = Boolean(");
  return s.replace(re, (m) => m.replace("Boolean(", "Boolean(true || "));
});

// 4. "Price colors" section in Settings -> Price check (optional)
edit("settings-price-check.vue", false, (s) => {
  if (s.includes("<verdict-settings")) return s;
  s = insertOnce(
    s,
    /\n[ \t]*<div class="mb-4">\s*\n[ \t]*<div class="mb-1 flex-1">\{\{ t\(":core_currency"\) \}\}<\/div>/,
    `\n    <verdict-settings :config="config" />`,
    "before",
    "core currency section",
  );
  return addImportAndComponent(s, "VerdictSettings", "./trade/VerdictSettings.vue");
});

for (const w of warnings) console.warn("WARNING:", w);
console.log("done");
