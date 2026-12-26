export const DEFAULT_FARM_TIME_ZONE = 'UTC';
export const FARM_OPERATIONAL_DAY_ROLLOVER_HOUR = 3;

export type CompanyTimeZoneSource = {
  timeZone?: unknown;
} | null | undefined;

// Cache formatters, never dates or farm records. The same formatter handles DST
// and rollover on every call. Bound both caches for long-running clients.
const CACHE_LIMIT = 64;
const validTimeZones = new Map<string, boolean>();
const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const hourFormatters = new Map<string, Intl.DateTimeFormat>();

const cacheEntry = <T,>(cache: Map<string, T>, key: string, value: T): T => {
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  cache.set(key, value);
  return value;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_IN_MONTH = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const isLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

// Exact proleptic Gregorian days since 1970-01-01 (Howard Hinnant's civil-to-days).
const daysFromCivil = (year: number, month: number, day: number): number => {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
};

const pad2 = (value: number): string => (value < 10 ? `0${value}` : `${value}`);
const pad4 = (value: number): string =>
  value < 10 ? `000${value}` : value < 100 ? `00${value}` : value < 1000 ? `0${value}` : `${value}`;

const formatUtcDays = (daysSinceEpoch: number): string => {
  const z = daysSinceEpoch + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp + (mp < 10 ? 3 : -9);
  const year = y + (month <= 2 ? 1 : 0);
  if (year < 0 || year > 9999) {
    return new Date(daysSinceEpoch * DAY_MS).toISOString().slice(0, 10);
  }
  return `${pad4(year)}-${pad2(month)}-${pad2(day)}`;
};

// Returns 1 for a valid YYYY-MM-DD calendar date, -1 for an invalid YYYY-MM-DD
// calendar date (e.g. 2026-02-30), and 0 when the string is not YYYY-MM-DD.
const classifyDateKey = (value: string): -1 | 0 | 1 => {
  if (value.length !== 10 || value.charCodeAt(4) !== 45 || value.charCodeAt(7) !== 45) {
    return 0;
  }
  const y0 = value.charCodeAt(0) - 48;
  const y1 = value.charCodeAt(1) - 48;
  const y2 = value.charCodeAt(2) - 48;
  const y3 = value.charCodeAt(3) - 48;
  const m0 = value.charCodeAt(5) - 48;
  const m1 = value.charCodeAt(6) - 48;
  const d0 = value.charCodeAt(8) - 48;
  const d1 = value.charCodeAt(9) - 48;
  if (
    (y0 | y1 | y2 | y3 | m0 | m1 | d0 | d1) < 0 ||
    y0 > 9 || y1 > 9 || y2 > 9 || y3 > 9 ||
    m0 > 9 || m1 > 9 || d0 > 9 || d1 > 9
  ) {
    return 0;
  }
  const month = m0 * 10 + m1;
  if (month < 1 || month > 12) return -1;
  const year = y0 * 1000 + y1 * 100 + y2 * 10 + y3;
  const day = d0 * 10 + d1;
  const maxDay = month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month];
  return day >= 1 && day <= maxDay ? 1 : -1;
};

const isFourDigitDateKeyShape = (value: string): boolean => {
  if (value.length !== 10 || value.charCodeAt(4) !== 45 || value.charCodeAt(7) !== 45) {
    return false;
  }
  const y0 = value.charCodeAt(0) - 48;
  const y1 = value.charCodeAt(1) - 48;
  const y2 = value.charCodeAt(2) - 48;
  const y3 = value.charCodeAt(3) - 48;
  const m0 = value.charCodeAt(5) - 48;
  const m1 = value.charCodeAt(6) - 48;
  const d0 = value.charCodeAt(8) - 48;
  const d1 = value.charCodeAt(9) - 48;
  return (
    (y0 | y1 | y2 | y3 | m0 | m1 | d0 | d1) >= 0 &&
    y0 <= 9 && y1 <= 9 && y2 <= 9 && y3 <= 9 &&
    m0 <= 9 && m1 <= 9 && d0 <= 9 && d1 <= 9
  );
};

export const isValidTimeZone = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  const cachedDirect = validTimeZones.get(value);
  if (cachedDirect !== undefined) return cachedDirect;
  const timeZone = value.trim();
  if (!timeZone) return false;
  const cached = validTimeZones.get(timeZone);
  if (cached !== undefined) return cached;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return cacheEntry(validTimeZones, timeZone, true);
  } catch {
    return cacheEntry(validTimeZones, timeZone, false);
  }
};

