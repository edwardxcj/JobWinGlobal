// This entry point replaces the full account client only in /portfolio/.
const previewPreferences = { getItem: () => null, setItem: () => {} };
const account = { owner: null };
const state = {
  resumeScope: "guest",
  applicationOwner: "",
  get: (_, fallback) => fallback,
  set: () => false,
  remove: () => false,
};
installLanguage();

async function startPortfolio() {
  const origin = new URLSearchParams(location.search).get("www") === "1"
    ? "https://www.changjianxiong.com" : "https://changjianxiong.com";
  const views = ["#home", "#recruitment", "#recruitment/map"];
  const duration = 6000;
  let index = 0, playing = false, timer, started, remaining = duration;

  // Render the same signed-out header without attaching any login actions.
  document.querySelector(".account-bar").append(
    button("登录", "account-login"),
    button("注册", "primary account-register")
  );
  history.replaceState(null, "", views[index]);
  await init();
  if (!root.querySelector(".home-hero") || window.parent === window) return;

  function sync() {
    const running = playing && !document.hidden;
    document.documentElement.toggleAttribute("data-paused", !running);
    if (timer !== undefined) {
      clearTimeout(timer);
      remaining = Math.max(0, remaining - (performance.now() - started));
      timer = undefined;
    }
    if (!running) return;
    started = performance.now();
    timer = setTimeout(() => {
      timer = undefined;
      index = (index + 1) % views.length;
      history.replaceState(null, "", views[index]);
      navigate(false);
      remaining = duration;
      sync();
    }, remaining);
  }

  window.addEventListener("message", event => {
    if (event.origin !== origin || event.source !== window.parent ||
        event.data?.type !== "preview-playback" || typeof event.data.playing !== "boolean") return;
    playing = event.data.playing;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  sync();
  window.parent.postMessage({ type: "preview-ready", id: "jobwin" }, origin);
}
