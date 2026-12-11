const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc");
const timezone = require("dayjs/plugin/timezone");

dayjs.extend(utc);
dayjs.extend(timezone);

const COMMON_TIME_ZONES = [
  "Europe/Berlin",
  "Europe/Vienna",
  "Europe/Zurich",
  "Europe/London",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Australia/Sydney",
];

function isValidTimeZone(value) {
  const timeZone = String(value || "").trim();
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat("de-DE", { timeZone }).format();
    return true;
  } catch {
    return false;
  }
}

function getSystemTimeZone() {
  const detected = Intl.DateTimeFormat().resolvedOptions().timeZone || process.env.TZ || "UTC";
  return isValidTimeZone(detected) ? detected : "UTC";
}

function resolveInstanceTimeZone(settings = {}) {
  const configured = String(settings.instance_timezone || "").trim();
  return isValidTimeZone(configured) ? configured : getSystemTimeZone();
}

function getInstanceDateTime(settings = {}, value) {
  const zone = resolveInstanceTimeZone(settings);
  if (value !== undefined && !dayjs(value).isValid()) return dayjs(value);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?$/.test(value)) {
    return dayjs.tz(value, zone);
  }
  return (value === undefined ? dayjs() : dayjs(value)).tz(zone);
}

function getInstanceDayBounds(settings = {}, value) {
  const localNow = getInstanceDateTime(settings, value);
  const date = localNow.format("YYYY-MM-DD");
  // Calendar arithmetic uses UTC dates; each boundary is then resolved in the instance zone.
  const nextDate = dayjs.utc(date).add(1, "day").format("YYYY-MM-DD");
  const upcomingDate = dayjs.utc(date).add(7, "day").format("YYYY-MM-DD");
  return {
    endOfDay: `${date}T23:59`,
    upcomingWindowEnd: `${upcomingDate}T23:59`,
    nextDayAt: getInstanceDateTime(settings, `${nextDate}T00:00`).valueOf(),
  };
}

function listTimeZones(supportedValuesOf = Intl.supportedValuesOf) {
  let supported = [];
  if (typeof supportedValuesOf === "function") {
    try {
      supported = supportedValuesOf("timeZone");
    } catch {
      supported = [];
    }
  }

  return [
    "UTC",
    ...[...new Set([...COMMON_TIME_ZONES, ...supported])]
      .filter((value) => value !== "UTC" && isValidTimeZone(value)),
  ];
}

module.exports = {
  getInstanceDateTime,
  getInstanceDayBounds,
  getSystemTimeZone,
  isValidTimeZone,
  listTimeZones,
  resolveInstanceTimeZone,
};
