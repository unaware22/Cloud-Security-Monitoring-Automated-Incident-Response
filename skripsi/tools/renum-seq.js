// Renumbers "<Word> <ch>.<id>" (Word = Tabel or Gambar) sequentially by caption order in the
// main file, and applies the same mapping to references in extra files.
// Usage: node renum-seq.js <Word> <chapter> <main.md> [other.md ...]
const fs = require('fs');
const [word, ch, main, ...others] = process.argv.slice(2);
const t = fs.readFileSync(main, 'utf8');
const capRe = new RegExp(`^${word} (${ch}\\.P?\\d+)\\. `, 'gm');
const caps = [...t.matchAll(capRe)].map((m) => m[1]);
const map = {};
caps.forEach((c, i) => { map[c] = `${ch}.${i + 1}`; });
const refRe = new RegExp(`${word} (${ch}\\.P?\\d+)\\b`, 'g');
for (const f of [main, ...others]) {
  const s = fs.readFileSync(f, 'utf8');
  fs.writeFileSync(f, s.replace(refRe, (m, c) => (map[c] ? `${word} ${map[c]}` : m)));
}
console.log(word, caps.length, JSON.stringify(map));
