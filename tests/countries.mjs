import assert from 'node:assert/strict';
import {jobCountries} from '../modules/countries.js';

const cases = [
  ['内蒙古自治区，中国大陆', 'CN'],
  ['吉林省延边朝鲜族自治州，中国大陆', 'CN'],
  ['青海省海西蒙古族藏族自治州，中国大陆', 'CN'],
  ['新疆巴音郭楞蒙古自治州，中国大陆', 'CN'],
  ['Inner Mongolia, China', 'CN'],
  ['蒙古国', 'MN'],
  ['上海，深圳，中国', 'CN'],
  ['深圳市/北京', 'CN'],
  ['Beijing, CH', 'CN'],
  ['Shanghai Office', 'CN'],
  ['Zürich, CH', 'CH'],
  ['Hong Kong, China', 'HK'],
  ['中国香港', 'HK'],
  ['台湾，中国', 'TW'],
  ['中国台湾 中国香港 中国大陆', 'TW HK CN'],
  ['Hong Kong/ Shanghai/ Sydney', 'HK CN AU'],
  ['日本，東京', 'JP'],
  ['Taipei, Taiwan', 'TW'],
  ['Singapore-Guoco Midtown', 'SG'],
  ['US / Canada', 'US CA'],
  ['San Francisco, CA, United States | Seattle, WA', 'US'],
  ['Portland, OR', 'US'],
  ['London ON', 'CA'],
  ['Cambridge, MA', 'US'],
  ['Dublin, CA', 'US'],
  ['Dublin, IE', 'IE'],
  ['Cambridge, England', 'GB'],
  ['Toronto, ON, CA', 'CA'],
  ['Sydney, New South Wales, Australia', 'AU'],
  ['Melbourne FL', 'US'],
  ['Perth, WA', 'AU'],
  ['Vancouver, WA', 'US'],
  ['Vancouver, BC', 'CA'],
  ['San Jose, Costa Rica', 'CR'],
  ['München，Deutschland', 'DE'],
  ['London, Paris, Singapore', 'GB FR SG'],
  ['Paris, TX', 'US'],
  ['São Paulo, Brazil', 'BR'],
  ['Belo Horizonte / MG / Brazil', 'BR'],
  ['Bogota D.C. / DC / Colombia', 'CO'],
  ['Remote, United States; Remote, Canada', 'US CA'],
  ['Washington, D.C.', 'US'],
  ['US and Canada', 'US CA'],
  ['NYC, SSF, SEA, Chicago, Toronto, US-Remote', 'US CA'],
  ['Pune & Kuala Lumpur', 'IN MY'],
  ['Republic of Korea', 'KR'],
  ['Remote - KSA', 'SA'],
  ['King Abdullah Economic City, 02', 'SA'],
  ['Bosnia and Herzegovina', 'BA'],
  ['Côte d’Ivoire', 'CI'],
  ['Cape Town, WC, South Africa', 'ZA'],
  ...['Home based - APAC','Bangkok, Malaysia','Remote - Georgia','CA','N/A',
    'Remote (North America)','EMEA','Europe','Latin America','In Office',
    'Worldwide, excluding US','', 'A'.repeat(8193), 42, null, undefined].map(place=>[place,''])
];

for (const [location, codes] of cases) {
  const expected = codes ? codes.split(' ') : [];
  const result = jobCountries({location, title:'Singapore', company:'Germany', mode:'France'});
  assert.deepEqual(result, expected, String(location).slice(0,100));
  assert.deepEqual(jobCountries({location}), expected);
}
assert.deepEqual(jobCountries(null), []);
assert.throws(()=>jobCountries({location:'US and Canada'}).push('JP'), TypeError);
assert.deepEqual(jobCountries({location:'US and Canada'}), ['US','CA']);
console.log('Country matching passed for', cases.length, 'location inputs.');
