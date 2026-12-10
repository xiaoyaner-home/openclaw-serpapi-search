// Offline package checks for CI: metadata points at real files, the plugin manifest is well formed,
// and `npm pack` ships exactly the intended files (no stray secrets or build leftovers).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const manifest = JSON.parse(readFileSync("openclaw.plugin.json", "utf8"));

if (!manifest.id || !manifest.entry) fail("openclaw.plugin.json needs id and entry");
if (manifest.configSchema?.type !== "object") fail("openclaw.plugin.json configSchema must be an object schema");
for (const file of [pkg.main, manifest.entry, ...(pkg.openclaw?.extensions ?? []), ...(pkg.files ?? [])]) {
  if (!existsSync(file)) fail(`file referenced by metadata is missing: ${file}`);
}

const packed = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json"], { encoding: "utf8" }));
const files = packed[0].files.map((entry) => entry.path).sort();
const expected = ["LICENSE", "README.md", "index.ts", "openclaw.plugin.json", "package.json"];
if (JSON.stringify(files) !== JSON.stringify(expected)) {
  fail(`unexpected npm package contents: ${files.join(", ")}`);
}
console.log(`${pkg.name}@${pkg.version} -> plugin ${manifest.id}; package files: ${files.join(", ")}`);
