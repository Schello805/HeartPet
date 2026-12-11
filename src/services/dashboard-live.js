function createDashboardLiveService({ getSettings, homematic, parseCameras, readWeather, now = Date.now }) {
  const cache = new Map();

  function configKey(settings) {
    return JSON.stringify(Object.entries(settings)
      .filter(([key]) => /^(weather_|homematic_|instance_timezone)/.test(key) && key !== "homematic_ccu_session_id")
      .sort(([left], [right]) => left.localeCompare(right)));
  }

  function entry(name, key) {
    const stored = cache.get(name);
    return stored?.key === key ? stored : {};
  }

  async function update(name, key, read, ttl) {
    let stored = entry(name, key);
    if (stored.pending) return stored.pending;
    if (stored.attemptedAt !== undefined && now() - stored.attemptedAt < ttl) return;
    stored = { ...stored, key, attemptedAt: now() };
    cache.set(name, stored);
    stored.pending = Promise.resolve().then(read).then((value) => {
      if (value?.error) throw new Error(value.error);
      if (value === null || value === undefined) throw new Error("Messwert nicht verfügbar.");
      stored.value = value;
      stored.retrievedAt = value?.retrievedAt || new Date(now()).toISOString();
      stored.error = "";
    }).catch((error) => {
      stored.error = error?.message || "Aktualisierung nicht möglich.";
    }).finally(() => { stored.pending = null; });
    return stored.pending;
  }

  function snapshot(settings = getSettings()) {
    const key = configKey(settings);
    const weather = entry("weather", key);
    const climate = entry("climate", key);
    const sensor = entry("sensor", key);
    const level = entry("level", key);
    const climateConfigured = Boolean(homematic.getClimateDatapointIds(settings));
    const sensorConfigured = /^\d+$/.test(String(settings.homematic_door_sensor_datapoint_id || ""));
    const levelConfigured = /^\d+$/.test(String(settings.homematic_door_level_datapoint_id || ""));
    const weatherConfigured = [settings.weather_latitude, settings.weather_longitude]
      .every((value) => String(value ?? "").trim() !== "" && Number.isFinite(Number(value)));
    const rawLevel = Number(level.value);
    return {
      weather: {
        configured: weatherConfigured,
        location: settings.weather_location_name || "deinem Ort",
        ...weather.value,
        retrievedAt: weather.retrievedAt || "",
        error: weather.error || "",
        loading: weatherConfigured && !weather.retrievedAt && !weather.error,
      },
      coop: {
        cameras: parseCameras(settings.coop_camera_streams),
        temperature: climate.value?.temperature ?? null,
        humidity: climate.value?.humidity ?? null,
        climateError: climate.error || "",
        retrievedAt: climate.retrievedAt || "",
        climateLoading: climateConfigured && !climate.retrievedAt && !climate.error,
        temperatureConfigured: climateConfigured,
        humidityConfigured: climateConfigured,
        doorConfigured: Boolean(homematic.getDoorCommand(settings, true)),
        doorCloseConfigured: Boolean(homematic.getDoorCommand(settings, false)),
        doorSensorConfigured: sensorConfigured,
        doorLevelConfigured: levelConfigured,
        doorIsOpen: sensor.value === undefined ? null : Boolean(sensor.value) === (settings.homematic_door_sensor_true_state !== "closed"),
        doorOpenPercent: level.value === undefined || !Number.isFinite(rawLevel) ? null
          : Math.round(Math.max(0, Math.min(100, rawLevel > 1 ? rawLevel : rawLevel * 100))),
        doorError: [sensor.error, level.error].filter(Boolean).join(" "),
        doorRetrievedAt: sensor.retrievedAt || level.retrievedAt || "",
      },
    };
  }

  async function refresh() {
    const settings = getSettings();
    const key = configKey(settings);
    const state = snapshot(settings);
    await Promise.all([
      state.weather.configured ? update("weather", key, () => readWeather(settings), 10 * 60_000) : null,
      state.coop.temperatureConfigured ? update("climate", key, () => homematic.readClimate(settings), 60_000) : null,
      state.coop.doorSensorConfigured ? update("sensor", key, () => homematic.readDatapoint(settings, settings.homematic_door_sensor_datapoint_id), 15_000) : null,
      state.coop.doorLevelConfigured ? update("level", key, () => homematic.readDatapoint(settings, settings.homematic_door_level_datapoint_id), 15_000) : null,
    ]);
    return snapshot();
  }

  function invalidateDoor() {
    cache.delete("sensor");
    cache.delete("level");
  }

  return { snapshot, refresh, invalidateDoor };
}

module.exports = { createDashboardLiveService };
