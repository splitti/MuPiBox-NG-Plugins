const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function element() {
  return {children: [], textContent: '', hidden: false, value: '',
    append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; }, replaceWith() {}, setAttribute() {}};
}

test('books are listed, played and errors are put into words', async () => {
  const nodes = {};
  const played = [];
  let fail = null;
  const context = {
    navigator: {language: 'de'},
    document: {getElementById: id => (nodes[id] ||= element()), createElement: element},
    window: {MuPiBoxSDK: {exit() {}, playback: {transport: async () => {}}, audiobookshelf: {
      books: async () => ({libraries: [{id: 'l', name: 'L'}], library: 'l', total: 1, recent: [], books: [{id: 'b', title: 'Buch', position: 5, duration: 10}]}),
      cover: async () => ({image: 'data:image/jpeg;base64,x'}),
      play: async (id, options) => { if (fail) throw new Error(fail); played.push([id, options.restart]); },
    }}},
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../examples/mupi-hoerbuecher/app.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  const book = nodes.books.children[0];
  await book.onclick();
  assert.deepEqual(played, [['b', false]]);
  assert.equal(nodes.playing.textContent, 'Buch');
  await nodes.again.onclick();
  assert.deepEqual(played[1], ['b', true]);
  fail = 'audiobookshelf:token';
  await book.onclick();
  assert.match(nodes.status.textContent, /abgelaufen/);
});

test('the packaged SDK carries the calls the app makes', async () => {
  const calls = [];
  const context = {navigator: {language: 'de'}, console, addEventListener() {}, setTimeout, clearTimeout};
  context.window = context; context.globalThis = context;
  context.__MUPIBOX_BRIDGE__ = {invoke: async (method, payload) => { calls.push([method, payload]); return {}; }};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../examples/mupi-hoerbuecher/mupibox-sdk.js'), 'utf8'), context);
  await context.MuPiBoxSDK.audiobookshelf.books({page: 0});
  await context.MuPiBoxSDK.audiobookshelf.cover('b1');
  await context.MuPiBoxSDK.audiobookshelf.play('b1', {restart: true});
  await context.MuPiBoxSDK.playback.transport('play_pause');
  assert.deepEqual(calls.map(c => c[0]), ['audiobookshelf.books', 'audiobookshelf.cover', 'audiobookshelf.play', 'playback.transport']);
  await assert.rejects(context.MuPiBoxSDK.audiobookshelf.play('../x'));
});
