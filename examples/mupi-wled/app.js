'use strict';
(() => {
  const sdk = window.MuPiBoxSDK;
  const german = (navigator.language || 'de').toLowerCase().startsWith('de');
  const text = german
    ? {on:'An', off:'Aus', bright:'Helligkeit', preset:'Preset wählen', effect:'Effekt wählen', none:'Keine Lichter freigegeben. Eltern richten sie in der Verwaltung ein.', gone:'Nicht erreichbar', failed:'Das hat nicht geklappt.', back:'Zurück'}
    : {on:'On', off:'Off', bright:'Brightness', preset:'Choose preset', effect:'Choose effect', none:'No lights allowed yet. Parents set them up in Admin.', gone:'Not reachable', failed:'That did not work.', back:'Back'};
  const colours = ['#ffffff', '#ffb45a', '#ff3b30', '#ff9500', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2'];
  const status = document.getElementById('status');
  const make = (tag, content) => { const e = document.createElement(tag); if (content !== undefined) e.textContent = content; return e; };
  async function send(change) {
    try { await sdk.wled.command(change); status.textContent = ''; }
    catch (_) { status.textContent = text.failed; }
  }
  function choice(label, entries, onpick) {
    const select = make('select');
    select.setAttribute('aria-label', label);
    select.append(make('option', label));
    for (const [value, name] of entries) { const o = make('option', name); o.value = String(value); select.append(o); }
    select.onchange = () => { if (select.value !== '' && Number.isFinite(Number(select.value))) onpick(Number(select.value)); };
    return select;
  }
  function card(device) {
    const section = make('section'), power = make('div'), palette = make('div'), more = make('div');
    section.append(make('h2', device.name));
    if (!device.reachable) { section.append(make('p', text.gone)); return section; }
    power.className = palette.className = more.className = 'row';
    for (const on of [true, false]) { const b = make('button', on ? text.on : text.off); b.onclick = () => send({id: device.id, on}); power.append(b); }
    const slider = make('input');
    slider.type = 'range'; slider.min = '1'; slider.max = '255'; slider.value = String(device.brightness || 128);
    slider.setAttribute('aria-label', text.bright);
    slider.onchange = () => send({id: device.id, brightness: Number(slider.value)});
    power.append(slider);
    for (const colour of colours) {
      const b = make('button'); b.className = 'colour'; b.style.background = colour; b.setAttribute('aria-label', colour);
      b.onclick = () => send({id: device.id, on: true, color: colour, effect: 0}); palette.append(b);
    }
    if (device.presets?.length) more.append(choice(text.preset, device.presets.map(p => [p.id, p.name]), preset => send({id: device.id, preset})));
    if (device.effects?.length) more.append(choice(text.effect, device.effects.map((name, i) => [i, name]), effect => send({id: device.id, effect})));
    section.append(power, palette, more);
    return section;
  }
  async function load() {
    const root = document.getElementById('lights');
    try {
      const {devices} = await sdk.wled.list();
      root.replaceChildren(...devices.map(card));
      status.textContent = devices.length ? '' : text.none;
    } catch (_) { status.textContent = text.failed; }
  }
  const exit = document.getElementById('exit');
  exit.textContent = text.back;
  exit.onclick = () => sdk.exit();
  load();
})();
