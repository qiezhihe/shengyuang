"use strict";
const tavernAudio = (() => {
  const volumes = {
    tap:.09, back:.23, warn:.27, lever:.38, stop:.24, gear:.25, recruit:.38,
    lift:.18, place:.25, coin:.30, bell:.38, absorb:.30, quest:.34,
    swing:.17, bow:.21, magic:.22, light:.19, hit:.11, block:.23, heal:.25,
    skill:.14, boss:.41, win:.46, loss:.41
  };
  const preference = "abyss.audio.enabled";
  let enabled = runStorage.getItem(preference) !== "off";
  const samples = new Map(), active = new Set(), last = new Map();
  const music = new Audio();
  music.loop = true;
  music.volume = .12;
  let theme, interacted = false;
  function syncMusic() {
    if (!enabled || !interacted || document.hidden) music.pause();
    else if (music.paused) music.play().catch(() => {});
  }
  function setTheme(name) {
    if (theme !== name) {
      theme = name;
      music.src = "assets/music/" + name + ".ogg";
    }
    syncMusic();
  }
  for (const event of ["click", "keydown"]) {
    document.addEventListener(event, () => { interacted = true; syncMusic(); }, true);
  }
  document.addEventListener("visibilitychange", syncMusic);
  function prepare() {
    if (!enabled || samples.size) return;
    for (const name of Object.keys(volumes)) {
      const sample = new Audio("assets/meowa/" + name + ".wav");
      sample.preload = "auto";
      samples.set(name, sample);
    }
  }
  function stop(voice) {
    voice.pause();
    active.delete(voice);
  }
  function play(name, semitones = 0) {
    if (!enabled || document.hidden || !(name in volumes)) return;
    prepare();
    const now = performance.now();
    if (now - (last.get(name) ?? -Infinity) < (name === "hit" ? 110 : 55)) return;
    last.set(name, now);
    if (active.size >= 12) stop(active.values().next().value);
    const sample = samples.get(name);
    const voice = active.has(sample) ? sample.cloneNode() : sample;
    voice.currentTime = 0;
    voice.volume = volumes[name];
    voice.preservesPitch = false;
    voice.playbackRate = 2 ** (semitones / 12);
    active.add(voice);
    voice.onended = () => active.delete(voice);
    voice.play().catch(() => active.delete(voice));
  }
  function button() {
    return '<button type="button" class="audio-toggle" aria-pressed="' + enabled + '" onclick="tavernAudio.toggle()">声音 · ' + (enabled ? '开' : '关') + '</button>';
  }
  function toggle() {
    enabled = !enabled;
    runStorage.setItem(preference, enabled ? "on" : "off");
    syncMusic();
    if (enabled) play("tap");
    else active.forEach(stop);
    document.querySelectorAll(".audio-toggle").forEach(el => {
      el.textContent = "声音 · " + (enabled ? "开" : "关");
      el.setAttribute("aria-pressed", String(enabled));
    });
  }
  document.addEventListener("pointerdown", prepare, {capture:true, once:true});
  document.addEventListener("visibilitychange", () => { if (document.hidden) active.forEach(stop); });
  document.addEventListener("click", event => {
    if (event.target.closest("button:not(.audio-toggle)")) play("tap");
  }, true);
  return {play, button, toggle, setTheme};
})();
