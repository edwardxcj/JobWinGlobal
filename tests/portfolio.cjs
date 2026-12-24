// Run after python3 netlify_build.py. No live account or network required.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { JSDOM } = require("jsdom");

const apex = "https://changjianxiong.com";
const www = "https://www.changjianxiong.com";
const headers = readFileSync("dist/_headers", "utf8");
const policy = path => headers.split(/\n(?=\/)/).find(block => block.startsWith(path + "\n"));
assert.doesNotMatch(policy("/*"), /X-Frame-Options|frame-ancestors/);
for (const path of ["/", "/index", "/index.html"]) {
  assert.match(policy(path), /X-Frame-Options: DENY/);
  assert.match(policy(path), /frame-ancestors 'none'/);
}
for (const path of ["/portfolio", "/portfolio/*"]) {
  assert.doesNotMatch(policy(path), /X-Frame-Options/);
  assert.ok(policy(path).includes("frame-ancestors " + apex + " " + www + ";"));
  assert.match(policy(path), /connect-src 'none'/);
}

const html = readFileSync("dist/portfolio/index.html", "utf8");
assert.doesNotMatch(html, /startAccount\(|localStorage|sessionStorage/);
async function verify(origin, query) {
  const messages = [], errors = [];
  const parent = { postMessage: (data, destination) => messages.push([data.type, data.id, destination]) };
  const { window: w } = new JSDOM(html, {
    url: "https://www.jobwinglobal.com/portfolio/" + query + "#progress",
    runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse(win) {
      Object.defineProperty(win, "parent", { value: parent });
      win.localStorage.setItem("jw-ui-language", "zh-CN");
      win.localStorage.setItem("jw-ui-theme", "dark");
      win.addEventListener("error", e => errors.push(String(e.error)));
      win.fetch = url => { errors.push(String(url)); throw Error("No network"); };
    },
  });
  const q = selector => w.document.querySelector(selector);
  const send = (playing, sender = parent, from = origin) => w.dispatchEvent(
    new w.MessageEvent("message", { source: sender, origin: from, data: { type: "preview-playback", playing } })
  );
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  try {
    await wait(100);
    assert.deepEqual(messages, [["preview-ready", "jobwin", origin]]);
    assert.ok(q("body[inert] .home-hero"));
    assert.match(q(".home-hero").textContent, /Interview with confidence/);
    assert.equal(w.location.hash, "#home");
    assert.equal(w.document.documentElement.dataset.theme, "light");
    send(true, parent, "https://other.example");
    send(true, parent, origin === apex ? www : apex);
    send(true, w);
    send("true");
    assert.ok(q("html[data-paused]"));
    send(true);
    assert.equal(q("html[data-paused]"), null);
    await wait(6250);
    assert.equal(w.location.hash, "#recruitment");
    assert.ok(q(".atlas-hero") && q(".live-row"));
    send(false);
    await wait(6250);
    assert.equal(w.location.hash, "#recruitment");
    send(true);
    await wait(6200);
    assert.equal(w.location.hash, "#recruitment/map");
    assert.ok(q(".nj .jg-earth"));
    await wait(6250);
    assert.equal(w.location.hash, "#home");
    assert.equal(w.history.length, 1);
    assert.equal(w.localStorage.getItem("jw-ui-language"), "zh-CN");
    assert.equal(w.localStorage.getItem("jw-ui-theme"), "dark");
    assert.deepEqual(errors, []);
    console.log("Portfolio headers, guest rendering, playback and origin checks passed for", origin);
  } finally { w.close(); }
}
Promise.all([verify(apex, ""), verify(www, "?www=1")])
  .catch(error => { console.error(error); process.exitCode = 1; });
