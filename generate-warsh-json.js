
const fs = require('fs');
const path = require('path');

const directory = path.join(
  __dirname,
  'src/features/quran/data/warsh',
);

const inputFile = path.join(directory, 'warsh-extracted.txt');
const outputFile = path.join(directory, 'quran-warsh.json');

const source = fs.readFileSync(inputFile, 'utf8');

const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
const persianDigits = '۰۱۲۳۴۵۶۷۸۹';

function toNumber(value) {
  const normalized = value.replace(/[٠-٩۰-۹]/g, digit => {
    const arabicIndex = arabicDigits.indexOf(digit);

    return String(
      arabicIndex >= 0
        ? arabicIndex
        : persianDigits.indexOf(digit),
    );
  });

  return Number(normalized);
}

const sections = source
  .split(/(?=سُورَةُ)/)
  .filter(section => section.trim().startsWith('سُورَةُ'));

const surahs = [];
let totalAyahs = 0;
const errors = [];

sections.forEach((section, index) => {
  const lines = section
    .trim()
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  const name = lines[0];

  let basmala = null;
  let bodyLines = lines.slice(1);

  const basmalaIndex = bodyLines.findIndex(line =>
    line.startsWith('بِسْمِ'),
  );

  if (basmalaIndex !== -1) {
    basmala = bodyLines[basmalaIndex];
    bodyLines.splice(basmalaIndex, 1);
  }

  const body = bodyLines.join('\n').trim();

  const matches = [
    ...body.matchAll(/۝([٠-٩۰-۹0-9]+)/g),
  ];

  const ayahs = [];
  let previousPosition = 0;

  matches.forEach((match, markerIndex) => {
    const ayahText = body
      .slice(previousPosition, match.index)
      .trim();

    const number = toNumber(match[1]);

    if (!ayahText) {
      errors.push(
        `Sourate ${index + 1}: verset ${number} sans texte`,
      );
    }

    if (number !== markerIndex + 1) {
      errors.push(
        `Sourate ${index + 1}: numérotation incorrecte`,
      );
    }

    ayahs.push({
      number,
      text: ayahText,
    });

    previousPosition = match.index + match[0].length;
  });

  if (ayahs.length === 0) {
    errors.push(`Sourate ${index + 1}: aucun verset détecté`);
  }

  totalAyahs += ayahs.length;

  surahs.push({
    number: index + 1,
    name,
    basmala,
    ayahs,
  });
});

if (surahs.length !== 114 || errors.length > 0) {
  console.error('Génération interrompue.');
  console.error('Sourates détectées :', surahs.length);
  console.error(errors);
  process.exit(1);
}

const result = {
  edition: 'KFGQPC Warsh V30',
  riwaya: 'Warsh an Nafi',
  language: 'ar',
  source: 'KFGQPC Warsh V30.docx',
  surahCount: surahs.length,
  ayahMarkerCount: totalAyahs,
  surahs,
};

fs.writeFileSync(
  outputFile,
  JSON.stringify(result, null, 2),
  'utf8',
);

console.log('JSON Warsh généré avec succès !');
console.log('Sourates :', surahs.length);
console.log('Versets extraits :', totalAyahs);
console.log('Fichier :', outputFile);
console.log(
  'Taille :',
  fs.statSync(outputFile).size,
  'octets',
);
console.log('\nPremière sourate :', surahs[0].name);
console.log('Premier verset :', surahs[0].ayahs[0]);
console.log('\nDernière sourate :', surahs[113].name);