const getFormatter = (timeZone: string, hourOnly = false): Intl.DateTimeFormat => {
  const cache = hourOnly ? hourFormatters : dateFormatters;
  const cached = cache.get(timeZone);
  if (cached) return cached;
  return cacheEntry(cache, timeZone, new Intl.DateTimeFormat('en-CA', hourOnly ? {
    timeZone, hour: '2-digit', hourCycle: 'h23',
  } : {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }));
};

export const getSystemTimeZone = (): string => {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isValidTimeZone(timeZone) ? timeZone : DEFAULT_FARM_TIME_ZONE;
  } catch {
    return DEFAULT_FARM_TIME_ZONE;
  }
};

export const resolveFarmTimeZone = (
  timeZone?: unknown,
  fallbackTimeZone: string = DEFAULT_FARM_TIME_ZONE,
): string => {
  if (typeof timeZone === 'string') {
    if (validTimeZones.get(timeZone) === true) return timeZone;
    const trimmed = timeZone.trim();
    if (trimmed && isValidTimeZone(trimmed)) return trimmed;
  }
  if (typeof fallbackTimeZone === 'string') {
    if (validTimeZones.get(fallbackTimeZone) === true) return fallbackTimeZone;
    const trimmedFallback = fallbackTimeZone.trim();
    if (trimmedFallback && isValidTimeZone(trimmedFallback)) return trimmedFallback;
  }
  return DEFAULT_FARM_TIME_ZONE;
};

export const getCompanyTimeZone = (company: CompanyTimeZoneSource): string =>
  resolveFarmTimeZone(company?.timeZone);

export const getSupportedTimeZones = (): string[] => {
  try {
    const supportedValuesOf = (Intl as typeof Intl & {
      supportedValuesOf?: (key: 'timeZone') => string[];
    }).supportedValuesOf;
    const values = supportedValuesOf?.('timeZone') ?? [];
    return values.length > 0
      ? values
      : Array.from(new Set([getSystemTimeZone(), DEFAULT_FARM_TIME_ZONE]));
  } catch {
    return Array.from(new Set([getSystemTimeZone(), DEFAULT_FARM_TIME_ZONE]));
  }
};

const getDateParts = (date: Date, timeZone: string) => {
  const parts = getFormatter(timeZone).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
};

const formatDateKeyInResolvedTimeZone = (date: Date, resolvedTimeZone: string): string => {
  if (date.getUTCFullYear() >= 1000) {
    const formatted = getFormatter(resolvedTimeZone).format(date);
    if (isFourDigitDateKeyShape(formatted)) return formatted;
  }
  const parts = getDateParts(date, resolvedTimeZone);
  return `${parts.year}-${parts.month}-${parts.day}`;
};

export const getFarmDateKey = (
  date: Date = new Date(),
  timeZone?: unknown,
): string => {
  const safeDate = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  return formatDateKeyInResolvedTimeZone(safeDate, resolveFarmTimeZone(timeZone));
};

export const normalizeFarmDateKey = (
  value: unknown,
  timeZone?: unknown,
): string | null => {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'string') {
    const directKind = classifyDateKey(value);
    if (directKind === 1) return value;
    if (directKind === -1) return null;

    const trimmed = value.trim();
    if (!trimmed) return null;
    if (trimmed !== value) {
      const trimmedKind = classifyDateKey(trimmed);
      if (trimmedKind === 1) return trimmed;
      if (trimmedKind === -1) return null;
    }
  }

  // Firestore snapshots can contain live Timestamp instances or serialized timestamps.
  try {
    let parsed: Date;
    if (value instanceof Date) parsed = value;
    else if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') parsed = value.toDate();
    else if (typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number') parsed = new Date(value.seconds * 1000);
    else if (typeof value === 'string' || typeof value === 'number') parsed = new Date(value);
    else return null;
    return parsed instanceof Date && Number.isFinite(parsed.getTime()) ? getFarmDateKey(parsed, timeZone) : null;
  } catch {
    return null;
  }
};

