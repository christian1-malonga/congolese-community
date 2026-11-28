const fs = require('fs');
const path = require('path');
const p = path.join(__dirname, '..', 'src', 'pages', 'FacultiesPage.tsx');
const c = fs.readFileSync(p, 'utf8');
const re = /description: '((?:[^'\\]|\\.)*)'/g;
let i = 0;
let m;
while ((m = re.exec(c)) !== null) {
  const d = m[1].replace(/\\'/g, "'");
  console.log(i + ': ' + d);
  i++;
}
console.log('TOTAL:', i);