import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {locateRegion} from '../modules/geolocate.js';
import {intlCities} from '../modules/intlCities.js';

const world = JSON.parse(readFileSync(new URL('../data/world.json', import.meta.url)));
const names = new Set(), aliases = new Set(), centers = new Set();
for (const [id, rows] of Object.entries(intlCities)) {
  assert.match(id, /^[A-Z]{2}$/);
  assert.notEqual(id, 'CN');
  assert(rows.length, id);
  for (const [name, latitude, longitude, primary, extra = [], radius = 30] of rows) {
    assert.match(name, /^[\p{Script=Han}]+$/u);
    assert(!names.has(name), name);
    names.add(name);
    assert(Array.isArray(extra), name);
    for (const alias of [primary, ...extra]) {
      assert.match(alias, /^[a-z]+(?: [a-z]+)*$/);
      assert(!aliases.has(alias), alias);
      aliases.add(alias);
    }
    const key = [latitude, longitude].join(',');
    assert(!centers.has(key), name);
    centers.add(key);
    assert(Number.isFinite(radius) && radius > 0 && radius <= 30, name);
    const region = locateRegion(world, {latitude, longitude, accuracy:100});
    assert.equal(region?.id, id, name);
  }
}

for (const [id, name, key] of [
  ['US','休斯敦','houston'], ['AU','黄金海岸','gold coast'], ['NZ','奥克兰','auckland'],
  ['TW','新竹','hsinchu'], ['TW','高雄','kaohsiung'], ['JP','横滨','yokohama'],
  ['DE','杜塞尔多夫','dusseldorf'], ['CO','波哥大','bogota'], ['ZA','开普敦','cape town'],
]) assert.equal(intlCities[id].find(row => row[0] === name)?.[3], key, id);

assert(names.size >= 100);
console.log(names.size+' city centers in '+Object.keys(intlCities).length+' regions, '+aliases.size+' unique search keys passed.');
