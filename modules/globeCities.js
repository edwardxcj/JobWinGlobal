import { mainlandCities } from './mainland.js';
import { nearbyCenters } from './nearby.js';
import { localeJobs } from './localeJobs.js';
import { jobCountries } from './countries.js';
import { jobCities } from './live.js';

// Use the same public reference points and city keys as the location filters.
// These are search anchors, never inferred office or visitor coordinates.
export function globeCities() {
  const seen = new Set(), ambiguous = new Set();
  for (const [zh] of mainlandCities) {
    const name = localeJobs[zh];
    if (seen.has(name)) ambiguous.add(name);
    seen.add(name);
  }
  const points = mainlandCities.map(([zh,,province,lat,lon]) => {
    const name = localeJobs[zh];
    const en = ambiguous.has(name) ? name + ', ' + localeJobs[province] : name;
    return {id:'CN', zh, en, lon, lat};
  });
  // nearbyCenters already includes the extended international city list.
  for (const [id, rows] of Object.entries(nearbyCenters)) {
    for (const [zh, lat, lon] of rows) points.push({id, zh, en:localeJobs[zh], lon, lat});
  }
  return points;
}

// One posting can be available in several cities and countries. Count each
// actual match, never infer a city from a country or the company's headquarters.
export function countGlobeJobs(jobs) {
  const countries = new Map(), cities = new Map();
  for (const job of jobs) {
    const ids = jobCountries(job);
    for (const id of ids.length ? ids : ['ZZ']) countries.set(id, (countries.get(id) || 0) + 1);
    for (const zh of jobCities(job)) cities.set(zh, (cities.get(zh) || 0) + 1);
  }
  return {countries, cities};
}
