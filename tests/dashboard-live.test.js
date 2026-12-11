const test = require("node:test");
const assert = require("node:assert/strict");
const Database = require("better-sqlite3");
const { runMigrations } = require("../src/migrations");
const { createDashboardLiveService } = require("../src/services/dashboard-live");
const { createDashboardService } = require("../src/services/dashboard");
const { dailyFact } = require("../src/services/daily-species-facts");

function fixture() {
  let time = Date.parse("2026-07-15T23:30:00Z");
  const settings = {
    instance_timezone: "Europe/Berlin", weather_latitude: "49", weather_longitude: "10",
    homematic_door_sensor_datapoint_id: "12", homematic_door_level_datapoint_id: "13",
  };
  const counts = { weather: 0, climate: 0, datapoints: 0 };
  let fail = false;
  let release;
  let blocker = Promise.resolve();
  const live = createDashboardLiveService({
    getSettings: () => settings, now: () => time, parseCameras: () => [],
    readWeather: async () => { counts.weather++; await blocker; return fail ? { error: "Wetter offline" } : { temperature: 20 }; },
    homematic: {
      getClimateDatapointIds: () => ({ temperatureId: "1", humidityId: "2" }),
      getDoorCommand: () => "command",
      readClimate: async () => { counts.climate++; await blocker; return fail ? { error: "CCU offline" } : { temperature: 19, humidity: 60 }; },
      readDatapoint: async () => { counts.datapoints++; await blocker; return fail ? null : 1; },
    },
  });
  return {
    live, settings, counts,
    advance: (ms) => { time += ms; },
    offline: () => { fail = true; },
    block: () => { blocker = new Promise((resolve) => { release = resolve; }); },
    release: () => release(),
  };
}

test("Fünf offene Geräte teilen sich eine Aktualisierung und dieselben Cachewerte", async () => {
  const f = fixture();
  f.block();
  const pending = Array.from({ length: 5 }, () => f.live.refresh());
  await Promise.resolve();
  assert.deepEqual(f.counts, { weather: 1, climate: 1, datapoints: 2 });
  assert.equal(f.live.snapshot().weather.loading, true);
  f.release();
  await Promise.all(pending);
  await f.live.refresh();
  assert.deepEqual(f.counts, { weather: 1, climate: 1, datapoints: 2 });
  assert.equal(f.live.snapshot().coop.temperature, 19);
});

test("Offline-Geräte behalten Messwerte und deren tatsächlichen Abrufzeitpunkt", async () => {
  const f = fixture();
  await f.live.refresh();
  const original = f.live.snapshot();
  f.offline();
  f.advance(11 * 60_000);
  await f.live.refresh();
  const state = f.live.snapshot();
  assert.equal(state.weather.temperature, 20);
  assert.equal(state.coop.temperature, 19);
  assert.equal(state.coop.retrievedAt, original.coop.retrievedAt);
  assert.equal(state.weather.retrievedAt, original.weather.retrievedAt);
  assert.match(state.coop.climateError, /offline/);
  assert.equal(state.coop.doorIsOpen, true);
  assert.match(state.coop.doorError, /nicht verfügbar/);
});

test("Eine neue CCU-Sitzungs-ID leert den Messwertcache nicht; geänderte Konfiguration schon", async () => {
  const f = fixture();
  await f.live.refresh();
  f.settings.homematic_ccu_session_id = "renewed";
  assert.equal(f.live.snapshot().coop.temperature, 19);
  f.settings.homematic_door_sensor_datapoint_id = "99";
  assert.equal(f.live.snapshot().coop.doorIsOpen, null);
  await f.live.refresh();
  assert.equal(f.counts.climate, 2);
});

test("Nach Türbedienung wird der zwischengespeicherte Türstatus neu gelesen", async () => {
  const f = fixture();
  await f.live.refresh();
  f.live.invalidateDoor();
  await f.live.refresh();
  assert.deepEqual(f.counts, { weather: 1, climate: 1, datapoints: 4 });
});

test("Dashboard rendert ohne externe Abfragen und nutzt den Kalendertag der Instanz", () => {
  const db = new Database(":memory:");
  try {
    runMigrations(db);
    const speciesId = db.prepare("INSERT INTO species (name) VALUES ('Huhn')").run().lastInsertRowid;
    const animalId = db.prepare("INSERT INTO animals (name, species_id, status) VALUES ('Henne', ?, 'Aktiv')").run(speciesId).lastInsertRowid;
    db.prepare("INSERT INTO reminders (animal_id, title, due_at) VALUES (?, 'Heute in Berlin', '2026-07-16T01:00')").run(animalId);
    const f = fixture();
    const dashboard = createDashboardService({
      db, getSettings: () => f.settings, live: f.live, now: () => Date.parse("2026-07-15T23:30:00Z"), search: () => [],
      animalWorkspace: { enrichAnimals: () => [] },
    });
    const view = dashboard.buildView("");
    assert.equal(typeof view.then, "undefined");
    assert.deepEqual(f.counts, { weather: 0, climate: 0, datapoints: 0 });
    assert.equal(view.urgentReminders[0].title, "Heute in Berlin");
    assert.equal(view.upcomingReminders.length, 0);
    assert.equal(view.speciesCounts[0].dailyFact, dailyFact("Huhn", "2026-07-16"));
    assert.equal(new Date(view.speciesCounts[0].nextFactAt).toISOString(), "2026-07-16T22:00:00.000Z");
  } finally { db.close(); }
});
