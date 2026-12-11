
const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

async function extractWarsh() {
  const input = path.join(
    __dirname,
    'src/features/quran/data/warsh/KFGQPC Warsh V30.docx',
  );

  const output = path.join(
    __dirname,
    'src/features/quran/data/warsh/warsh-extracted.txt',
  );

  const result = await mammoth.extractRawText({path: input});

  fs.writeFileSync(output, result.value, 'utf8');

  console.log('Extraction terminée !');
  console.log('Nombre de caractères :', result.value.length);
  console.log('Nombre de lignes :', result.value.split('\n').length);
  console.log('Fichier créé :', output);
}

extractWarsh().catch(error => {
  console.error('Erreur extraction :', error);
  process.exit(1);
});
