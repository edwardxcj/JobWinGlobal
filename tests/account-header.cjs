// Run against the Netlify build or a downloaded production HTML file.
// No browser session, account, email service or external network is involved.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const html = readFileSync(process.argv[2] || 'dist/index.html', 'utf8');

async function check(owner, scenario) {
  const calls = [], errors = [], confirmations = [];
  const w = new JSDOM(html, {
    url: 'https://www.jobwinglobal.com/#home',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(w) {
      w.localStorage.setItem('jw-ui-language', 'zh-CN');
      w.addEventListener('error', event => errors.push(event.error));
      w.fetch = async path => {
        calls.push(path);
        assert.equal(path, '/api/me');
        return Response.json({ owner, name: owner, data: {}, rev: 0, configured: true, verified: !!owner });
      };
      w.scrollTo = w.HTMLElement.prototype.scrollIntoView = () => {};
      w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
      w.HTMLDialogElement.prototype.close = function () {
        this.open = false;
        this.dispatchEvent(new w.Event('close'));
      };
      w.confirm = message => { confirmations.push(message); return false; };
    },
  }).window;
  const q = selector => w.document.querySelector(selector);
  async function until(condition) {
    for (let i = 0; i < 100; i++) {
      if (errors.length) throw errors[0];
      if (condition()) return;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert.fail('Timed out waiting for ' + condition);
  }
  try {
    await until(() => q('.home-hero'));
    assert.equal(w.document.querySelectorAll('.account-bar').length, 1);
    const actions = q('.header-inner .account-bar');
    assert(actions, 'Account actions must live in the main header');
    const progress = q('.header-inner .progress-link');
    assert.equal(progress.getAttribute('href'), '#progress');
    const buttons = Array.from(actions.querySelectorAll('button'));
    const label = b => (b.getAttribute('aria-label') || b.textContent).trim();
    const button = name => buttons.find(b => label(b) === name);
    for (const b of buttons) assert.equal(b.type, 'button');
    await scenario({ w, q, progress, button, labels: buttons.map(label), until, confirmations });
    assert.deepEqual(calls, ['/api/me']);
    assert.deepEqual(errors, []);
  } finally {
    w.close();
  }
}

async function guest({ w, q, progress, button, labels, until }) {
  assert.deepEqual(labels.sort(), ['登录', '注册'].sort());
  const panel = () => q('dialog[open]');
  function expectForm(mode) {
    assert.equal(w.document.querySelectorAll('dialog[open]').length, 1);
    const el = panel();
    assert(w.document.getElementById(el.getAttribute('aria-labelledby'))?.textContent.trim());
    const fields = el.querySelector('form').elements;
    const login = mode === 'login';
    assert.equal(fields.password.type, 'password');
    assert.equal(fields.password.autocomplete, login ? 'current-password' : 'new-password');
    assert.equal(!!fields.repeat, !login);
    const passwords = login ? [fields.password] : [fields.password, fields.repeat];
    const reveals = [...el.querySelectorAll('.access-reveal')];
    assert.equal(reveals.length, passwords.length);
    for (const input of passwords) {
      assert(input.id);
      assert.equal(w.document.getElementById(input.id), input);
      const toggle = reveals.find(b => b.getAttribute('aria-controls') === input.id);
      assert(toggle && toggle.type === 'button', 'Password visibility must not submit the form');
      assert(toggle.getAttribute('aria-label')?.trim() || toggle.textContent.trim());
      input.value = 'mock-password';
      toggle.click();
      assert.equal(input.type, 'text');
      assert(passwords.every(p => p === input || p.type === 'password'));
      toggle.click();
      assert(passwords.every(p => p.type === 'password'));
      assert.equal(input.value, 'mock-password');
      input.value = '';
    }
    if (mode === 'reset') {
      assert.equal(fields.email.type, 'email');
      assert.equal(fields.code.autocomplete, 'one-time-code');
      assert(el.querySelector('.request'));
    } else {
      assert.equal(fields.username.autocomplete, 'username');
      assert.equal(!!el.querySelector('.forgot'), login);
    }
    return fields;
  }
  async function close() {
    panel().querySelector('button[aria-label="关闭"]').click();
    await until(() => !q('dialog'));
  }
  button('登录').click();
  const login = expectForm('login');
  login.username.value = 'sample-user';
  panel().querySelector('.forgot').click();
  expectForm('reset');
  panel().querySelector('.switch-account').click();
  assert.equal(expectForm('login').username.value, 'sample-user');
  panel().querySelector('.switch-account').click();
  assert.equal(expectForm('register').username.value, 'sample-user');
  await close();
  button('注册').click();
  expectForm('register');
  panel().querySelector('.switch-account').click();
  expectForm('login');
  await close();
  progress.click();
  await until(panel);
  expectForm('login');
  assert(!q('.progress-grid'));
  await close();
  await until(() => w.location.hash === '#home' && q('.home-hero'));
  assert(!q('.progress-grid'));
  const html=w.document.documentElement;
  assert.equal(q('meta[name="theme-color"]').content,'#f6f8fc');
  assert(!q('#np-tone'));
  assert(q('.home-hero img.art').src.startsWith('data:image/svg+xml'));
  q('.quick[href="#recruitment"]').click();
  await until(()=>q('.atlas-hero .nj-to-map') && !q('.nj'));
  q('.nj-to-map').click();
  await until(()=>w.location.hash==='#recruitment/map' && q('.nj .nwm-pin'));
  q('.nj .nwm-pin[data-port="2"]').click();
  await until(()=>q('.nj-card') && decodeURIComponent(w.location.hash)==='#recruitment/city/上海');
  assert.match(q('.nj-tag').textContent,/上海/);
  const search=q('.nj-search input');
  search.value='腾讯';
  search.dispatchEvent(new w.Event('input'));
  await until(()=>w.history.state?.jwJobs?.filters.keyword==='腾讯');
  progress.click();
  await until(panel);
  await close();
  assert.equal(q('.nj-search input'),search);
  assert.equal(search.value,'腾讯');
  const cityURL=w.location.hash;
  q('.nj-foot button').click();
  await until(()=>w.location.hash==='#recruitment/matches' && !q('.nj'));
  assert.match(w.document.title,/匹配职位/);
  q('#jw-language').click();
  await until(()=>w.document.title.includes('Job matches'));
  q('#jw-language').click();
  await until(()=>w.document.title.includes('匹配职位'));
  w.history.back();
  await until(()=>w.location.hash===cityURL && q('.nj-search input'));
  assert.equal(q('.nj-search input').value,'腾讯');
  assert.match(q('.nj-tag').textContent,/上海/);
  w.history.forward();
  await until(()=>w.location.hash==='#recruitment/matches' && !q('.nj'));
  q('.nj-to-map').click();
  await until(()=>q('.nj-search input'));
  assert.equal(q('.nj-search input').value,'腾讯');
  w.location.hash='#interviews';
  await until(()=>html.dataset.view==='interviews' && q('.path-card'));
  q('.path-card[href="#foreign"]').click();
  await until(()=>html.dataset.view==='foreign');
  assert(q('.site-nav [data-route=foreign][aria-current=page]'));
  assert(!q('#np-tone'));
  w.location.hash='#resume/target';
  await until(()=>w.location.hash==='#resume' && q('#jw-resume-text'));
  q('.brand').click();
  await until(()=>w.location.hash==='#home' && q('.home-hero'));
}

async function signedIn({ q, progress, button, labels, until, confirmations }) {
  assert.deepEqual(labels, ['退出登录']);
  progress.click();
  await until(() => q('.progress-grid'));
  assert(!q('dialog[open]'));
  button('退出登录').click();
  assert.equal(confirmations.length, 1);
  assert(q('.progress-grid') && !button('退出登录').disabled);
}

(async () => {
  await check(null, guest);
  await check('mock-owner', signedIn);
  console.log('Account header passed for guest and signed-in states, auth dialogs and progress access.');
})().catch(error => { console.error(error); process.exitCode = 1; });
