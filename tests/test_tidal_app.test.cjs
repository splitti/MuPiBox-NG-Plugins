const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const app = path.join(__dirname, '../examples/mupi-tidal');
function element() {
  return {children: [], textContent: '', hidden: false,
    append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; }, replaceWith() {}};
}
const settle = () => new Promise(resolve => setImmediate(resolve));

test('tiles open folders, titles stay in their album, errors are put into words', async () => {
  const nodes = {};
  const calls = [];
  let fail = null;
  const items = {
    tiles: [{type: 'album', id: '11', title: 'Album'}, {type: 'track', id: '7', title: 'Single'}],
    album: [{type: 'track', id: '102', title: 'Zwei'}],
  };
  const context = {
    navigator: {language: 'de'},
    document: {getElementById: id => (nodes[id] ||= element()), createElement: element},
    window: {MuPiBoxSDK: {exit() {}, playback: {transport: async () => {}}, tidal: {
      tiles: async () => ({items: items.tiles}),
      browse: async () => ({items: items.album}),
      cover: async () => ({image: 'data:image/jpeg;base64,x'}),
      play: async (type, id, parent) => { if (fail) throw new Error(fail); calls.push([type, id, parent]); },
    }}},
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(app, 'app.js'), 'utf8'), context);
  await settle();
  const [album, single] = nodes.items.children;
  assert.equal(nodes.back.hidden, true);
  await single.onclick();
  assert.deepEqual(calls.pop(), ['track', '7', undefined]);
  album.onclick();
  await settle();
  assert.equal(nodes.title.textContent, 'Album');
  assert.equal(nodes.all.hidden, false);
  await nodes.items.children[0].onclick();
  assert.deepEqual(calls.pop(), ['track', '102', 'album:11']);
  await nodes.all.onclick();
  assert.deepEqual(calls.pop(), ['album', '11', undefined]);
  fail = 'tidal:locked';
  await nodes.all.onclick();
  assert.match(nodes.status.textContent, /Eltern/);
  nodes.back.onclick();
  await settle();
  assert.equal(nodes.items.children.length, 2);
});

test('the packaged SDK sends only well-formed references', async () => {
  const calls = [];
  const context = {navigator: {language: 'de'}, console, addEventListener() {}, setTimeout, clearTimeout};
  context.window = context; context.globalThis = context;
  context.__MUPIBOX_BRIDGE__ = {invoke: async (method, payload) => { calls.push([method, payload]); return {}; }};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(app, 'mupibox-sdk.js'), 'utf8'), context);
  const tidal = context.MuPiBoxSDK.tidal;
  await tidal.tiles();
  await tidal.browse('album', '11');
  await tidal.cover('playlist', 'ab-1');
  await tidal.play('track', '102', 'album:11');
  assert.deepEqual(calls.map(c => c[0]), ['tidal.tiles', 'tidal.browse', 'tidal.cover', 'tidal.play']);
  for (const wrong of [() => tidal.play('track', '../x'), () => tidal.browse('search', 'x'), () => tidal.play('track', '1', 'artist:1')]) {
    await assert.rejects(wrong());
  }
});
