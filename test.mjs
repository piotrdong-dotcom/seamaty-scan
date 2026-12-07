import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findMatches } from './lookup.js';
const rows = JSON.parse(readFileSync(new URL('./data.json', import.meta.url)));
assert.equal(rows.length, 14);
assert.equal(rows.filter(r => r.lot).length, 13);
for (const row of rows.filter(r => r.lot)) {
  assert.deepEqual(findMatches(row.lot, rows), [row]);
  assert.deepEqual(findMatches(`001234${row.lot}999876`, rows), [row]);
}
assert.equal(findMatches('LOT:２６１７７４',rows)[0].ref,'AW00866');
assert.equal(findMatches('',rows).length,0);
assert.equal(findMatches('999999',rows).length,0);
assert.equal(findMatches('26177',rows).length,0);
assert.equal(findMatches('261774261775',rows).length,2);
assert.equal(findMatches('261774', [...rows,rows[0]]).length,2);
console.log('PASS: all 13 LOT rows, embedded values, blank/unknown/partial, full-width and ambiguous matches');

assert.equal(findMatches('35310000000100866702617746321310000000000000064351339712554103382332902607093121330625111854049101509817038920738456191456669298544031761677035210000000000000001027017990045093477011638480007024218910000277900160013012250480189355917590016055500810104212903920109277020150513924133260043011201360003012205650021022600070012011201890025355901440008212901730035012264710149012222830051385',rows)[0].lot,"261774");
import { messages, detectLanguage, translate } from './i18n.js';
assert.equal(detectLanguage(['pl-PL','en-US']),'pl');
assert.equal(detectLanguage(['zh-Hant-TW']),'zh');
assert.equal(detectLanguage(['en-GB']),'en');
assert.equal(detectLanguage(['de-DE']),'en');
for(const lang of ['en','pl','zh']) {
 assert.deepEqual(Object.keys(messages[lang]).sort(),Object.keys(messages.en).sort());
 assert.ok(translate(lang,'ambiguous',{lots:'261774, 261775'}).includes('261774, 261775'));
}
console.log('PASS: Polish, English, Chinese, regional system languages, fallback and translation completeness');
