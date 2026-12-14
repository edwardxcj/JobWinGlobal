// Node.js 22.7+，node tests/live.mjs。使用内存合成数据，测试不会向外发送请求。
import assert from 'node:assert/strict';
import {jobBoards, fetchBoard, matchesJob} from '../modules/live.js';

const original = {fetch, setTimeout, clearTimeout};
const board = jobBoards.find(b => b.token === 'xpengmotors');
const sample = (id, options = {}) => ({
  id, internal_job_id: id + 1, title: 'Example Researcher', location: {name: 'Test City'},
  absolute_url: board.url + '/jobs/' + id, first_published: '2021-09-12T00:00:00Z',
  updated_at: '2021-09-17T01:20:10-04:00', ...options,
});
const fakeResponse = payload => ({ok: true, json: async () => payload});
const match = (location, filters, title = '', mode = '') => matchesJob({title, location, mode, company: '示例 Example'}, filters);

try {
  assert.ok(jobBoards.some(b => b.market === 'chinese'));
  assert.ok(jobBoards.some(b => b.market === 'foreign'));
  assert.ok(jobBoards.every(b => ['chinese', 'foreign'].includes(b.market)));
  assert.equal(new Set(jobBoards.map(b => b.token)).size, jobBoards.length);
  // 每个站点都应接受自己模板生成的职位链接，并拦截伪造域名和错误的职位编号。
  for (const b of jobBoards) {
    assert.match(b.token, /^[a-z0-9_-]+$/i);
    if(b.token==='tencent'){
      global.fetch=async url=>{assert.equal(url,'/jobs/tencent/list');return fakeResponse({jobs:[{id:'2109837871568564224',title:'开发',location:'广州，中国大陆'}]})};
      assert.equal((await fetchBoard(b))[0].url,'https://careers.tencent.com/jobdesc.html?postId=2109837871568564224');
      continue;
    }
    assert.match(b.url, /^https:\/\/job-boards\.(?:eu\.)?greenhouse\.io\/[a-z0-9_-]+$/i);
    assert.equal(new URL(b.url).pathname, '/' + b.token);
    assert.ok(b.postingTemplate.includes('{id}'));
    const post = n => b.postingTemplate.replaceAll('{id}', String(n));
    const forged = new URL(post(3));
    assert.equal(forged.protocol,'https:');
    forged.hostname += '.example.invalid';
    let called;
    globalThis.fetch = async url => {
      called = url;
      return fakeResponse({jobs:[
        sample(1, {absolute_url: post(1)}),
        sample(2, {absolute_url: post(77)}),
        sample(3, {absolute_url: forged.href}),
      ]});
    };
    const records = await fetchBoard({...b, postingTemplate:'https://example.invalid/{id}'});
    assert.equal(called, 'https://boards-api.greenhouse.io/v1/boards/' + b.token + '/jobs');
    assert.deepEqual(records.map(job => job.url),[post(1)],b.token);
  }
  let calls = 0;
  globalThis.fetch = async (url, init) => {
    calls++;
    assert.equal(url, 'https://boards-api.greenhouse.io/v1/boards/' + board.token + '/jobs');
    assert.equal(init.method, 'GET');
    assert.equal(init.credentials, 'omit');
    assert.equal(init.cache, 'no-store');
    assert.equal(init.referrerPolicy, 'no-referrer');
    assert.equal(init.redirect, 'error');
    assert.ok(init.signal instanceof AbortSignal);
    return fakeResponse({jobs: [
      null, {}, sample(0), sample(1), sample(1),
      sample(2, {title: '  '}), sample(3, {location: null}), sample(4, {absolute_url: 'javascript:void(0)'}),
      sample(5, {absolute_url: jobBoards[1].url + '/jobs/5'}),
      sample(6, {absolute_url: 'https://job-boards.greenhouse.io.example.invalid/' + board.token + '/jobs/6'}),
      sample(7, {absolute_url: board.url + '/jobs/77'}),
      sample(8, {published: false}), sample(9, {status: 'closed'}), sample(10, {first_published: null}),
      sample(11, {first_published: '2999-01-01T00:00:00Z'}), sample(12, {application_deadline: '2022-01-01T00:00:00Z'}),
      sample(13, {internal_job_id: null}), sample(14, {title: 'Expression of interest'}),
      sample(15, {title: 'Test position (remote)', updated_at: 'invalid'}),
      sample(16, {location: {name: 'Remote-Friendly'}}),
      sample(17, {location: {name: 'Test City - Remote; Another City - Onsite'}}),
      sample(18, {metadata: [{name: 'Location Type', value: 'On-Site'}]}),
      sample(19, {metadata: [{name: 'Workplace Type', value: 'Hybrid (Travel Required)'}]}),
      sample(20, {metadata: [{name: 'Short Description', value: 'Remote'}], updated_at: '2023-02-29T01:00:00Z'}),
    ]});
  };
  await assert.rejects(fetchBoard({token: '../unknown'}), /不支持/);
  const aborted = new AbortController();
  aborted.abort();
  await assert.rejects(fetchBoard(board, aborted.signal), /取消/);
  assert.equal(calls, 0);
  const jobs = await fetchBoard({...board, name: 'forged', url: 'https://example.invalid'});
  assert.equal(calls, 1);
  assert.equal(jobs.length, 7);
  assert.deepEqual(jobs[0], {
    id: board.token + '-1', title: 'Example Researcher', company: board.name, token: board.token,
    location: 'Test City', url: board.url + '/jobs/1', updatedAt: sample(1).updated_at, mode: '',
  });
  assert.deepEqual(jobs.map(j => j.mode), ['', 'remote', '', '', 'onsite', 'hybrid', '']);
  assert.equal(jobs[1].updatedAt, '');
  assert.equal(jobs.at(-1).updatedAt, '');
  globalThis.fetch = async () => fakeResponse({jobs: []});
  assert.deepEqual(await fetchBoard(board), []);
  globalThis.fetch = async () => fakeResponse({error: true});
  await assert.rejects(fetchBoard(board), /格式异常/);
  globalThis.fetch = async () => ({ok: false, status: 429});
  await assert.rejects(fetchBoard(board), /频繁/);
  globalThis.fetch = async () => {throw new Error('Network error');};
  await assert.rejects(fetchBoard(board), /无法连接/);
  globalThis.fetch = (_, {signal}) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('Aborted')), {once: true});
  });
  const running = new AbortController();
  const request = fetchBoard(board, running.signal);
  running.abort();
  await assert.rejects(request, /取消/);
  globalThis.setTimeout = (callback, ms) => {
    assert.equal(ms, 12000);
    return original.setTimeout(callback, 0);
  };
  await assert.rejects(fetchBoard(board), /超时/);
} finally {
  Object.assign(globalThis, original);
}

