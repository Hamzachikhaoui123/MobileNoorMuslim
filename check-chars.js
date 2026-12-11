const path = require('path');

const file = path.join(
  __dirname,
  'src',
  'features',
  'quran',
  'data',
  'warsh',
  'quran-warsh.json',
);

const data = require(file);
const found = new Map();

for (const surah of data.surahs) {
  const texts = [surah.name, surah.basmala || '', ...surah.ayahs.map(a => a.text)];
  for (const text of texts) {
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      if (cp === 0x671 || (cp >= 0x6d6 && cp <= 0x6ed) || cp > 0x6ff) {
        const code = 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
        found.set(code, (found.get(code) || 0) + 1);
      }
    }
  }
}

console.log('Fichier :', file);
console.log('Caractères spéciaux trouvés :');
for (const [code, count] of [...found].sort()) {
  console.log(code, '→', count, 'fois');
}