
export const toWesternDigits = (
  value: string | number,
): string => {
  return String(value).replace(/[٠-٩۰-۹]/g, digit => {
    const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹';

    const index = arabicDigits.indexOf(digit);

    return String(
      index !== -1 ? index : persianDigits.indexOf(digit),
    );
  });
};
