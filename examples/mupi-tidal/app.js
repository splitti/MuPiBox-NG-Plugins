'use strict';
(() => {
  const sdk = window.MuPiBoxSDK;
  const german = (navigator.language || 'de').toLowerCase().startsWith('de');
  const text = german
    ? {back:'Zurück', exit:'Beenden', all:'Alles abspielen', none:'Hier ist noch nichts. Eltern fügen TIDAL-Inhalte in der Verwaltung hinzu.', loading:'Einen Moment …',
       setup:'Eltern richten TIDAL in der Verwaltung ein.', locked:'Das geht gerade nicht. Bitte Eltern fragen.', unavailable:'TIDAL ist gerade nicht erreichbar.'}
    : {back:'Back', exit:'Exit', all:'Play all', none:'Nothing here yet. Parents add TIDAL content in Admin.', loading:'One moment …',
       setup:'Parents set up TIDAL in Admin.', locked:'This is not possible right now. Please ask your parents.', unavailable:'TIDAL cannot be reached.'};
  const $ = id => document.getElementById(id);
  const make = (tag, content) => { const e = document.createElement(tag); if (content !== undefined) e.textContent = content; return e; };
  const covers = new Map();
  // The opened folders, the tiles of the parents first.
  let path = [], generation = 0;
  function explain(error) {
    const code = String(error && error.message || '').replace('tidal:', '');
    $('status').textContent = ['setup', 'locked'].includes(code) ? text[code] : text.unavailable;
  }
  async function play(item, parent) {
    $('status').textContent = text.loading;
    try {
      await sdk.tidal.play(item.type, item.id, parent);
      $('playing').textContent = item.title; $('player').hidden = false; $('status').textContent = '';
    } catch (error) { explain(error); }
  }
  // Titles of an album or playlist stay in its queue.
  const contextOf = folder => folder && (folder.type === 'album' || folder.type === 'playlist') ? folder.type + ':' + folder.id : undefined;
  function tile(item, waiting) {
    const folder = path[path.length - 1];
    const button = make('button');
    if (item.type === 'track') {
      button.className = 'row';
      button.append(make('span', item.title));
      if (item.info) button.append(make('small', item.info));
      button.onclick = () => play(item, contextOf(folder));
      return button;
    }
    button.className = 'tile';
    const blank = make('div'); blank.className = 'blank';
    button.append(blank, make('span', item.title));
    if (item.info) button.append(make('small', item.info));
    button.onclick = () => open(item);
    waiting.push([item, blank]);
    return button;
  }
  // One cover at a time: the box fetches each from TIDAL.
  async function fill(waiting, mine) {
    for (const [item, blank] of waiting) {
      if (mine !== generation) return;
      const key = item.type + ':' + item.id;
      try {
        if (!covers.has(key)) covers.set(key, (await sdk.tidal.cover(item.type, item.id)).image);
        const image = make('img'); image.alt = ''; image.src = covers.get(key); blank.replaceWith(image);
      } catch (_) { /* an entry without cover keeps the empty tile */ }
    }
  }
  async function show() {
    const mine = ++generation, folder = path[path.length - 1];
    $('title').textContent = folder ? folder.title : 'MuPi TIDAL';
    $('back').hidden = !folder;
    $('all').hidden = !contextOf(folder);
    $('items').replaceChildren();
    $('status').textContent = text.loading;
    try {
      const data = folder ? await sdk.tidal.browse(folder.type, folder.id) : await sdk.tidal.tiles();
      if (mine !== generation) return;
      const waiting = [];
      $('items').replaceChildren(...data.items.map(item => tile(item, waiting)));
      $('status').textContent = data.items.length ? '' : text.none;
      await fill(waiting, mine);
    } catch (error) {
      if (mine === generation) explain(error);
    }
  }
  function open(item) { path.push(item); show(); }
  $('exit').textContent = text.exit;
  $('back').textContent = text.back;
  $('all').textContent = text.all;
  $('exit').onclick = () => sdk.exit();
  $('back').onclick = () => { path.pop(); show(); };
  $('all').onclick = () => play(path[path.length - 1]);
  $('toggle').onclick = () => sdk.playback.transport('play_pause').catch(explain);
  show();
})();
