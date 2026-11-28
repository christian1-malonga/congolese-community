const fs = require('fs');
const path = require('path');
const p = path.join(__dirname, '..', 'src', 'pages', 'FacultiesPage.tsx');
const c = fs.readFileSync(p, 'utf8');
const re = /description: '((?:[^'\\]|\\.)*)'/g;
let i = 0;
let m;
while ((m = re.exec(c)) !== null) i++;
console.log('description matches in file:', i);

const src = fs.readFileSync(__filename, 'utf8');
const script = fs.readFileSync(path.join(__dirname, 'translate_faculties.cjs'), 'utf8');
// crude count of FR entries by counting lines that start with a quote followed by a comma or closing
const lines = script.split(/\r?\n/);
let count = 0;
for (const l of lines) {
  const t = l.trim();
  if (t.startsWith('"') ) count++;
}
console.log('FR array entries in script:', count);