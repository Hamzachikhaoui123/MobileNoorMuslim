
const fs = require('fs');
const path = require('path');

const file = path.join(
  __dirname,
  'src/features/quran/data/warsh/warsh-extracted.txt',
);

const text = fs.readFileSync(file, 'utf8');

const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
const persianDigits = '۰۱۲۳۴۵۶۷۸۹';

function toNumber(value) {
  return Number(
    value
      .replace(/[٠-٩]/g, d => arabicDigits.indexOf(d))
      .replace(/[۰-۹]/g, d => persianDigits.indexOf(d)),
  );
}

const sections = text
  .split(/(?=سُورَةُ)/)
  .filter(section => section.trim().startsWith('سُورَةُ'));

let total = 0;

console.log('\n===== CONTRÔLE DES SOURATES WARSH =====\n');

sections.forEach((section, index) => {
  const lines = section.trim().split(/\r?\n/);
  const name = lines[0].trim();

  const markers = [
    ...section.matchAll(/۝([٠-٩۰-۹0-9]+)/g),
  ].map(match => toNumber(match[1]));

  total += markers.length;

  const lastNumber = markers.length
    ? markers[markers.length - 1]
    : 0;

  const sequenceOK = markers.every(
    (number, i) => number === i + 1,
  );

  console.log(
    `${String(index + 1).padStart(3, '0')} | ` +
    `${name} | ` +
    `Marqueurs: ${markers.length} | ` +
    `Dernier numéro: ${lastNumber} | ` +
    `Séquence: ${sequenceOK ? 'OK' : 'À vérifier'}`,
  );
});

console.log('\n===== TOTAL =====');
console.log('Sourates:', sections.length);
console.log('Marqueurs:', total);
