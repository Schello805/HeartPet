const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("Dashboard bleibt bei langsamen Messwerten bedienbar und erhält seine Anpassungen", async ({ page }, testInfo) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "heartpet-live-e2e-"));
  process.env.HEARTPET_DATA_DIR = dataDir;
  process.env.NODE_ENV = "test";
  process.env.HEARTPET_SESSION_SECRET = "dashboard-live-test";
  process.env.HEARTPET_SESSION_STORE = "memory";
  process.env.HEARTPET_DISABLE_PWNED_PASSWORD_CHECK = "true";
  delete require.cache[require.resolve("../../src/db")];
  delete require.cache[require.resolve("../../src/app")];
  const { initDatabase, upsertSetting } = require("../../src/db");
  const db = initDatabase();
  require("../../src/initial-admin").createInitialAdmin(db, { email: "live@test.local", password: "dashboard-test-123!", name: "Admin" });
  db.prepare("UPDATE users SET must_change_password = 0").run();
  const speciesId = db.prepare("INSERT INTO species (name) VALUES ('Huhn')").run().lastInsertRowid;
  db.prepare("INSERT INTO animals (name, species_id, status) VALUES ('Henne', ?, 'Aktiv')").run(speciesId);
  upsertSetting(db, "weather_latitude", "49");
  upsertSetting(db, "weather_longitude", "10");
  upsertSetting(db, "instance_timezone", "Europe/Berlin");
  db.close();
  const app = require("../../src/app");
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  await page.route("**/api/dashboard/live", async (route) => {
    await pending;
    await route.fulfill({ contentType: "text/html", body: '<div data-dashboard-live-part="weather"><h2>Wetter aktualisiert</h2><strong>21 °C</strong></div>' });
  });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${origin}/login`);
    await page.getByLabel("E-Mail").fill("live@test.local");
    await page.getByLabel("Passwort", { exact: true }).fill("dashboard-test-123!");
    await page.getByRole("button", { name: "Anmelden" }).click();
    await expect(page.getByRole("heading", { name: "Tierbestand" })).toBeVisible();
    await expect(page.getByText("Wetterdaten werden geladen.")).toBeVisible();
    await page.getByRole("button", { name: "Dashboard anpassen" }).click();
    await page.getByRole("button", { name: "Wetter Ausblenden", exact: true }).click();
    release();
    await expect(page.locator('[data-dashboard-live-part="weather"]')).toContainText("21 °C");
    await expect(page.getByRole("button", { name: "Wetter Einblenden", exact: true })).toBeVisible();
    await expect(page.locator('[data-dashboard-section="weather"]')).toHaveClass(/dashboard-section-is-hidden/);
    await expect(page.locator("body")).toHaveAttribute("data-instance-timezone", "Europe/Berlin");
    await page.getByRole("link", { name: "Neu", exact: true }).click();
    const drawer = page.locator("#app-drawer");
    const close = drawer.getByRole("button", { name: "Fenster schließen" });
    await expect(drawer).toHaveClass(/show/);
    await expect(drawer).not.toHaveClass(/showing/);
    await expect(close).toBeVisible();
    const size = await close.boundingBox();
    expect(size.width).toBeGreaterThanOrEqual(44);
    expect(size.height).toBeGreaterThanOrEqual(44);
    await expect(drawer.locator("#animal-breed-choice")).toBeVisible();
    await page.evaluate(() => Promise.all(document.body.getAnimations().map((animation) => animation.finished)));
    await page.screenshot({ path: testInfo.outputPath("mobile-animal-form.png") });
    await close.click();
    await expect(drawer).not.toHaveClass(/show/);
  } finally {
    release();
    await page.unrouteAll({ behavior: "wait" });
    await new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); });
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
