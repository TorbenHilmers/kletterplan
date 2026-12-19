/* Zugang, Zwischenspeicher auf dem Gerät und Abgleich mit dem privaten Daten-Repository auf GitHub. */
(function () {
  'use strict';
  const L = window.Logik;
  const K = { zugang: 'kp.zugang', gesehen: 'kp.linkGesehen', plan: 'kp.plan', stand: 'kp.stand', warte: 'kp.warteschlange', bilder: 'kp.bilder' };

  const lokal = /^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(location.hostname);
  const API = lokal ? location.origin + '/api' : 'https://api.github.com';

  function lies(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function schreib(k, w) { try { localStorage.setItem(k, JSON.stringify(w)); } catch (e) { /* voll oder gesperrt */ } }

  let zugang = lies(K.zugang);
  let plan = lies(K.plan);              // { sha, inhalt }
  let stand = lies(K.stand);            // { sha, daten } wie zuletzt auf GitHub gesehen
  let warte = lies(K.warte) || [];      // noch nicht übertragene Änderungen
  let bilder = lies(K.bilder) || {};
  let status = { art: 'bereit' };       // bereit | laedt | gespeichert | offline | zugang | fehler
  let laeuft = null, nochmal = false;
  const hoerer = [];
  const melde = (art, text) => { status = { art, text }; hoerer.forEach((f) => f()); };

  // ---------- Zugang aus Link oder QR-Code: …/#r=besitzer/repo&t=schluessel ----------
  function ausLink(text) {
    const i = String(text).indexOf('#');
    if (i < 0) return null;
    const p = new URLSearchParams(String(text).slice(i + 1));
    const r = p.get('r'), t = p.get('t');
    if (!/^[\w.-]+\/[\w.-]+$/.test(r || '') || !/^[\w-]{10,255}$/.test(t || '')) return null;
    return { r, t };
  }
  const alsHash = (z) => '#r=' + z.r + '&t=' + z.t;
  function setzeZugang(z) {
    if (zugang && zugang.r !== z.r) { stand = null; plan = null; localStorage.removeItem(K.stand); localStorage.removeItem(K.plan); }
    zugang = z;
    schreib(K.zugang, z);
    if (status.art === 'zugang') status = { art: 'bereit' };
  }
  function abmelden() {
    [K.zugang, K.gesehen, K.plan, K.stand, K.bilder].forEach((k) => localStorage.removeItem(k));
    zugang = null; plan = null; stand = null; bilder = {};
    melde('bereit');
  }
  // Ein Link zählt nur, wenn er neu ist. Sonst würde der alte Link im Startsymbol einen später erneuerten Schlüssel überschreiben.
  function pruefeLink() {
    const z = ausLink(location.href);
    if (!z) return false;
    const hash = alsHash(z);
    history.replaceState(null, '', location.pathname);   // Schlüssel nicht in der Adresszeile stehen lassen
    if (!zugang || lies(K.gesehen) !== hash) { setzeZugang(z); schreib(K.gesehen, hash); return true; }
    return false;
  }

  // ---------- GitHub ----------
  const b64 = (text) => { let s = ''; for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b); return btoa(s); };
  const vonB64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

  async function ruf(datei, methode, koerper) {
    const ab = new AbortController();
    const uhr = setTimeout(() => ab.abort(), 20000);
    try {
      return await fetch(`${API}/repos/${zugang.r}/contents/${datei}`, {
        method: methode, cache: 'no-store', signal: ab.signal, credentials: 'omit',
        headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + zugang.t },
        body: koerper ? JSON.stringify(koerper) : undefined,
      });
    } catch (e) {
      throw { art: 'offline' };
    } finally {
      clearTimeout(uhr);
    }
  }
  function fehlerZu(r) {
    if (r.status === 401 || r.status === 404 || (r.status === 403 && r.headers.get('x-ratelimit-remaining') !== '0')) return { art: 'zugang' };
    return { art: 'fehler', text: 'Antwort ' + r.status };
  }
  function nachricht(aenderungen) {
    const name = (k) => (plan && plan.inhalt.kinder.find((x) => x.id === k) || { name: k }).name;
    const z = aenderungen.map((a) => {
      if (a.art === 'eintrag') return `${name(a.e.kind)}: ${a.e.titel} am ${L.kurz(a.e.datum)}` + (a.e.rpe ? ` (RPE ${a.e.rpe})` : '');
      if (a.art === 'eintrag_weg') return 'Tagebucheintrag gelöscht';
      if (a.art === 'einnahme') return `${name(a.e.kind)}: ${a.e.name || 'Supplement'} genommen am ${L.kurz(a.e.datum)}`;
      if (a.art === 'einnahme_weg') return `Einnahme vom ${L.kurz(a.datum)} zurückgenommen`;
      if (a.art === 'supp') return `Supplement ${a.s.name} ${a.s.aktiv ? 'gespeichert' : 'beendet'}`;
      return 'Änderung';
    });
    return z.length === 1 ? z[0] : `${z.length} Änderungen\n\n${z.join('\n')}`;
  }

  async function holePlan() {
    const r = await ruf('plan.json', 'GET');
    if (!r.ok) throw fehlerZu(r);
    const j = await r.json();
    if (plan && plan.sha === j.sha) return;
    let inhalt;
    try { inhalt = JSON.parse(vonB64(j.content)); } catch (e) { throw { art: 'fehler', text: 'plan.json ist beschädigt.' }; }
    plan = { sha: j.sha, inhalt };
    schreib(K.plan, plan);
  }

  async function einmal() {
    for (let versuch = 0; versuch < 5; versuch++) {
      const r = await ruf('tagebuch.json', 'GET');
      if (!r.ok) throw fehlerZu(r);
      const j = await r.json();
      let daten;
      try { daten = L.pruefe(JSON.parse(vonB64(j.content))); }
      catch (e) { throw { art: 'fehler', text: 'tagebuch.json ist beschädigt.' }; }
      const senden = warte.slice();
      let neu = { sha: j.sha, daten };
      if (senden.length) {
        const liste = L.anwenden(daten, senden);
        const p = await ruf('tagebuch.json', 'PUT', { message: nachricht(senden), content: b64(L.alsDatei(liste)), sha: j.sha });
        // Jemand anderes war schneller: neuen Stand holen und die Änderung darauf anwenden
        if (p.status === 409 || p.status === 422) { await new Promise((ok) => setTimeout(ok, 400 * (versuch + 1))); continue; }
        if (!p.ok) throw fehlerZu(p);
        neu = { sha: (await p.json()).content.sha, daten: liste };
      }
      stand = neu;
      schreib(K.stand, stand);
      const fertig = new Set(senden.map((a) => a.id));
      warte = warte.filter((a) => !fertig.has(a.id));
      schreib(K.warte, warte);
      return;
    }
    throw { art: 'fehler', text: 'Das Tagebuch wird gerade woanders geändert.' };
  }

  function abgleich() {
    if (!zugang) return Promise.resolve();
    if (laeuft) { nochmal = true; return laeuft; }
    laeuft = (async () => {
      melde('laedt');
      try {
        await holePlan();
        do { nochmal = false; await einmal(); } while (nochmal || warte.length);
        laeuft = null;
        melde('gespeichert');
      } catch (e) {
        laeuft = null;
        if (!e || !e.art) console.error(e);
        melde((e && e.art) || 'fehler', (e && e.text) || String(e));
      }
    })();
    return laeuft;
  }

  // Änderungen liegen sofort sicher auf dem Gerät und gehen dann zu GitHub
  function aendere(aenderungen) {
    warte = warte.concat(aenderungen.map((a) => ({ id: L.neueId(), ...a })));
    schreib(K.warte, warte);
    hoerer.forEach((f) => f());
    return abgleich();
  }

  async function bild(pfad) {
    if (bilder[pfad]) return bilder[pfad];
    if (!zugang) return null;
    const r = await ruf(pfad, 'GET');
    if (!r.ok) return null;
    const j = await r.json();
    const url = 'data:image/jpeg;base64,' + j.content.replace(/\s/g, '');
    bilder[pfad] = url;
    schreib(K.bilder, bilder);
    return url;
  }

  window.addEventListener('online', abgleich);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) abgleich(); });
  setInterval(() => { if (warte.length && !document.hidden) abgleich(); }, 60000);

  window.Speicher = {
    pruefeLink, ausLink, alsHash, setzeZugang, abmelden, abgleich, aendere, bild, lies, schreib,
    beiAenderung: (f) => hoerer.push(f),
    get zugang() { return zugang; },
    get plan() { return plan && plan.inhalt; },
    get geladen() { return !!(plan && stand); },
    get daten() { return L.anwenden(stand ? stand.daten : L.leer(), warte); },
    get wartend() { return warte.length; },
    get status() { return status; },
  };
})();