assert.ok(match('Shanghai, CH', {region: '中国大陆', city: '上海', role: '产品', keyword: '产品经理 示例'}, 'Test Product Manager'));
assert.ok(!match('Shanghai, CH', {region: '瑞士'}));
assert.ok(match('Beijing, CH', {region: '大陆', city: '北京'}));
assert.ok(match('Zürich, CH', {region: '瑞士', city: 'Zurich'}));
assert.ok(!match('Hong Kong, China', {region: '中国大陆'}));
assert.ok(match('Shenzhen, China', {city: '深圳市', keyword: '销售 深圳'}, 'Test Account Executive'));
assert.ok(match('Shanghai Office', {region: '中国大陆', city: '上海'}));
assert.ok(match("Xi’an", {city: '西安'}));
assert.ok(match('Sydney, Australia', {region: '澳大利亚', city: '悉尼'}));
assert.ok(!match('Sydney, Australia', {region: '美国'}));
assert.ok(match('Remote, United Kingdom', {region: '英国', city: 'remote'}, '', 'remote'));
assert.ok(!match('Remote, United Kingdom', {city: 'remote'}, '', ''));
assert.ok(!match('Remote', {region: '海外'}, '', 'remote'));
assert.ok(match('London, UK', {city: 'overseas'}));
assert.ok(match('Montréal, Canada', {city: 'Montreal', region: '加拿大'}));
assert.ok(match('Remote - Poland', {region: '欧洲经济区'}));
assert.ok(!match('London, UK', {region: '欧洲经济区'}));
assert.ok(match('New York City, NY | London, UK', {city: '纽约', region: '美国', role: '技术', keyword: '高级后端工程师'}, 'Senior Backend Engineer (Example)'));
assert.ok(match('São Paulo, Brazil', {city: 'other', otherCity: 'sao paulo'}));
assert.ok(match('Test City', {city: 'Test City', role: '数据', keyword: '数据分析师'}, 'Test Data Analyst'));
assert.ok(!match('Test City', {role: '财务会计'}, 'Test Account Executive'));
assert.ok(!match('Test City', {mode: 'onsite'}, 'Test Engineer'));
assert.ok(match('Test City', {region: '不限地区', city: '不限城市', role: '不限岗位', mode: '不限方式'}));
console.log('职位来源、链接校验、异常、超时、取消、地区和中英筛选测试通过');
