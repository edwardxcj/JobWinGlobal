// Run locally with node tests/geolocate.mjs. All locations below are fixtures.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {locateRegion} from '../modules/geolocate.js';

const world = JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const find = (latitude, longitude, accuracy=45) =>
  locateRegion(world,{latitude,longitude,accuracy});
const cities = [
  ['CN',39.9042,116.4074],['CN',31.2304,121.4737],['CN',22.5431,114.0579],
  ['CN',22.2707,113.5767],['HK',22.3193,114.1694],['HK',22.281,114.157],
  ['HK',22.308,113.9185],['MO',22.1987,113.5439],['MO',22.1543,113.56],
  ['TW',25.033,121.5654],['SG',1.3521,103.8198],['SG',1.3644,103.9915],
  ['MY',1.4927,103.7414],['JP',35.6762,139.6503],['KR',37.5665,126.978],
  ['AU',-33.8688,151.2093],['AU',-37.8136,144.9631],['NZ',-36.8485,174.7633],
  ['US',40.7128,-74.006],['US',37.7749,-122.4194],['CA',49.2827,-123.1207],
  ['US',21.3099,-157.8581],['BR',-22.9068,-43.1729],['ZA',-33.9249,18.4241],
  ['GB',51.5074,-0.1278],['FR',48.8566,2.3522],['MC',43.7384,7.4246],
  ['CH',46.2044,6.1432],['AE',25.2048,55.2708],['WS',-13.8333,-171.75],
  ['FJ',-16.8,179.99],['FJ',-16.8,-179.98]
];
for (const [id,lat,lon] of cities) {
  const match = find(lat,lon);
  assert.equal(match?.id,id,lat+', '+lon);
  assert(match.x>=0 && match.x<=1000 && match.y>=0 && match.y<=490);
  assert.deepEqual(Object.keys(match).sort(),['id','x','y']);
}
// Device markers use projected coordinates, not the center of the country.
const sydney = find(-33.8688,151.2093);
assert(Math.abs(sydney.x-865.22)<0.01 && Math.abs(sydney.y-389.56)<0.01);
assert(Math.abs(find(-16.8,179.99).x-find(-16.8,-179.98).x)<0.1);

// Do not snap open water, very coarse fixes, or ambiguous borders to a country.
for (const input of [[0,0],[0,-168.50005],[-40,-130],[51.5,-.12,25001],
  [22.5431,114.0579,5000],[22.1987,113.5439,3000],[46.2044,6.1432,6000],
  [91,0],[0,-181],[NaN,0],['39',116],[30,116,Infinity],[30,116,-1],[30,116,null]]) {
  assert.equal(find(...input),null,JSON.stringify(input));
}
assert.equal(locateRegion(world,null),null);
assert.equal(locateRegion(world,{latitude:39,longitude:116}),null);
assert.equal(locateRegion([],{latitude:39,longitude:116,accuracy:50}),null);
const zero = {latitude:0,longitude:11.5,accuracy:10};
const island={id:'AA',d:'M490,275L498,275L498,283L490,283Z'};
const hole={...island,d:island.d+'M493,278L495,278L495,280L493,280Z'};
assert.deepEqual(locateRegion([island],zero),{id:'AA',x:494,y:279});
assert.equal(locateRegion([hole],zero),null);
assert.equal(locateRegion([island,{...island,id:'BB'}],zero),null);
console.log(cities.length+' mapped coordinates, coastlines, islands, projection, ambiguity and invalid fixes passed.');
