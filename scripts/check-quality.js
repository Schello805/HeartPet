#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const limits = new Map([
  ["src/app.js", 2050],
  ["src/reminders.js", 700],
  ["public/js/app.js", 850],
  ["public/js/device-features.js", 400],
  ["views/pages/animal-show.ejs", 180],
  ["views/pages/dashboard/_environment.ejs", 250],
  ["public/css/theme-drawer.css", 250],
]);

for (const name of ["animal-catalog", "event-forms", "dashboard-customizer", "dashboard-live"]) {
  limits.set(`public/js/${name}.js`, 400);
}

for (const directory of ["src/routes", "src/repositories", "src/services", "src/middleware", "src/runtime"]) {
  for (const name of fs.readdirSync(path.join(root, directory))) {
    if (name.endsWith(".js")) limits.set(`${directory}/${name}`, 500);
  }
}

for (const name of fs.readdirSync(path.join(root, "views/pages/animal-show"))) {
  if (name.endsWith(".ejs")) limits.set(`views/pages/animal-show/${name}`, 400);
}

const failures = [];
for (const [relativePath, maximum] of limits) {
  const content = fs.readFileSync(path.join(root, relativePath), "utf8");
  const lines = content.split(/\r?\n/).length;
  if (lines > maximum) failures.push(`${relativePath}: ${lines} Zeilen, erlaubt sind höchstens ${maximum}`);
}

const systemlogRouter = fs.readFileSync(path.join(root, "src/routes/systemlog.js"), "utf8");
if (/\bdb\.prepare\s*\(/.test(systemlogRouter)) failures.push("src/routes/systemlog.js enthält direkten SQL-Zugriff");

if (failures.length) {
  console.error(`Qualitätsgrenzen verletzt:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}

console.log(`Qualitätsgrenzen erfüllt (${limits.size} Dateien geprüft).`);
