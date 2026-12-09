// Генерирует точки суши для глобуса: node scripts/gen-land.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoContains } from 'd3-geo';
const topo = JSON.parse(readFileSync('node_modules/world-atlas/countries-110m.json', 'utf8'));
const countries = feature(topo, topo.objects.countries).features;
const land = feature(topo, topo.objects.land);
const ru = countries.find((c) => c.id === '643');
// СНГ: Беларусь, Казахстан, Армения, Азербайджан, Грузия, Киргизия, Таджикистан, Туркмения, Узбекистан, Молдова
const cis = new Set(['112', '398', '051', '031', '268', '417', '762', '795', '860', '498']);
const cisF = countries.filter((c) => cis.has(c.id));
const out = { land: [], ru: [], cis: [] };
const r = Math.round;
const add = (arr, pt) => arr.push([r(pt[1] * 10), r(pt[0] * 10)]);
function grid(step, la0, la1, fn) {
  for (let la = la0; la <= la1; la += step) {
    const k = step / Math.max(0.25, Math.cos((la * Math.PI) / 180));
    for (let lo = -180; lo < 180; lo += k) fn([lo, la]);
  }
}
// суша в целом реже, Россия и СНГ гуще, чтобы читались как карта
grid(1.5, -58, 80, (pt) => {
  if (geoContains(ru, pt) || cisF.some((c) => geoContains(c, pt))) return;
  if (geoContains(land, pt)) add(out.land, pt);
});
grid(0.62, 38, 82, (pt) => {
  if (geoContains(ru, pt)) add(out.ru, pt);
  else if (cisF.some((c) => geoContains(c, pt))) add(out.cis, pt);
});
writeFileSync('src/data/land.json', JSON.stringify(out));
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])));
