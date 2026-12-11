const { dailyFact } = require("./daily-species-facts");
const { getInstanceDateTime, getInstanceDayBounds } = require("../instance-timezone");

function createDashboardService({ db, animalWorkspace, getSettings, live, search, now = Date.now }) {
  function buildView(rawQuery) {
    const q = String(rawQuery || "").trim();
    const searchable = q.length >= 2;
    const settings = getSettings();
    const localNow = getInstanceDateTime(settings, new Date(now()));
    const { endOfDay, upcomingWindowEnd, nextDayAt } = getInstanceDayBounds(settings, localNow);
    const nowValue = localNow.format("YYYY-MM-DDTHH:mm");
    const stats = {
      animalCount: db.prepare("SELECT COUNT(DISTINCT id) AS count FROM animals WHERE status = 'Aktiv'").get().count,
      documentCount: db.prepare("SELECT COUNT(*) AS count FROM documents").get().count,
      openReminderCount: db.prepare(`SELECT COUNT(*) AS count FROM reminders INNER JOIN animals ON animals.id = reminders.animal_id WHERE reminders.completed_at IS NULL AND animals.status = 'Aktiv'`).get().count,
      dueReminderCount: db.prepare(`SELECT COUNT(*) AS count FROM reminders INNER JOIN animals ON animals.id = reminders.animal_id WHERE reminders.completed_at IS NULL AND REPLACE(reminders.due_at, ' ', 'T') <= ? AND animals.status = 'Aktiv'`).get(nowValue).count,
    };
    const speciesCounts = db.prepare(`
      SELECT COALESCE(species.name, 'Ohne Tierart') AS name, species.id AS species_id, species.daily_facts, COUNT(animals.id) AS count
      FROM animals LEFT JOIN species ON species.id = animals.species_id
      WHERE animals.status = 'Aktiv' GROUP BY species.id, species.name
      ORDER BY species.name COLLATE NOCASE ASC
    `).all();
    const catalogBreeds = db.prepare("SELECT species_id, name, origin, source FROM species_breeds ORDER BY name COLLATE NOCASE").all();
    const today = localNow.format("YYYY-MM-DD");
    const nextFactAt = nextDayAt;
    const dayNumber = Math.floor(Date.parse(`${today}T00:00:00Z`) / 86400000);
    speciesCounts.forEach((species) => {
      const custom = String(species.daily_facts || "").trim();
      const breeds = catalogBreeds.filter((breed) => breed.species_id === species.species_id);
      if (!custom && breeds.length > 1) {
        const breed = breeds[dayNumber % breeds.length];
        species.dailyFact = `Rasse des Tages: ${breed.name}${breed.origin ? ` (${breed.origin})` : ""}.`;
        species.factSource = { dogapi: "https://dogapi.dog/", thecatapi: "https://thecatapi.com/", chickenapi: "https://chickenapi.com/" }[breed.source];
      } else {
        species.dailyFact = dailyFact(species.name, today, custom);
      }
      if (species.dailyFact) species.nextFactAt = nextFactAt;
    });
    const activeAnimals = db.prepare(`
      SELECT animals.id, animals.name, species.name AS species_name
      FROM animals LEFT JOIN species ON species.id = animals.species_id
      WHERE animals.status = 'Aktiv'
      ORDER BY animals.name COLLATE NOCASE ASC
    `).all();
    const upcomingReminders = db.prepare(`
      SELECT reminders.*, animals.name AS animal_name FROM reminders
      LEFT JOIN animals ON animals.id = reminders.animal_id
      WHERE reminders.completed_at IS NULL AND animals.status = 'Aktiv'
        AND REPLACE(reminders.due_at, ' ', 'T') > ?
        AND REPLACE(reminders.due_at, ' ', 'T') <= ?
      ORDER BY REPLACE(reminders.due_at, ' ', 'T') ASC LIMIT 10
    `).all(endOfDay, upcomingWindowEnd);
    const urgentReminders = db.prepare(`
      SELECT reminders.*, animals.name AS animal_name,
        CASE WHEN REPLACE(reminders.due_at, ' ', 'T') < ? THEN 'overdue'
          WHEN REPLACE(reminders.due_at, ' ', 'T') <= ? THEN 'today' ELSE 'upcoming' END AS urgency
      FROM reminders LEFT JOIN animals ON animals.id = reminders.animal_id
      WHERE reminders.completed_at IS NULL AND animals.status = 'Aktiv'
        AND REPLACE(reminders.due_at, ' ', 'T') <= ?
      ORDER BY CASE WHEN REPLACE(reminders.due_at, ' ', 'T') < ? THEN 0
        WHEN REPLACE(reminders.due_at, ' ', 'T') <= ? THEN 1 ELSE 2 END,
        REPLACE(reminders.due_at, ' ', 'T') ASC LIMIT 12
    `).all(nowValue, endOfDay, endOfDay, nowValue, endOfDay);
    const attentionAnimals = animalWorkspace.enrichAnimals(db.prepare(`
      SELECT animals.*, species.name AS species_name,
        COALESCE(veterinarians.name, species_vet.name) AS veterinarian_name
      FROM animals
      LEFT JOIN species ON species.id = animals.species_id
      LEFT JOIN veterinarians ON veterinarians.id = animals.veterinarian_id
      LEFT JOIN veterinarians AS species_vet ON species_vet.id = species.default_veterinarian_id
      WHERE animals.status = 'Aktiv'
      ORDER BY datetime(animals.updated_at) DESC, animals.id DESC LIMIT 10
    `).all())
      .filter((animal) => animal.overdueReminderCount > 0 || animal.openReminderCount > 0 || !animal.veterinarian_name || animal.isProfileIncomplete)
      .sort((left, right) => right.overdueReminderCount - left.overdueReminderCount || right.openReminderCount - left.openReminderCount || String(right.updated_at || "").localeCompare(String(left.updated_at || "")))
      .map((animal) => ({ ...animal, dashboardAttentionReasons: animalWorkspace.buildDashboardAttentionReasons(animal, { includeReminders: false }) }))
      .filter((animal) => animal.dashboardAttentionReasons.length > 0)
      .slice(0, 6);

    return {
      pageTitle: "Dashboard",
      search: { q, searchable },
      searchResults: searchable ? search(q) : [],
      stats,
      speciesCounts,
      activeAnimals,
      upcomingReminders,
      urgentReminders,
      attentionAnimals,
      ...live.snapshot(settings),
    };
  }

  return { buildView, refreshLive: live.refresh };
}

module.exports = { createDashboardService };
