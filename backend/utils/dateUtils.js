const INSTITUTION_TIMEZONE = 'Asia/Kolkata';

const istFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: INSTITUTION_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Converts a YYYY-MM-DD string or Date object into an Asia/Kolkata academicDateKey ('YYYY-MM-DD').
 */
function toAcademicDateKey(input) {
  if (!input) return null;
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return null;
    return istFormatter.format(parsed);
  }
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  return istFormatter.format(d);
}

/**
 * Converts a YYYY-MM-DD academicDateKey (or Date) into a normalized UTC midnight Date.
 */
function toUtcMidnightDate(input) {
  const key = toAcademicDateKey(input);
  if (!key) return null;
  return new Date(`${key}T00:00:00.000Z`);
}

/**
 * Returns today's date key ('YYYY-MM-DD') in Asia/Kolkata.
 */
function getTodayIstKey() {
  return istFormatter.format(new Date());
}

module.exports = {
  INSTITUTION_TIMEZONE,
  toAcademicDateKey,
  toUtcMidnightDate,
  getTodayIstKey,
};
