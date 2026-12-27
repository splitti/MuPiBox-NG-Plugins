'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

function element(tag) {
  const e = {tag, children: [], style: {}, textContent: '', className: '', value: '',
    append(...c) { e.children.push(...c); }, replaceChildren(...c) { e.children = c; }, setAttribute() {}};
  return e;
}
const all = (e, tag) => e.children.flatMap(c => [...(c.tag === tag ? [c] : []), ...(c.children ? all(c, tag) : [])]);

test('the light app lists allowed lights and sends only what changed', async () => {
  const ids = {}, sent = [];
  const context = {
    navigator: {language: 'de'},
    document: {getElementById: id => ids[id] ||= element('div'), createElement: element},
    window: {MuPiBoxSDK: {exit() {}, wled: {
      async list() { return {devices: [{id: 'a', name: '<b>', reachable: true, on: true, brightness: 40, presets: [{id: 3, name: 'Nacht'}], effects: ['Solid']}, {id: 'b', name: 'B', reachable: false}]}; },
      async command(c) { sent.push(c); },
    }}},
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../examples/mupi-wled/app.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  const [first, second] = ids.lights.children;
  assert.equal(all(first, 'h2')[0].textContent, '<b>');
  assert.equal(all(second, 'button').length, 0, 'an unreachable light has no controls');
  await all(first, 'button').find(b => b.textContent === 'Aus').onclick();
  const [preset] = all(first, 'select');
  preset.value = '3';
  preset.onchange();
  assert.equal(JSON.stringify(sent), '[{"id":"a","on":false},{"id":"a","preset":3}]');
});
