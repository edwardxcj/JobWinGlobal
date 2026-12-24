import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {globeCities, countGlobeJobs} from '../modules/globeCities.js';
import {locateRegion} from '../modules/geolocate.js';
import {nearbyCity} from '../modules/nearby.js';
import {matchesJob, jobCities} from '../modules/live.js';
import {jobCountries} from '../modules/countries.js';

const points = globeCities();
assert(points.length >= 800);
assert(points.filter(p => p.id === 'CN').length >= 370);
for (const key of ['zh', 'en']) {
  assert.equal(new Set(points.map(p => p[key])).size, points.length, key);
}

const world = JSON.parse(readFileSync(new URL('../data/world.json', import.meta.url)));
for (const {id, zh, en, lat, lon} of points) {
  assert.match(en, /[a-zA-Z]/);
  const coords = {latitude:lat, longitude:lon, accuracy:50};
  assert.equal(locateRegion(world, coords)?.id, id, zh);
  assert.equal(nearbyCity(id, coords), zh, en);
  assert(matchesJob({title:'Engineer', location:zh}, {city:zh}), zh);
}
for (const [name, city] of [['Suzhou, Anhui','宿州'], ['Suzhou, Jiangsu','苏州'], ['Tokyo','东京'], ['New York','纽约']]) {
  assert.equal(points.find(p => p.en === name)?.zh, city);
  assert(matchesJob({title:'Engineer', location:name}, {city}));
}
console.log('Validated ' + points.length + ' bilingual city markers against the atlas and job filters.');

const examples = [
  'Shanghai / 上海 / 广州，中国大陆', 'Shanghai / 上海 / 广州，中国大陆',
  'Suzhou, Anhui', 'Suzhou, Jiangsu', 'Taizhou, Zhejiang', 'Taizhou',
  '昆山市', '浦东新区', '石家庄 / 济南市', '马鞍山市', '吉林省', '全国，中国大陆',
  'London, UK / Singapore / Tokyo / Tokyo', 'San Francisco, CA / Seattle, WA',
  'New Taipei City', '臺北', 'São Paulo', 'NYC', 'Bengaluru', 'Remote', '',
].map(location => ({location, title:'Engineer'}));
const grouped = countGlobeJobs(examples);
assert.equal(grouped.cities.get('上海'), 3);
assert.equal(grouped.cities.get('东京'), 1);
assert.equal(grouped.cities.get('台北'), 1);
assert.equal(grouped.cities.get('新北'), 1);
assert.equal(grouped.countries.get('US'), 2);
assert.equal(grouped.countries.get('ZZ'), examples.filter(j => !jobCountries(j).length).length);
assert.deepEqual(countGlobeJobs([]), {countries:new Map(), cities:new Map()});
for (const {zh} of points) {
  const matches = examples.filter(job => matchesJob(job, {city:zh})).length;
  assert.equal(grouped.cities.get(zh) || 0, matches, zh);
}
for (const [id, n] of grouped.countries) {
  if (id !== 'ZZ') assert.equal(n, examples.filter(job => jobCountries(job).includes(id)).length, id);
}
// The same data can be filtered and counted again without retaining previous totals.
const subset = countGlobeJobs(examples.slice(0, 1));
assert.deepEqual(subset.cities, new Map([['上海', 1], ['广州', 1]]));
assert.deepEqual(subset.countries, new Map([['CN', 1]]));
assert.equal(jobCities(examples[0]), jobCities(examples[1]));
console.log('Validated multi-location counts, aliases, repeated and unspecified work locations.');

// Opt in to an exhaustive comparison against the bundled recruitment snapshot.
if (process.argv.includes('--snapshot')) {
  const data = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)));
  const boards = [...data('companies').boards, ...data('regional').boards];
  const jobs = [...Object.values(data('positions').groups), data('tencent'), ...boards.map(b => b.rows)]
    .flatMap(rows => rows.map(([,title,location]) => ({title,location})));
  const locations = new Map();
  for (const job of jobs) {
    locations.set(job.location, (locations.get(job.location) || 0) + 1);
    jobCountries(job); // The normal map has already populated its country index.
  }
  const start = performance.now();
  const counts = countGlobeJobs(jobs);
  const cached = performance.now();
  const repeated = countGlobeJobs(jobs);
  const end = performance.now();
  assert.deepEqual(counts, repeated);
  console.log(jobs.length + ' postings, ' + locations.size + ' distinct locations, ' +
    (cached - start).toFixed(1) + ' ms initial, ' + (end - cached).toFixed(1) + ' ms cached.');
  for (const {zh} of points) {
    let total = 0;
    for (const [location, n] of locations) if (matchesJob({location}, {city:zh})) total += n;
    assert.equal(counts.cities.get(zh) || 0, total, zh);
  }
  console.log('All marker counts match the city filters on this snapshot.');
}
