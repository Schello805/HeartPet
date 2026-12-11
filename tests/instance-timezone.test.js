const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getInstanceDateTime,
  getInstanceDayBounds,
  isValidTimeZone,
  listTimeZones,
  resolveInstanceTimeZone,
} = require("../src/instance-timezone");

test("Instanz-Zeitzonen werden validiert und aus den Einstellungen aufgelöst", () => {
  assert.equal(isValidTimeZone("Europe/Berlin"), true);
  assert.equal(isValidTimeZone("keine/zeitzone"), false);
  assert.equal(resolveInstanceTimeZone({ instance_timezone: "Europe/Berlin" }), "Europe/Berlin");
  assert.ok(isValidTimeZone(resolveInstanceTimeZone({ instance_timezone: "ungültig" })));
});

test("Lokale Formulardaten werden in der Instanz-Zeitzone interpretiert", () => {
  const settings = { instance_timezone: "Europe/Berlin" };
  assert.equal(getInstanceDateTime(settings, "2026-07-15T09:00").toISOString(), "2026-07-15T07:00:00.000Z");
  assert.equal(getInstanceDateTime(settings, "2026-12-15 09:00").toISOString(), "2026-12-15T08:00:00.000Z");
});

test("Dashboard-Tagesgrenzen und nächste Mitternacht beachten Sommerzeitwechsel", () => {
  const settings = { instance_timezone: "Europe/Berlin" };
  const spring = getInstanceDayBounds(settings, "2026-03-29T00:00:00+01:00");
  assert.equal(spring.endOfDay, "2026-03-29T23:59");
  assert.equal(spring.upcomingWindowEnd, "2026-04-05T23:59");
  assert.equal(new Date(spring.nextDayAt).toISOString(), "2026-03-29T22:00:00.000Z");
  assert.equal((spring.nextDayAt - Date.parse("2026-03-29T00:00:00+01:00")) / 3_600_000, 23);
  const autumn = getInstanceDayBounds(settings, "2026-10-25T00:00:00+02:00");
  assert.equal((autumn.nextDayAt - Date.parse("2026-10-25T00:00:00+02:00")) / 3_600_000, 25);
});

test("Instanz-Zeitzonen bestimmen die tatsächliche lokale Uhrzeit", () => {
  const instant = "2026-07-15T12:00:00Z";
  assert.equal(getInstanceDateTime({ instance_timezone: "UTC" }, instant).format("YYYY-MM-DD HH:mm"), "2026-07-15 12:00");
  assert.equal(getInstanceDateTime({ instance_timezone: "Europe/Berlin" }, instant).format("YYYY-MM-DD HH:mm"), "2026-07-15 14:00");
});

test("Zeitzonen-Auswahl enthält UTC und mitteleuropäische Zonen", () => {
  const values = listTimeZones();
  assert.equal(values[0], "UTC");
  assert.ok(values.includes("Europe/Berlin"));
  assert.equal(new Set(values).size, values.length);
});

test("Zeitzonen-Auswahl bleibt bei fehlenden oder leeren ICU-Daten nutzbar", () => {
  for (const provider of [null, () => [], () => { throw new Error("ICU fehlt"); }]) {
    const values = listTimeZones(provider);
    assert.equal(values[0], "UTC");
    assert.ok(values.includes("Europe/Berlin"));
    assert.ok(values.length > 1);
  }
});
