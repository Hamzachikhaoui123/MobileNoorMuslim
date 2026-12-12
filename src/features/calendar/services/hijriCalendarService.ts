
const API_URL = 'https://api.aladhan.com/v1';

const CALENDAR_METHOD = 'MATHEMATICAL';

export const HIJRI_MONTHS_AR = [
  'مُحَرَّم',
  'صَفَر',
  'رَبِيع الأَوَّل',
  'رَبِيع الثَّانِي',
  'جُمَادَى الأُولَى',
  'جُمَادَى الآخِرَة',
  'رَجَب',
  'شَعْبَان',
  'رَمَضَان',
  'شَوَّال',
  'ذُو القَعْدَة',
  'ذُو الحِجَّة',
];

export interface HijriDateInfo {
  day: number;
  month: number;
  year: number;
  monthNameAr: string;
  weekdayAr: string;
}

export interface HijriCalendarDay extends HijriDateInfo {
  gregorianDate: string;
  weekdayGregorian: string;
  holidays: string[];
}

type ApiRecord = Record<string, unknown>;

function asRecord(value: unknown): ApiRecord | null {
  if (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  ) {
    return value as ApiRecord;
  }

  return null;
}

function asText(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number') {
    return String(value);
  }

  return '';
}

function asNumber(value: unknown): number {
  const result = Number(value);

  return Number.isFinite(result) ? result : 0;
}

function readNestedText(
  object: ApiRecord | null,
  key: string,
): string {
  if (!object) {
    return '';
  }

  const value = asRecord(object[key]);

  if (!value) {
    return asText(object[key]);
  }

  return asText(value.ar || value.en);
}

function parseDateParts(value: string): {
  day: number;
  month: number;
  year: number;
} | null {
  const match = value.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);

  if (!match) {
    return null;
  }

  return {
    day: Number(match[1]),
    month: Number(match[2]),
    year: Number(match[3]),
  };
}

function getHijriFields(
  value: unknown,
): HijriDateInfo | null {
  const root = asRecord(value);

  if (!root) {
    return null;
  }

  const dateRecord = asRecord(root.date);

  const hijri =
    asRecord(root.hijri) ||
    asRecord(dateRecord?.hijri) ||
    root;

  const monthObject = asRecord(hijri.month);
  const weekdayObject = asRecord(hijri.weekday);

  const hijriDate = parseDateParts(
    asText(hijri.date),
  );

  const day =
    asNumber(hijri.day) ||
    hijriDate?.day ||
    0;

  const month =
    asNumber(monthObject?.number) ||
    asNumber(hijri.monthNumber) ||
    hijriDate?.month ||
    0;

  const year =
    asNumber(hijri.year) ||
    hijriDate?.year ||
    0;

  if (
    day < 1 ||
    day > 30 ||
    month < 1 ||
    month > 12 ||
    year < 1
  ) {
    return null;
  }

  const monthNameAr =
    asText(monthObject?.ar) ||
    HIJRI_MONTHS_AR[month - 1];

  return {
    day,
    month,
    year,
    monthNameAr,
    weekdayAr:
      asText(weekdayObject?.ar) || '',
  };
}

function extractCalendarRecords(
  value: unknown,
): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  const record = asRecord(value);

  if (!record) {
    return [];
  }

  if (Array.isArray(record.days)) {
    return record.days;
  }

  if (Array.isArray(record.calendar)) {
    return record.calendar;
  }

  return [];
}

function extractHolidays(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map(item => {
      if (typeof item === 'string') {
        return item;
      }

      const record = asRecord(item);

      if (!record) {
        return '';
      }

      return (
        asText(record.ar) ||
        asText(record.name) ||
        asText(record.en)
      );
    })
    .filter(Boolean);
}

function parseCalendarDay(
  value: unknown,
): HijriCalendarDay | null {
  const root = asRecord(value);

  if (!root) {
    return null;
  }

  const dateRecord = asRecord(root.date);

  const hijriRecord =
    asRecord(root.hijri) ||
    asRecord(dateRecord?.hijri) ||
    root;

  const gregorianRecord =
    asRecord(root.gregorian) ||
    asRecord(dateRecord?.gregorian);

  const hijri = getHijriFields(hijriRecord);

  if (!hijri) {
    return null;
  }

  const gregorianDate =
    asText(gregorianRecord?.date) ||
    asText(root.gregorianDate);

  const weekdayGregorian = readNestedText(
    gregorianRecord,
    'weekday',
  );

  const holidays = extractHolidays(
    hijriRecord.holidays ?? root.holidays,
  );

  return {
    ...hijri,
    gregorianDate,
    weekdayGregorian,
    holidays,
  };
}

async function requestCalendar<T>(
  url: string,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch {
    throw new Error(
      'تعذر الاتصال بخدمة التقويم الهجري. تحقق من الإنترنت.',
    );
  }

  let payload: {
    code?: number;
    status?: string;
    data?: T;
  };

  try {
    payload = await response.json();
  } catch {
    throw new Error(
      'استجابة التقويم الهجري غير صالحة.',
    );
  }

  if (!response.ok || payload.code !== 200) {
    throw new Error(
      `خطأ في التقويم الهجري (${response.status}).`,
    );
  }

  if (payload.data == null) {
    throw new Error('لا توجد بيانات للتاريخ المطلوب.');
  }

  return payload.data;
}

// ============================================
// DATE GRÉGORIENNE -> DATE HIJRI
// ============================================

function formatGregorianDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');

  const month = String(date.getMonth() + 1).padStart(2, '0');

  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
}

export async function getCurrentHijriDate(
  date: Date = new Date(),
  adjustment = 0,
): Promise<HijriDateInfo> {
  const dateString = formatGregorianDate(date);

  const url =
    `${API_URL}/gToH/${dateString}` +
    `?calendarMethod=${CALENDAR_METHOD}` +
    `&adjustment=${adjustment}`;

  const data = await requestCalendar<unknown>(url);

  const result = getHijriFields(data);

  if (!result) {
    throw new Error(
      'Impossible de lire la date hégirienne actuelle.',
    );
  }

  return result;
}

// ============================================
// CALENDRIER D'UN MOIS HIJRIEN
// ============================================

export async function getHijriMonth(
  month: number,
  year: number,
  adjustment = 0,
): Promise<HijriCalendarDay[]> {
  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(year) ||
    year < 1
  ) {
    throw new Error('الشهر أو السنة الهجرية غير صالحين.');
  }

  const url =
    `${API_URL}/hToGCalendar/${month}/${year}` +
    `?calendarMethod=${CALENDAR_METHOD}` +
    `&adjustment=${adjustment}`;

  const data = await requestCalendar<unknown>(url);

  const records = extractCalendarRecords(data);

  const days = records
    .map(parseCalendarDay)
    .filter(
      (item): item is HijriCalendarDay => item !== null,
    )
    .sort((a, b) => a.day - b.day);

  if (days.length < 29 || days.length > 30) {
    throw new Error(
      'تعذر تحميل جميع أيام الشهر الهجري.',
    );
  }

  return days;
}

// ============================================
// JOUR DE LA SEMAINE POUR LA GRILLE
// ============================================

export function getCalendarWeekdayIndex(
  gregorianDate: string,
): number {
  const parts = parseDateParts(gregorianDate);

  if (!parts) {
    return 0;
  }

  return new Date(
    parts.year,
    parts.month - 1,
    parts.day,
  ).getDay();
}
