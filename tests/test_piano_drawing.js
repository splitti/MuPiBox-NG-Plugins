'use strict';
// The piano may only draw while something moves. A permanent loop keeps a
// Raspberry Pi busy and warm although the picture never changes.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '../examples/mupi-klavier/');
async function start(stored = {}) {
  const elements = new Map(), images = [], frames = [], listeners = {}, events = {}, played = [];
  let draws = 0, now = 1000;
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      id, value: {song: '0', mode: 'free', tempo: '80', volume: '70', instrument: 'piano'}[id], options: [],
      style: {}, classList: {toggle() {}, add() {}, remove() {}}, clientWidth: 800, clientHeight: 190,
      append() {}, setAttribute() {}, focus() {},
      getContext: () => new Proxy({}, {
        get: (_, name) => name === 'clearRect' ? () => { draws++; } : () => ({addColorStop() {}}), set: () => true
      })
    });
    return elements.get(id);
  };
  const context = {
    MuPiBoxSDK: {
      audio: {playNote: async note => { played.push(note); }}, exit() {},
      storage: {get: async key => stored[key] ?? null, set: async () => {}}, on: (name, f) => { events[name] = f; }
    },
    ResizeObserver: class { constructor(f) { this.f = f; } observe(e) { assert.equal(e.id, 'score'); listeners.resize = this.f; } },
    console, setTimeout: () => 0, performance: {now: () => now},
    Image: class { constructor() { images.push(this); } },
    document: {
      hidden: false, getElementById: element, addEventListener: (name, f) => { listeners[name] = f; },
      createElement: () => ({style: {}, classList: {toggle() {}, add() {}, remove() {}}, setAttribute() {}, focus() {}})
    },
    requestAnimationFrame: f => frames.push(f)
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(root + 'music.js', 'utf8'), context);
  vm.runInContext(fs.readFileSync(root + 'app.js', 'utf8'), context);
  const settle = async () => { for (let i = 0; i < 20; i++) await null; };
  await settle();
  // Runs up to so many screen refreshes and reports how many were requested.
  const run = async (count, step = 16) => {
    let used = 0;
    draws = 0;
    while (used < count && frames.length) {
      const due = frames.splice(0);
      now += step;
      for (const f of due) f(now);
      assert(frames.length <= 1, 'more than one refresh requested');
      used++;
      await settle();
    }
    return {used, draws};
  };
  const choose = (id, value) => { element(id).value = value; element(id).onchange(); };
  return {element, images, listeners, events, played, run, choose, settle, context,
    press: async note => { await vm.runInContext(`press('${note}')`, context); await settle(); },
    index: () => vm.runInContext('index', context), progress: () => vm.runInContext('progress', context)};
}
test('a picture at rest is drawn once', async () => {
  for (const mode of ['free', 'staff']) {
    const app = await start({progress: {song: 0, index: 3, mode}});
    assert.deepEqual(await app.run(600), {used: 1, draws: 1}, mode);
  }
});
test('every change is drawn', async () => {
  const app = await start({progress: {song: 0, index: 0, mode: 'staff'}});
  await app.run(10);
  const once = {used: 1, draws: 1};
  await app.press('C4');
  assert.equal(app.index(), 1);
  assert.deepEqual(await app.run(10), once, 'right key');
  app.choose('mode', 'free');
  assert.deepEqual(await app.run(10), once, 'view');
  app.choose('song', '1');
  assert.deepEqual(await app.run(10), once, 'song');
  app.element('reset').onclick();
  assert.deepEqual(await app.run(10), once, 'restart');
  app.images[0].onload();
  assert.deepEqual(await app.run(10), once, 'clef loaded');
  app.listeners.resize();
  assert.deepEqual(await app.run(10), once, 'new size');
});
test('a wrong key draws nothing', async () => {
  const app = await start({progress: {song: 0, index: 0, mode: 'staff'}});
  await app.run(10);
  await app.press('C5');
  assert.deepEqual(await app.run(10), {used: 0, draws: 0});
});
test('a falling note moves until it lands and again after the next key', async () => {
  const app = await start({progress: {song: 0, index: 0, mode: 'fall'}});
  for (let i = 0; i < 2; i++) {
    const {used, draws} = await app.run(2000);
    assert(used > 40 && used < 200, String(used));
    assert.equal(draws, used);
    await app.press(['C4', 'D4'][i]);
    assert.equal(app.index(), i + 1);
    await app.run(1, 5000); // the time spent at rest is not part of the fall
    assert.equal(app.progress(), 0);
  }
});
test('the demo keeps its tempo and draws the staff once per note', async () => {
  const app = await start({progress: {song: 0, index: 0, mode: 'staff'}});
  await app.run(10);
  app.element('demo').onclick();
  const music = app.context.PianoMusic.songs[0];
  const {used, draws} = await app.run(20000);
  assert.deepEqual(app.played, Array.from(music.notes));
  assert(draws <= music.notes.length + 2, String(draws));
  const wanted = music.beats.reduce((sum, beat) => sum + beat, 0) * 60000 / 80 / 16;
  assert(Math.abs(used - wanted) < wanted * .05, used + ' instead of ' + wanted);
  assert.deepEqual(await app.run(100), {used: 0, draws: 0}, 'after the end');
});
test('pause and resume', async () => {
  const app = await start({progress: {song: 0, index: 0, mode: 'fall'}});
  await app.run(5);
  app.events['lifecycle.pause']();
  assert((await app.run(100)).used <= 1);
  app.events['lifecycle.resume']();
  assert((await app.run(2000)).used > 40);
  app.context.document.hidden = true;
  app.listeners.visibilitychange();
  assert((await app.run(100)).used <= 1);
});
