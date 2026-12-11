export function toArabicDigits(value: number | string): string {
  const digits: Record<string, string> = {
    '0': '٠',
    '1': '١',
    '2': '٢',
    '3': '٣',
    '4': '٤',
    '5': '٥',
    '6': '٦',
    '7': '٧',
    '8': '٨',
    '9': '٩',
  };

  return String(value).replace(/[0-9]/g, digit => digits[digit] ?? digit);
}


export function normalizeArabicSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[٠-٩۰-۹]/g, digit => {
      const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
      const easternArabicIndic = '۰۱۲۳۴۵۶۷۸۹';
      const index = arabicIndic.indexOf(digit);
      return String(index >= 0 ? index : easternArabicIndic.indexOf(digit));
    })
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ـ/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return '00:00';
  }

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function getRevelationLabel(revelationType: string): string {
  return revelationType.toLowerCase() === 'medinan' ? 'مدنية' : 'مكية';
}
