// Outfit ExtraBold에서 시범 장면에 쓰는 글자의 윤곽선만 뽑는다
import opentype from 'opentype.js';
import fs from 'fs';
const buf = fs.readFileSync('node_modules/@fontsource/outfit/files/outfit-latin-800-normal.woff');
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const out = { upm: font.unitsPerEm, asc: font.ascender, desc: font.descender, g: {} };
for (const ch of '2027DFMRG') {
  if (out.g[ch]) continue;
  const gl = font.charToGlyph(ch); const p = gl.getPath(0, 0, font.unitsPerEm);   // y는 아래로 +
  const cmds = p.commands.map(c => c.type === 'M' || c.type === 'L' ? [c.type, Math.round(c.x), Math.round(-c.y)] : c.type === 'Q' ? ['Q', Math.round(c.x1), Math.round(-c.y1), Math.round(c.x), Math.round(-c.y)] : c.type === 'C' ? ['C', Math.round(c.x1), Math.round(-c.y1), Math.round(c.x2), Math.round(-c.y2), Math.round(c.x), Math.round(-c.y)] : ['Z']);
  const bb = gl.getBoundingBox();
  out.g[ch] = { adv: gl.advanceWidth, bb: [bb.x1, bb.y1, bb.x2, bb.y2], c: cmds };
}
// 글자 사이 커닝
out.k = {}; for (const pair of ['20', '02', '27', 'DF', 'FM', 'MR', 'GF']) out.k[pair] = font.getKerningValue(font.charToGlyph(pair[0]), font.charToGlyph(pair[1]));
fs.writeFileSync('src/glyphs.json', JSON.stringify(out));
console.log(out.upm, out.asc, out.desc, Object.entries(out.g).map(([k, v]) => k + ':' + v.adv + ' ' + v.bb.join(',') + ' n' + v.c.length).join(' | '), JSON.stringify(out.k), fs.statSync('src/glyphs.json').size);