const dateKeyToUtcDayNumber = (dateKey: string): number | null => {
  if (typeof dateKey !== 'string' || dateKey.length !== 10 || dateKey.charCodeAt(4) !== 45 || dateKey.charCodeAt(7) !== 45) {
    return null;
  }
  const y0 = dateKey.charCodeAt(0) - 48;
  const y1 = dateKey.charCodeAt(1) - 48;
  const y2 = dateKey.charCodeAt(2) - 48;
  const y3 = dateKey.charCodeAt(3) - 48;
  const m0 = dateKey.charCodeAt(5) - 48;
  const m1 = dateKey.charCodeAt(6) - 48;
  const d0 = dateKey.charCodeAt(8) - 48;
  const d1 = dateKey.charCodeAt(9) - 48;
  if (
    (y0 | y1 | y2 | y3 | m0 | m1 | d0 | d1) < 0 ||
    y0 > 9 || y1 > 9 || y2 > 9 || y3 > 9 ||
    m0 > 9 || m1 > 9 || d0 > 9 || d1 > 9
  ) {
    return null;
  }
  const year = y0 * 1000 + y1 * 100 + y2 * 10 + y3;
  const month = m0 * 10 + m1;
  const day = d0 * 10 + d1;
  if (year >= 100 && month >= 1 && month <= 12) {
    const maxDay = month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month];
    if (day >= 1 && day <= maxDay) {
      return daysFromCivil(year, month, day);
    }
  }
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
};

export const differenceInFarmCalendarDays = (
  laterDateKey: string,
  earlierDateKey: string,
): number => {
  const later = dateKeyToUtcDayNumber(laterDateKey);
  const earlier = dateKeyToUtcDayNumber(earlierDateKey);
  if (later === null || earlier === null) return 0;
  return later - earlier;
};

export const shiftDateKey = (dateKey: string, days: number): string => {
  const utcDayNumber = dateKeyToUtcDayNumber(dateKey);
  if (utcDayNumber === null || !Number.isFinite(days)) return dateKey;
  return formatUtcDays(utcDayNumber + Math.trunc(days));
};

export const getFarmDateKeyAtRollover = (
  date: Date = new Date(),
  timeZone?: unknown,
  rolloverHour: number = 0,
): string => {
  const safeDate = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const resolvedTimeZone = resolveFarmTimeZone(timeZone);
  const calendarDateKey = formatDateKeyInResolvedTimeZone(safeDate, resolvedTimeZone);
  const safeRolloverHour = Number.isInteger(rolloverHour)
    ? Math.min(23, Math.max(0, rolloverHour))
    : 0;
  if (safeRolloverHour === 0) return calendarDateKey;

  const hourFormatter = getFormatter(resolvedTimeZone, true);
  const formattedHour = hourFormatter.format(safeDate);
  let localHour = Number.NaN;
  if (formattedHour.length === 2) {
    const c0 = formattedHour.charCodeAt(0) - 48;
    const c1 = formattedHour.charCodeAt(1) - 48;
    if (c0 >= 0 && c0 <= 9 && c1 >= 0 && c1 <= 9) localHour = c0 * 10 + c1;
  } else if (formattedHour.length === 1) {
    const c0 = formattedHour.charCodeAt(0) - 48;
    if (c0 >= 0 && c0 <= 9) localHour = c0;
  }
  if (!Number.isFinite(localHour)) {
    const parts = hourFormatter.formatToParts(safeDate);
    localHour = Number(parts.find((part) => part.type === 'hour')?.value);
  }
  return Number.isFinite(localHour) && localHour < safeRolloverHour
    ? shiftDateKey(calendarDateKey, -1)
    : calendarDateKey;
};

export const getFarmOperationalDateKey = (
  date: Date = new Date(),
  timeZone?: unknown,
): string => getFarmDateKeyAtRollover(date, timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);

export const getFarmPeriodDateKeys = (
  period: 'today' | 'week' | 'month' | 'year' | 'all',
  date: Date = new Date(),
  timeZone?: unknown,
): { startDateKey: string | null; endDateKey: string } => {
  const endDateKey = getFarmDateKey(date, timeZone);
  if (period === 'all') return { startDateKey: null, endDateKey };
  if (period === 'today') return { startDateKey: endDateKey, endDateKey };
  if (period === 'week') return { startDateKey: shiftDateKey(endDateKey, -6), endDateKey };
  if (period === 'month') return { startDateKey: `${endDateKey.slice(0, 7)}-01`, endDateKey };
  return { startDateKey: `${endDateKey.slice(0, 4)}-01-01`, endDateKey };
};

export const isDateKeyInRange = (
  value: unknown,
  startDateKey: string | null,
  endDateKey: string,
  timeZone?: unknown,
): boolean => {
  const dateKey = normalizeFarmDateKey(value, timeZone);
  if (!dateKey) return false;
  return (!startDateKey || dateKey >= startDateKey) && dateKey <= endDateKey;
};
