/* Scoped persistence for the book editor. No HTTP or filesystem access. */
(() => {
  'use strict';
 const mediaReference=typeof module!=='undefined'?require('../library-reference.js'):window.LibraryReference;
  const slug = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
  const imagePath = value => typeof value === 'string' && /^images\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(jpe?g|png|webp|gif)$/i.test(value) && !value.includes('..');
  const textPath = value => typeof value === 'string' && /^(tts|text)\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.json$/.test(value) && !value.includes('..');
  const jsonBlob = value => new Blob([JSON.stringify(value, null, 2)], {type:'application/json'});
  const audioPath = value => typeof value === 'string' && /^audio\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(ogg|webm)$/.test(value) && !value.includes('..');
  function recording(value) {
    if (!value) return null;
    if (!audioPath(value.path) || typeof value.revision !== 'string' || !value.revision || !Number.isFinite(value.size) || value.size < 1 || value.size > 8*1024*1024) throw Error('Ungültige Seitenaufnahme.');
    return {path:value.path,revision:value.revision,size:value.size};
  }
  function create(sdk) {
    async function readJSON(path) {
      const result = await sdk.files.read(path);
      return {value:JSON.parse(await result.blob.text()), revision:result.revision};
    }
    async function listing(path) {
      const result = await sdk.files.list(path);
      if (result.truncated) throw Error('Der Ordner ist zu groß für eine vollständige Auflistung: ' + path);
      return result.entries || [];
    }
    async function catalog() {
      const rows = await listing('books');
      if (!rows.some(row => row.name === 'index.json' && !row.isDir)) return {
        value:{books:rows.filter(row => row.isDir && slug(row.name)).map(row => row.name)}, revision:''};
      const result = await readJSON('books/index.json');
      if (!result.value || !Array.isArray(result.value.books) || result.value.books.some(name => !slug(name))) {
        throw Error('index.json ist ungültig. Die Bücherliste wurde nicht verändert.');
      }
      return result;
    }
    async function list() {
      const rows = await listing('books');
      const books = [];
      for (const row of rows) {
        if (!row.isDir || !slug(row.name)) continue;
        try {
          const result = await readJSON('books/' + row.name + '/book.json');
          books.push({id:row.name, title:result.value.title || row.name});
        } catch { books.push({id:row.name,title:row.name + ' (unvollständig oder nicht lesbar)'}); }
      }
      return books.sort((a,b) => a.title.localeCompare(b.title, 'de'));
    }
    async function load(id) {
      if (!slug(id)) throw Error('Ungültiger Buchordner.');
      const base = 'books/' + id + '/';
      const result = await readJSON(base + 'book.json');
      const info = result.value;
      if (info.pageRecordings !== undefined && (!info.pageRecordings || typeof info.pageRecordings !== 'object' || Array.isArray(info.pageRecordings))) throw Error('Ungültige Aufnahmezuordnung im Buch.');
      if (!['full-page','image-and-text'].includes(info.layout || 'full-page')) throw Error('Nicht unterstütztes Buchlayout.');
      const pattern = info.imagePattern || 'images/{page:02d}.jpg';
      const matches = [...pattern.matchAll(/\{(page|page_plus_one)(?::0?([1-4])d)?\}/g)];
      if (matches.length !== 1 || !imagePath(pattern.replace(matches[0][0], '01'))) throw Error('Nicht unterstütztes Bildmuster.');
      const folders = await listing(base.slice(0,-1));
      const rows = folders.some(row => row.name === 'images' && row.isDir) ? await listing(base + 'images') : [];
      const names = new Set(rows.filter(row => !row.isDir).map(row => 'images/' + row.name));
      const paths = [];
      let misses = 0;
      for (let number = 1; number <= 200 && misses < 2; number++) {
        const match = matches[0];
        const path = pattern.replace(match[0], String(number + (match[1] === 'page_plus_one' ? 1 : 0)).padStart(Number(match[2]) || 1, '0'));
        const stem = path.replace(/\.[^.]+$/, '');
        const actual = [path, ...['jpg','jpeg','png','webp','gif','JPG','JPEG','PNG','WEBP','GIF'].map(ext => stem + '.' + ext)].find(candidate => names.has(candidate));
        if (actual) { paths.push(actual); misses = 0; } else misses++;
      }
      
      let texts = [];
      const textRevisions = {};
      let displayTexts = [];
      const speech = info.tts || info.text || (folders.some(row => row.name === 'tts') ? 'tts/pages.json' : folders.some(row => row.name === 'text') ? 'text/pages.json' : null);
      if (speech) {
        if (!textPath(speech)) throw Error('Ungültiger Vorlesetext-Pfad.');
        const source = await readJSON(base + speech);
        textRevisions[speech] = source.revision;
        const data = source.value;
        if (!Array.isArray(data.pages)) throw Error('Die Vorlesetexte enthalten keine Seitenliste.');
        texts = data.pages.map(item => typeof item === 'string' ? item : String(item?.text || ''));
      }
      if (info.layout === 'image-and-text' && info.text) {
        if (!textPath(info.text)) throw Error('Ungültiger Anzeigetext-Pfad.');
        const shown = await readJSON(base + info.text);
        textRevisions[info.text] = shown.revision;
        if (!Array.isArray(shown.value.pages)) throw Error('Ungültige Anzeigetexte.');
        displayTexts = shown.value.pages.map(item => typeof item === 'string' ? item : String(item?.text || ''));
      }
      const coverOnly = imagePath(info.cover) && names.has(info.cover) && !paths.includes(info.cover);
      const ordered = coverOnly ? [info.cover, ...paths] : paths;
      const pages = [];
      for (let i = 0; i < ordered.length; i++) {
        const path = ordered[i];
        const file = await sdk.files.read(base + path);
        pages.push({path, revision:file.revision, blob:file.blob, displayText:info.layout === 'image-and-text' ? displayTexts[i - (coverOnly ? 1 : 0)] || '' : undefined, text:coverOnly && i === 0 ? String(info.coverText || '') : texts[i - (coverOnly ? 1 : 0)] || '',recording:recording(info.pageRecordings?.[path]),libraryLink:info.libraryPages?.[path]});
      }
      return {id, info, revision:result.revision, textRevisions, pages, coverOnly};
    }
    async function save(draft, progress = () => {}) {
      let stage = 'Buchdaten prüfen';
      try {
      const {id, title, pages, coverOnly, previous} = draft;
      const layout = draft.layout || previous?.info?.layout || 'full-page';
      if (!['full-page','image-and-text'].includes(layout)) throw Error('Ungültiges Buchlayout.');
      if (!slug(id) || !title.trim() || title.length > 300) throw Error('Bitte einen gültigen Buchtitel eingeben.');
      if (!pages.length || pages.length > 200 || (coverOnly && pages.length < 2)) throw Error('Bitte mindestens eine Inhaltsseite hinzufügen (höchstens 200 Bilder).');
      stage = 'Hörspiel-Zuordnungen prüfen';
      const checkLink = link => {
        if(link === undefined || link === null)return link;
        if(!mediaReference?.reference)throw Error('Die Bibliotheksdatei wurde nicht geladen. Bitte die aktualisierte App-Verwaltung neu öffnen.');
        return mediaReference.reference(link);
      };
      const bookLink = checkLink(draft.bookLink);
      const pageLinks = pages.map(page=>checkLink(page.libraryLink));
      stage = 'Buchdaten prüfen';
      const lines = (coverOnly ? pages.slice(1) : pages).map(page => ({text:page.text}));
      const speech = jsonBlob({pages:lines});
      if (speech.size + (coverOnly ? jsonBlob(String(pages[0].text || '')).size : 0) > 256 * 1024) throw Error('Die Vorlesetexte überschreiten 256 KiB.');
      for (const page of pages) {
        if (page.file.size > 8 * 1024 * 1024) throw Error('Ein Bild überschreitet 8 MiB.');
        if (!/\.(jpg|jpeg|png|webp|gif)$/i.test(page.file.name)) throw Error('Nicht unterstütztes Bildformat.');
      }
      stage = 'Bücherliste lesen';
      const index = await catalog(); // Validate before making any changes.
      if (previous) {
        stage = 'Buchrevision prüfen';
        const current = await readJSON('books/' + id + '/book.json');
        if (current.revision !== previous.revision) throw Error('Das Buch wurde zwischenzeitlich geändert. Bitte neu öffnen.');
        for (const [path,revision] of Object.entries(previous.textRevisions || {})) {
          if ((await readJSON('books/' + id + '/' + path)).revision !== revision) throw Error('Die Texte wurden zwischenzeitlich geändert. Bitte neu öffnen.');
        }
      }
      const generation = 'edit-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,10);
      const base = 'books/' + id + '/';
      const audio = new Map();
      for (let i = 0; i < pages.length; i++) {
        const item = recording(pages[i].recording);
        if (!item) continue;
        stage = 'Seitenaufnahme prüfen: ' + base + item.path;
        if (!audio.has(item.path)) audio.set(item.path, await sdk.files.read(base + item.path));
        const current = audio.get(item.path);
        if (current.revision !== item.revision) throw Error('Die Aufnahme wurde zwischenzeitlich geändert. Bitte das Buch neu öffnen.');
      }
      const reuse = previous && previous.coverOnly === coverOnly && previous.pages?.length === pages.length &&
        pages.every((page,i) => page.path && page.path === previous.pages[i].path);
      // New, immutable assets keep the published book intact until book.json
      // is replaced with its expected revision. Never overwrite numbered originals.
      const output = [];
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        if (reuse) { output.push(page.path); continue; }
        const ext = page.file.name.split('.').pop().toLowerCase();
        if (!['jpg','jpeg','png','webp','gif'].includes(ext)) throw Error('Nicht unterstütztes Bildformat.');
        const path = 'images/' + generation + '-' + String(i + (coverOnly ? 0 : 1)).padStart(2,'0') + '.' + ext;
        progress('Bild ' + (i+1) + ' / ' + pages.length + ' speichern …');
        stage = 'Seitenbild speichern: ' + base + path;
        await sdk.files.write(base + path, page.file, {expectedRevision:''});
        output.push(path);
      }
      const tts = 'tts/' + generation + '.json';
      stage = 'Vorlesetexte speichern: ' + base + tts;
      progress('Vorlesetexte speichern …');
      const speechSaved = await sdk.files.write(base + tts, speech, {expectedRevision:''});
      const textRevisions = {[tts]:speechSaved.revision};
      let displayPath = '';
      if (layout === 'image-and-text') {
        displayPath = 'text/' + generation + '.json';
        const display = jsonBlob({pages:(coverOnly ? pages.slice(1) : pages).map(page => ({text:page.displayText ?? page.text}))});
        const shown = await sdk.files.write(base + displayPath, display, {expectedRevision:''});
        textRevisions[displayPath] = shown.revision;
      }
      const ext = output[coverOnly ? 1 : 0].split('.').pop();
      const info = {...(previous?.info || {}), id, title, layout, firstPage:1,
        cover:output[0], imagePattern:reuse ? previous.info.imagePattern : 'images/' + generation + '-{page:02d}.' + ext, tts};
      if (bookLink !== undefined) info.libraryBookLink = bookLink;
      const libraryPages = {};
      pageLinks.forEach((link,i)=>{if(link!==undefined)libraryPages[output[i]]=link});
      if(Object.keys(libraryPages).length||previous?.info?.libraryPages!==undefined)info.libraryPages=libraryPages;
      if (displayPath) info.text = displayPath;
      const pageRecordings = {};
      info.coverText = coverOnly ? String(pages[0].text || '') : '';
      for (let i = 0; i < pages.length; i++) {
        const item = recording(pages[i].recording);
        if (item) pageRecordings[output[i]] = item;
      }
      if (Object.keys(pageRecordings).length || previous?.info?.pageRecordings !== undefined) info.pageRecordings = pageRecordings;
      stage = 'Buchbeschreibung speichern: ' + base + 'book.json';
      progress('Buchbeschreibung speichern …');
      const saved = await sdk.files.write(base + 'book.json', jsonBlob(info), {expectedRevision:previous?.revision || ''});
      // A catalog conflict must not undo another administrator's changes.
      // Return the saved book plus a clear warning so retry does not duplicate it.
      let warning = '';
      try {
        if (!index.value.books.includes(id)) index.value.books.push(id);
        await sdk.files.write('books/index.json', jsonBlob(index.value), {expectedRevision:index.revision});
      } catch (error) { warning = 'Buch gespeichert, aber index.json nicht aktualisiert: ' + error.message + ' Bitte erneut speichern.'; }
      return {id, info, revision:saved.revision, textRevisions, warning, coverOnly,
        pages:pages.map((page,i) => ({path:output[i],text:page.text,displayText:page.displayText,blob:page.file,recording:recording(page.recording),libraryLink:page.libraryLink}))};
      } catch (error) {
        const detail = error?.message || String(error);
        const explanation = /read.only file system|EROFS/i.test(detail)
          ? ' Die Box meldet ein schreibgeschütztes Dateisystem. Der Schreibzugriff muss auf der Box geprüft werden.' : '';
        throw Error(stage + ': ' + detail + explanation);
      }
    }
    async function createBook(title,id) {
      if (!slug(id) || !title || title.length > 300) throw Error('Buchtitel und gültiger Ordnername erforderlich (Buchstaben, Zahlen, _ und -).');
      const rows = await listing('books');
      if (rows.some(row => row.name === id)) throw Error('Buch existiert bereits.');
      const info={title,cover:'images/01.jpg',imagePattern:'images/{page:02d}.jpg',layout:'full-page'};
      const saved=await sdk.files.write('books/'+id+'/book.json',jsonBlob(info),{expectedRevision:''});
      return {id,info,revision:saved.revision,pages:[],coverOnly:false};
    }
    async function trashBook(previous) {
      if (!previous || !slug(previous.id)) throw Error('Kein Buch ausgewählt.');
      const path='books/'+previous.id;
      if ((await readJSON(path+'/book.json')).revision !== previous.revision) throw Error('Das Buch wurde zwischenzeitlich geändert. Bitte neu öffnen.');
      // Remove only this ID; stale catalog writes must not erase another book.
      const index=await catalog();
      index.value.books=index.value.books.filter(id=>id!==previous.id);
      await sdk.files.write('books/index.json',jsonBlob(index.value),{expectedRevision:index.revision});
      try { await sdk.files.trash(path,{confirmName:previous.id}); }
      catch(error) {
        try { index.value.books.push(previous.id); const current=await catalog(); if(!current.value.books.includes(previous.id)){current.value.books.push(previous.id);await sdk.files.write('books/index.json',jsonBlob(current.value),{expectedRevision:current.revision});} } catch {}
        throw error;
      }
    }
    async function trashLastPage(previous) {
      if (!previous || !slug(previous.id) || !previous.pages.length) throw Error('Keine gespeicherte Seite vorhanden.');
      const page=previous.pages.at(-1), base='books/'+previous.id+'/';
      if (!imagePath(page.path)) throw Error('Ungültiger Seitenpfad.');
      if ((await readJSON(base+'book.json')).revision !== previous.revision) throw Error('Das Buch wurde zwischenzeitlich geändert. Bitte neu öffnen.');
      const current=await sdk.files.read(base+page.path);
      if (page.revision && current.revision !== page.revision) throw Error('Das Bild wurde zwischenzeitlich geändert. Bitte neu öffnen.');
      await sdk.files.trash(base+page.path,{confirmName:page.path.split('/').pop(),expectedRevision:current.revision});
    }
    return {list, load, save, createBook, trashBook, trashLastPage};
  }
  if (typeof module !== 'undefined') module.exports = {create};
  if (typeof window !== 'undefined') window.BookStore = {create};
})();
