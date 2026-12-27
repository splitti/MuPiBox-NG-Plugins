'use strict';
(() => {
  const sdk = window.MuPiBoxSDK;
  const german = (navigator.language || 'de').toLowerCase().startsWith('de');
  const text = german
    ? {back:'Zurück', again:'Von vorn', recent:'Weiterhören', none:'Hier sind keine Hörbücher.', done:'Fertig gehört', loading:'Einen Moment …',
       setup:'Eltern richten Server und Bibliotheken in der Verwaltung ein.', token:'Der Zugang ist abgelaufen. Bitte Eltern fragen.', locked:'Jetzt ist Ruhezeit.', unavailable:'Der Hörbuch-Server ist gerade nicht erreichbar.'}
    : {back:'Back', again:'From the start', recent:'Continue listening', none:'There are no audiobooks here.', done:'Finished', loading:'One moment …',
       setup:'Parents set up server and libraries in Admin.', token:'Access has expired. Please ask your parents.', locked:'It is rest time now.', unavailable:'The audiobook server cannot be reached.'};
  const $ = id => document.getElementById(id);
  const make = (tag, content) => { const e = document.createElement(tag); if (content !== undefined) e.textContent = content; return e; };
  const covers = new Map();
  let library, page = 0, current, generation = 0;
  function explain(error) {
    const code = String(error && error.message || '').replace('audiobookshelf:', '');
    $('status').textContent = ['setup', 'token', 'locked'].includes(code) ? text[code] : text.unavailable;
  }
  async function play(book, restart) {
    $('status').textContent = text.loading;
    try {
      await sdk.audiobookshelf.play(book.id, {restart});
      current = book; $('playing').textContent = book.title; $('player').hidden = false; $('status').textContent = '';
    } catch (error) { explain(error); }
  }
  function card(book, waiting) {
    const button = make('button'); button.className = 'book';
    const blank = make('div'); blank.className = 'blank';
    button.append(blank, make('span', book.title));
    if (book.author) button.append(make('small', book.author));
    if (book.finished) button.append(make('small', text.done));
    else if (book.position > 0 && book.duration > 0) { const bar = make('progress'); bar.max = book.duration; bar.value = book.position; button.append(bar); }
    button.onclick = () => play(book, false);
    waiting.push([book.id, blank]);
    return button;
  }
  // One cover at a time: the box fetches each from the server.
  async function fill(waiting, mine) {
    for (const [id, blank] of waiting) {
      if (mine !== generation) return;
      try {
        if (!covers.has(id)) covers.set(id, (await sdk.audiobookshelf.cover(id)).image);
        const image = make('img'); image.alt = ''; image.src = covers.get(id); blank.replaceWith(image);
      } catch (_) { /* a book without cover keeps the empty tile */ }
    }
  }
  async function load() {
    const mine = ++generation;
    $('status').textContent = text.loading;
    try {
      const data = await sdk.audiobookshelf.books({library, page});
      if (mine !== generation) return;
      library = data.library;
      const select = $('library');
      select.replaceChildren(...data.libraries.map(l => { const o = make('option', l.name); o.value = l.id; return o; }));
      select.value = library; select.hidden = data.libraries.length < 2;
      const waiting = [];
      const recent = page === 0 ? data.recent || [] : [];
      $('recent-title').hidden = !recent.length;
      $('recent').replaceChildren(...recent.map(b => card(b, waiting)));
      $('books').replaceChildren(...data.books.map(b => card(b, waiting)));
      $('prev').hidden = page === 0;
      $('next').hidden = (page + 1) * 50 >= data.total;
      $('status').textContent = data.books.length ? '' : text.none;
      await fill(waiting, mine);
    } catch (error) { explain(error); }
  }
  $('exit').textContent = text.back;
  $('again').textContent = text.again;
  $('recent-title').textContent = text.recent;
  $('exit').onclick = () => sdk.exit();
  $('library').onchange = () => { library = $('library').value; page = 0; load(); };
  $('prev').onclick = () => { page--; load(); };
  $('next').onclick = () => { page++; load(); };
  $('toggle').onclick = () => sdk.playback.transport('play_pause').catch(explain);
  $('again').onclick = () => current && play(current, true);
  load();
})();
