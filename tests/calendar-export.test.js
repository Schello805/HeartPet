const test = require("node:test");
const assert = require("node:assert/strict");
const { buildCalendar } = require("../src/services/calendar-export");

test("Kalenderexport verwendet die Instanz-Zeitzone und liefert eindeutige UTC-Zeitpunkte", () => {
  const calendar = buildCalendar({
    settings: { instance_timezone: "Europe/Berlin" },
    appointments: [{ id: 1, animal_name: "Minka", title: "Praxis", appointment_at: "2026-07-15T09:00" }],
    reminders: [{ id: 2, title: "Impfung", due_at: "2026-12-15T09:00" }],
  });
  assert.match(calendar, /X-WR-TIMEZONE:Europe\/Berlin/);
  assert.match(calendar, /DTSTART:20260715T070000Z/);
  assert.match(calendar, /DTSTART:20261215T080000Z/);
});
