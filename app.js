/* Oberfläche: Tag, Woche, Saison, Tagebuch, Übungen, Einstellungen. */
(function () {
  'use strict';
  const L = window.Logik, S = window.Speicher;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const app = document.getElementById('app');
  const ICH = { max: 'Max', paul: 'Paul', eltern: 'Eltern' };
  const ich = () => S.lies('kp.ich');
  const ichName = () => ICH[ich()] || 'unbekannt';
  const startKind = () => S.lies('kp.kind') || (['max', 'paul'].includes(ich()) ? ich() : 'paul');
  const z = { ansicht: S.lies('kp.ansicht') || 'tag', kind: startKind(), datum: L.heute(), mo: L.montag(L.heute()), filter: 'alle', vorbei: false };

  const SVG = {
    haken: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    zahnrad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    zu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/></svg>',
    woche: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>',
    saison: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 7h9M8 12h10M13 17h8"/></svg>',
    buch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>',
    griff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6.5 15.5c-2.5-3-1.6-8.4 2.6-10.1 3.3-1.3 6.9-.6 8.9 2 2.2 2.9 1.6 7-1.2 9.2-3.1 2.4-7.8 2-10.3-1.1z"/><circle cx="12" cy="11" r="1.6"/></svg>',
  };

  // ---------- Hilfen ----------
  const plan = () => S.plan;
  const daten = () => S.daten;
  const kindObj = (id) => plan().kinder.find((k) => k.id === id) || { id, name: id, kader: '' };
  const ue = (k) => (plan().uebungen || {})[k] || { titel: k, kurz: k, art: 'wand' };
  const minuten = (u) => { const m = /(\d+)\s*min/.exec((u && u.dauer) || ''); return m ? m[1] : ''; };
  function meta(u) {
    return [u.dauer, u.rpe ? 'RPE ' + u.rpe : '', u.ort].filter(Boolean).map(esc).join(' · ');
  }
  const eintragFuer = (kind, datum, schluessel) => daten().eintraege.find((e) => e.kind === kind && e.datum === datum && e.schluessel === schluessel);
  function erledigtText(e) {
    return 'Erledigt' + (e.rpe ? ' · RPE ' + esc(e.rpe) : '') + (e.dauer ? ' · ' + esc(e.dauer) + ' min' : '') + (e.von ? ' · ' + esc(e.von) : '');
  }
  function nachRender(root) {
    root.querySelectorAll('[data-w]').forEach((el) => { el.style.width = el.dataset.w + '%'; });
    root.querySelectorAll('[data-l]').forEach((el) => { el.style.left = el.dataset.l + '%'; });
    root.querySelectorAll('[data-h]').forEach((el) => { el.style.height = el.dataset.h + '%'; });
    root.querySelectorAll('img[data-bild]').forEach((img) => {
      S.bild(img.dataset.bild).then((u) => { if (u) img.src = u; else img.replaceWith(Object.assign(document.createElement('p'), { className: 'mut klein', textContent: 'Bild ist offline nicht verfügbar.' })); });
    });
  }

  // ---------- Rahmen ----------
  function grundgeruest() {
    if (!document.getElementById('haupt')) app.innerHTML = '<div id="haupt"></div><div id="blattort"></div>';
  }
  function zeichne() {
    document.body.className = 'k-' + z.kind;
    grundgeruest();
    const h = document.getElementById('haupt');
    if (!S.zugang) { h.innerHTML = einrichten(); return; }
    if (!S.plan) { h.innerHTML = kopf() + '<div class="panel"><p class="leer">' + (S.status.art === 'laedt' || S.status.art === 'bereit' ? 'Plan wird geladen …' : esc(statusText())) + '</p></div>'; return; }
    const ansichten = { tag: tagAnsicht, woche: wochenAnsicht, saison: saisonAnsicht, tagebuch: tagebuchAnsicht, uebungen: uebungsAnsicht };
    const fokus = document.activeElement && document.activeElement.id === 'suche' ? document.getElementById('suche').value : null;
    h.innerHTML = kopf() + kinderWahl() + (ansichten[z.ansicht] || tagAnsicht)() + tabs();
    nachRender(h);
    if (z.ansicht === 'saison') { const sc = h.querySelector('.gantt-scroll'), hl = h.querySelector('.gantt .heute'); if (sc && hl) sc.scrollLeft = Math.max(0, hl.offsetLeft - 70); }
    if (fokus != null) { const s = document.getElementById('suche'); s.value = fokus; s.focus(); filterUebungen(fokus); }
  }
  function statusText() {
    const st = S.status, w = S.wartend;
    if (st.art === 'laedt') return 'wird abgeglichen';
    if (st.art === 'offline') return w ? `offline · ${w} wartet` : 'offline';
    if (st.art === 'zugang') return 'Zugang ungültig';
    if (st.art === 'fehler') return 'Fehler: ' + (st.text || '');
    return w ? `${w} wartet` : 'gespeichert';
  }
  function kopf() {
    return `<header><h1>Kletter<span>plan</span></h1>
      <button class="sync ${esc(S.status.art)}" data-a="abgleich" title="Jetzt abgleichen"><i></i>${esc(statusText())}</button>
      <button class="icon" data-a="einstellungen" aria-label="Einstellungen">${SVG.zahnrad}</button></header>`;
  }
  function kinderWahl() {
    return '<div class="kinder">' + plan().kinder.map((k) => `<button data-a="kind:${esc(k.id)}" class="${k.id === z.kind ? 'an' : ''}" aria-pressed="${k.id === z.kind}"><span class="dot"></span><span><b>${esc(k.name)}</b><small>${esc(k.kader)}</small></span></button>`).join('') + '</div>';
  }
  function tabs() {
    const t = [['tag', 'Tag', SVG.tag], ['woche', 'Woche', SVG.woche], ['saison', 'Saison', SVG.saison], ['tagebuch', 'Tagebuch', SVG.buch], ['uebungen', 'Übungen', SVG.griff]];
    return '<nav class="tabs"><div>' + t.map(([id, n, i]) => `<button data-a="ansicht:${id}" class="${z.ansicht === id ? 'an' : ''}">${i}<span>${n}</span></button>`).join('') + '</div></nav>';
  }

  // ---------- Tag ----------
  function phasenBlock(datum) {
    const ps = L.phasenAm(plan(), z.kind, datum);
    if (!ps.length) {
      const n = L.naechstePhase(plan(), z.kind, datum);
      return n ? `<div class="phase"><small>Nächste Phase ab ${L.kurz(n.von)}</small><div class="name">${esc(n.name)}</div></div>` : '';
    }
    return ps.map((p) => {
      const ges = L.tageZwischen(p.von, p.bis) + 1, um = L.tageZwischen(p.von, datum) + 1;
      const wo = Math.ceil(um / 7), woG = Math.ceil(ges / 7);
      return `<div class="phase"><div class="name">${esc(p.name)}</div><div class="balken"><i data-w="${Math.round(um / ges * 100)}"></i></div><small>Woche ${wo} von ${woG} · bis ${L.kurz(p.bis)}</small></div>`;
    }).join('');
  }
  function einheit(p, datum) {
    const e = eintragFuer(z.kind, datum, p.schluessel);
    if (p.wahl) {
      const tit = e ? esc(e.titel) : p.wahl.map((k) => esc(ue(k).titel)).join(' oder ');
      return `<div class="einheit wand ${e ? 'fertig' : ''}"><i class="farbe"></i><div class="text"><b>${tit}</b><small>Maximalkraft · eine Einheit wählen</small>
        <span class="wahl">${p.wahl.map((k) => `<button class="chip" data-a="karte:${esc(k)}">${esc(ue(k).titel)} · ${esc(ue(k).dauer || '')}</button>`).join('')}</span>
        ${e ? `<span class="erledigt">${erledigtText(e)}</span>` : ''}</div>
        <button class="haken" data-a="haken:${esc(p.schluessel)}" aria-label="Erledigt eintragen"><span>${SVG.haken}</span></button></div>`;
    }
    const u = ue(p.u);
    return `<div class="einheit ${esc(u.art)} ${e ? 'fertig' : ''}"><i class="farbe"></i>
      <button class="text" data-a="karte:${esc(p.u)}"><b>${esc(u.titel)}</b><small>${meta(u) || esc(u.text || '').slice(0, 70)}</small>${e ? `<span class="erledigt">${erledigtText(e)}</span>` : ''}</button>
      <button class="haken" data-a="haken:${esc(p.schluessel)}" aria-label="${esc(u.titel)} erledigt eintragen"><span>${SVG.haken}</span></button></div>`;
  }
  function tagAnsicht() {
    const d = z.datum, k = kindObj(z.kind), t = L.tag(plan(), z.kind, d), istHeute = d === L.heute();
    const geplant = new Set(t.punkte.map((p) => p.schluessel));
    const andere = L.eintraegeAm(daten(), z.kind, d).filter((e) => !geplant.has(e.schluessel));
    let training = t.punkte.map((p) => einheit(p, d)).join('');
    if (!t.punkte.length) training = `<p class="leer">${t.plaene.length ? 'Laut Plan heute kein festes Training.' : 'Für diesen Tag gibt es noch keinen Plan.'}</p>`;
    const ziele = t.ziele.map((zl) => {
      const n = L.zielStand(daten(), z.kind, zl.u, d);
      return `<div class="ziel"><span class="pkt">${Array.from({ length: zl.mal }, (_, i) => `<i class="${i < n ? 'voll' : ''}"></i>`).join('')}</span><b>${esc(ue(zl.u).titel)}</b><span class="mut klein">${n} von ${zl.mal} diese Woche</span>
        <button class="knopf klein zwei" data-a="karte:${esc(zl.u)}">Ansehen</button><button class="knopf klein" data-a="neu:${esc(zl.u)}">Eintragen</button></div>`;
    }).join('');
    const extras = t.extras.length ? `<p class="klein mut">Kann zusätzlich eingebaut werden:</p><div class="zeile">${t.extras.map((x) => `<button class="chip" data-a="karte:${esc(x)}">${esc(ue(x).titel)}</button>`).join('')}</div>` : '';
    const anderesHtml = andere.length ? '<p class="klein mut">Außerdem eingetragen:</p>' + andere.map(eintragZeile).join('') : '';
    const heuteT = L.termineAm(plan(), z.kind, d);
    const bald = L.termine(plan(), z.kind, L.plus(d, 1), L.plus(d, 90)).slice(0, 3);
    return `<section class="held">
      <div class="nav"><button data-a="tag:-1" aria-label="Vorheriger Tag">‹</button><button data-a="tag:0" class="heute">Heute</button><button data-a="tag:1" aria-label="Nächster Tag">›</button></div>
      <h2>${istHeute ? 'Heute, ' : ''}${esc(L.lang(d))}</h2>
      <div class="unter">${esc(k.name)} · ${esc(k.kader)} · KW ${L.kw(d)}${t.orte.length ? ' · ' + esc(t.orte.join(', ')) : ''}</div>
      ${phasenBlock(d)}</section>
      <section class="panel"><h2>Training</h2>${training}
        ${ziele ? '<div>' + ziele + '</div>' : ''}${extras}${anderesHtml}
        ${t.hinweise.map((x) => `<p class="hinweis">${esc(x)}</p>`).join('')}
        <div class="knoepfe"><button class="knopf zwei" data-a="neu:">Andere Einheit eintragen</button></div></section>
      ${suppPanel(d)}
      <section class="panel"><h2>Termine</h2>${heuteT.length ? heuteT.map((x) => terminZeile(x)).join('') : ''}
        ${bald.length ? (heuteT.length ? '<p class="klein mut">Als Nächstes</p>' : '') + bald.map((x) => terminZeile(x, d)).join('') : (heuteT.length ? '' : '<p class="leer">Keine Termine in den nächsten Wochen.</p>')}</section>`;
  }
  function terminZeile(t, bezug) {
    const dt = L.ausIso(t.datum);
    const wann = (t.bis ? L.kurz(t.datum) + '–' + L.kurz(t.bis) : L.WT[L.wochentag(t.datum)] + ', ' + L.kurz(t.datum)) + (bezug ? ' · ' + L.relativ(t.datum, bezug) : '');
    const vorbei = (t.bis || t.datum) < L.heute();
    return `<div class="termin ${vorbei ? 'vorbei' : ''}"><div class="d"><b>${dt.getDate()}</b><small>${L.MONK[dt.getMonth()]}</small></div>
      <div class="t"><b><span class="art a-${esc(t.art)}"></span>${esc(t.titel)}</b><small>${esc(wann)}${t.zeit ? ' · ' + esc(t.zeit) : ''}${t.ort ? ' · ' + esc(t.ort) : ''}${t.info ? ' · ' + esc(t.info) : ''}</small></div></div>`;
  }
  function suppPanel(d) {
    const ss = L.suppsFuer(daten(), z.kind);
    if (!ss.length) return `<section class="panel"><h2>Supplemente</h2><p class="leer">Noch keine Supplemente angelegt.</p><button class="knopf zwei" data-a="einstellungen">In den Einstellungen anlegen</button></section>`;
    const zeilen = ss.map((s) => {
      const e = L.einnahme(daten(), z.kind, s.id, d), f = L.faellig(s, d);
      if (!f && !e) return `<div class="supp vorbei"><div class="t"><b>${esc(s.name)}</b><small>heute nicht dran (${s.rhythmus === '2tage' ? 'alle 2 Tage' : 'täglich'})</small></div></div>`;
      const zeit = e ? new Date(e.zeit).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '';
      return `<div class="supp"><div class="t"><b>${esc(s.name)}</b><small>${esc(s.hinweis || (s.rhythmus === '2tage' ? 'alle 2 Tage' : 'täglich'))}${e ? ' · ' + esc(zeit) + ' Uhr · ' + esc(e.von || '') : ''}</small></div>
        <button class="knopf ${e ? 'ja' : 'zwei'}" data-a="supp:${esc(s.id)}" aria-pressed="${!!e}">${e ? SVG.haken.replace('<svg', '<svg width="18" height="18"') + ' genommen' : 'Genommen'}</button></div>`;
    }).join('');
    return `<section class="panel"><h2>Supplemente</h2>${zeilen}</section>`;
  }

  // ---------- Woche ----------
  function wochenAnsicht() {
    const mo = z.mo, so = L.plus(mo, 6), w = L.woche(daten(), z.kind, mo);
    const tage = Array.from({ length: 7 }, (_, i) => L.plus(mo, i)).map((d) => {
      const t = L.tag(plan(), z.kind, d), dt = L.ausIso(d);
      const pills = t.punkte.map((p) => {
        const e = eintragFuer(z.kind, d, p.schluessel);
        const n = e ? e.titel : p.wahl ? p.wahl.map((k) => ue(k).kurz || ue(k).titel).join(' / ') : (ue(p.u).kurz || ue(p.u).titel);
        return `<span class="pill ${e ? 'ok' : ''}">${e ? '✓ ' : ''}${esc(n)}</span>`;
      });
      const geplant = new Set(t.punkte.map((p) => p.schluessel));
      L.eintraegeAm(daten(), z.kind, d).filter((e) => !geplant.has(e.schluessel)).forEach((e) => pills.push(`<span class="pill ok">✓ ${esc(e.titel)}</span>`));
      L.termineAm(plan(), z.kind, d).forEach((x) => pills.push(`<span class="pill a-${esc(x.art)}">${esc(x.titel)}</span>`));
      const ss = L.suppsFuer(daten(), z.kind).filter((s) => L.faellig(s, d));
      if (ss.length) { const n = ss.filter((s) => L.einnahme(daten(), z.kind, s.id, d)).length; pills.push(`<span class="pill ${n === ss.length ? 'ok' : ''}">Supps ${n}/${ss.length}</span>`); }
      if (!pills.length) pills.push('<span class="mut klein">frei</span>');
      return `<button class="wtag ${d === L.heute() ? 'heute' : ''}" data-a="zeige:${d}"><span class="d"><b>${dt.getDate()}.</b><small>${L.WTK[L.wochentag(d)]}</small></span><span class="inhalt">${pills.join('')}</span></button>`;
    }).join('');
    return `<div class="wkopf"><button class="knopf zwei" data-a="woche:-1" aria-label="Vorherige Woche">‹</button><h2>KW ${L.kw(mo)} · ${L.kurz(mo)}–${L.kurz(so)}</h2><button class="knopf zwei" data-a="woche:1" aria-label="Nächste Woche">›</button></div>
      <div class="wsum"><div class="zahl"><b>${w.anzahl}</b><small>Einheiten</small></div><div class="zahl"><b>${w.minuten}</b><small>Minuten</small></div><div class="zahl"><b>${w.rpe == null ? '–' : String(w.rpe).replace('.', ',')}</b><small>Ø RPE</small></div></div>
      ${tage}${mo !== L.montag(L.heute()) ? '<div class="knoepfe"><button class="knopf zwei" data-a="woche:0">Zur aktuellen Woche</button></div>' : ''}`;
  }

  // ---------- Saison ----------
  const G0 = '2026-12-01', G1 = '2027-12-31', GT = L.tageZwischen(G0, G1) + 1;
  const pos = (d) => Math.max(0, Math.min(100, L.tageZwischen(G0, d) / GT * 100));
  function lanes(items) {
    const ende = [];
    return items.slice().sort((a, b) => a.von.localeCompare(b.von)).map((p) => {
      let i = ende.findIndex((e) => e < p.von);
      if (i < 0) { i = ende.length; ende.push(''); }
      ende[i] = p.bis;
      return { ...p, lane: i };
    });
  }
  function saisonAnsicht() {
    const d = L.heute(), ph = L.phasenAm(plan(), z.kind, d), np = L.naechstePhase(plan(), z.kind, d);
    const wk = L.termine(plan(), z.kind, d, G1).filter((t) => t.art === 'wettkampf')[0];
    const jetzt = `<div class="jetzt"><section class="panel"><p class="klein mut">Jetzt</p>
        ${ph.length ? ph.map((p) => `<div class="gross">${esc(p.name)}</div><p class="klein mut">bis ${L.kurz(p.bis)} · noch ${L.tageZwischen(d, p.bis) + 1} Tage</p>`).join('') : '<div class="gross">Keine Phase eingetragen</div>'}
        ${np ? `<p class="klein">Danach ab ${L.kurz(np.von)}: <b>${esc(np.name)}</b></p>` : ''}</section>
      <section class="panel"><p class="klein mut">Nächster Wettkampf</p>${wk ? `<div class="gross">${esc(L.relativ(wk.datum, d))}</div><p class="klein">${esc(wk.titel)}<br><span class="mut">${L.kurz(wk.datum)} · ${esc(wk.ort)}</span></p>` : '<p class="leer">Keiner eingetragen</p>'}</section></div>`;
    const ls = lanes((plan().phasen || {})[z.kind] || []);
    const nl = ls.reduce((m, p) => Math.max(m, p.lane + 1), 0);
    const monate = Array.from({ length: 13 }, (_, i) => { const md = new Date(2026, 11 + i, 1, 12); return `<span class="monat" data-l="${pos(L.iso(md)).toFixed(2)}">${L.MONK[md.getMonth()]}${md.getMonth() === 0 ? ' ' + md.getFullYear() : ''}</span>`; }).join('');
    let reihen = '';
    for (let i = 0; i < nl; i++) {
      reihen += (i === 0 ? '<div class="titel">Phasen</div>' : '') + '<div class="reihe">' + ls.filter((p) => p.lane === i).map((p) => `<span class="bar ph-${esc(p.art)}" data-l="${pos(p.von).toFixed(2)}" data-w="${(pos(L.plus(p.bis, 1)) - pos(p.von)).toFixed(2)}" title="${esc(p.name)}: ${L.kurz(p.von)}–${L.kurz(p.bis)}">${esc(p.name)}</span>`).join('') + '</div>';
    }
    const lg = L.termine(plan(), z.kind, G0, G1).filter((t) => t.art === 'lehrgang').map((t) => ({ d: t.datum, text: t.titel, ca: false }))
      .concat(((plan().marker || {})[z.kind] || []).filter((m) => m.art === 'lehrgang').map((m) => ({ d: m.von, text: m.text + ' (KW ' + L.kw(m.von) + ', Termin offen)', ca: true })));
    const wks = L.termine(plan(), z.kind, G0, G1).filter((t) => t.art === 'wettkampf').map((t) => ({ d: t.datum, text: t.titel + ', ' + t.ort }))
      .concat(((plan().marker || {})[z.kind] || []).filter((m) => m.art === 'wettkampf').map((m) => ({ d: m.von, text: m.text + ' (KW ' + L.kw(m.von) + ', Termin offen)', ca: true })));
    reihen += `<div class="titel">Lehrgänge</div><div class="reihe">${lg.map((m) => `<span class="m lehrgang ${m.ca ? 'ca' : ''}" data-l="${pos(m.d).toFixed(2)}" title="${esc(L.kurz(m.d) + ' ' + m.text)}"></span>`).join('')}</div>`;
    reihen += `<div class="titel">Wettkämpfe</div><div class="reihe">${wks.map((m) => `<span class="m ${m.ca ? 'lehrgang ca' : ''}" data-l="${pos(m.d).toFixed(2)}" title="${esc(L.kurz(m.d) + ' ' + m.text)}"></span>`).join('')}</div>`;
    const gantt = `<section class="panel"><h2>Saison 2027</h2><div class="scroll gantt-scroll"><div class="gantt">${monate}${reihen}<span class="heute" data-l="${pos(d).toFixed(2)}"></span></div></div>
      <div class="legende"><span><span class="art a-wettkampf"></span>Wettkampf</span><span><span class="art a-lehrgang"></span>Lehrgang</span><span>gestrichelt: Termin noch offen</span></div>
      ${z.kind === 'paul' ? '<p class="hinweis">Phasen aus Pauls Jahresplanung 2027. Die Spalte „März“ dort steht für KW 9 und 10.</p>' : '<p class="hinweis">Für Max gibt es noch keine Jahresplanung. Eingetragen sind die Phasen aus seinen aktuellen Plänen.</p>'}</section>`;
    const F = [['alle', 'Alle'], ['wettkampf', 'Wettkämpfe'], ['lehrgang', 'Lehrgänge'], ['training', 'Training']];
    const liste = L.termine(plan(), z.kind, z.vorbei ? G0 : d, G1).filter((t) => z.filter === 'alle' || t.art === z.filter || (z.filter === 'training' && t.art === 'termin'));
    let mon = '', html = '';
    liste.forEach((t) => { const m = t.datum.slice(0, 7); if (m !== mon) { mon = m; const md = L.ausIso(t.datum); html += `<div class="monatskopf">${L.MON[md.getMonth()]} ${md.getFullYear()}</div>`; } html += terminZeile(t, d); });
    return jetzt + gantt + `<section class="panel"><h2>Termine</h2><div class="filter">${F.map(([id, n]) => `<button data-a="filter:${id}" class="${z.filter === id ? 'an' : ''}">${n}</button>`).join('')}
      <button data-a="vorbei" class="${z.vorbei ? 'an' : ''}">Vergangene zeigen</button></div>${html || '<p class="leer">Keine Termine.</p>'}</section>`;
  }

  // ---------- Tagebuch ----------
  function eintragZeile(e) {
    const g = { super: 'super', gut: 'gut', zaeh: 'zäh', schmerz: 'Schmerzen' }[e.gefuehl] || '';
    return `<div class="eintrag"><span class="rpe" title="RPE">${e.rpe ? esc(e.rpe) : '–'}</span><div class="t"><b>${esc(e.titel)}</b>
      <small>${esc([L.WTK[L.wochentag(e.datum)] + ' ' + L.kurz(e.datum), e.dauer ? e.dauer + ' min' : '', g, e.von ? 'von ' + e.von : ''].filter(Boolean).join(' · '))}</small>
      ${e.notiz ? `<div class="notiz">${esc(e.notiz)}</div>` : ''}</div><button class="loesch" data-a="bearbeite:${esc(e.id)}" aria-label="Eintrag bearbeiten">›</button></div>`;
  }
  function tagebuchAnsicht() {
    const heute = L.heute(), mo = L.montag(heute), w = L.woche(daten(), z.kind, mo);
    const wochen = Array.from({ length: 8 }, (_, i) => L.plus(mo, (i - 7) * 7)).map((m) => ({ m, w: L.woche(daten(), z.kind, m) }));
    const max = Math.max(1, ...wochen.map((x) => x.w.anzahl));
    const saeulen = wochen.map((x) => `<div title="${x.w.anzahl} Einheiten, ${x.w.minuten} min"><b>${x.w.anzahl || ''}</b><i data-h="${Math.round(x.w.anzahl / max * 100)}"></i>KW${L.kw(x.m)}</div>`).join('');
    const ss = L.suppsFuer(daten(), z.kind);
    const tage = Array.from({ length: 14 }, (_, i) => L.plus(heute, i - 13));
    const raster = ss.length ? `<section class="panel"><h2>Supplemente · 14 Tage</h2><div class="raster"><span></span>${tage.map((t) => `<span class="mut">${L.ausIso(t).getDate()}</span>`).join('')}
      ${ss.map((s) => `<b>${esc(s.name)}</b>` + tage.map((t) => { const e = L.einnahme(daten(), z.kind, s.id, t), f = L.faellig(s, t); return `<i class="${e ? 'ja' : f ? 'nein' : 'frei'}" title="${L.kurz(t)}: ${e ? 'genommen' : f ? 'nicht eingetragen' : 'nicht dran'}"></i>`; }).join('')).join('')}</div>
      <p class="klein mut">Grün = genommen · gestrichelt = war dran, nicht eingetragen</p></section>` : '';
    const es = daten().eintraege.filter((e) => e.kind === z.kind).slice().reverse();
    let tag = '', liste = '';
    es.slice(0, 60).forEach((e) => { if (e.datum !== tag) { tag = e.datum; liste += `<div class="tagkopf">${esc(L.lang(e.datum))}</div>`; } liste += eintragZeile(e); });
    return `<div class="wsum"><div class="zahl"><b>${w.anzahl}</b><small>Einheiten diese Woche</small></div><div class="zahl"><b>${w.minuten}</b><small>Minuten</small></div><div class="zahl"><b>${w.rpe == null ? '–' : String(w.rpe).replace('.', ',')}</b><small>Ø RPE</small></div></div>
      <section class="panel"><h2>Einheiten · 8 Wochen</h2><div class="saeulen">${saeulen}</div></section>${raster}
      <section class="panel"><div class="zeile"><h2>Einträge</h2><span class="mut klein">${es.length} insgesamt</span></div>${liste || '<p class="leer">Noch nichts eingetragen. Auf dem Tag einfach eine Einheit abhaken.</p>'}
      <div class="knoepfe"><button class="knopf" data-a="neu:">Eintrag hinzufügen</button></div></section>`;
  }

  // ---------- Übungen ----------
  function kartenInhalt(k) {
    const u = ue(k);
    return `${u.ziel ? `<p><b>Ziel:</b> ${esc(u.ziel)}</p>` : ''}<p>${esc(u.text || '')}</p>
      ${u.dosis ? '<div class="dosis">' + u.dosis.map(([a, b]) => `<div><small>${esc(a)}</small>${esc(b)}</div>`).join('') + '</div>' : ''}
      ${u.liste ? '<ol>' + u.liste.map((x) => `<li>${esc(x)}</li>`).join('') + '</ol>' : ''}
      ${u.hinweis ? `<p class="hinweis">${esc(u.hinweis)}</p>` : ''}
      ${(u.bilder || []).map((b) => `<img data-bild="${esc(b)}" alt="Skizze zu ${esc(u.titel)}">`).join('')}
      ${u.quelle ? `<p class="quelle">Quelle: ${esc(u.quelle)}</p>` : ''}`;
  }
  function uebungsAnsicht() {
    const ps = (plan().plaene || []).filter((p) => p.kind === z.kind).sort((a, b) => a.von.localeCompare(b.von));
    const gesehen = new Set();
    const gruppen = ps.map((p) => {
      const ks = [];
      Object.values(p.tage).forEach((t) => t.forEach((e) => (e.u ? [e.u] : e.wahl).forEach((k) => ks.push(k))));
      (p.ziele || []).forEach((x) => ks.push(x.u)); (p.extras || []).forEach((x) => ks.push(x));
      const neu = [...new Set(ks)].filter((k) => !gesehen.has(k) && !/^pause/.test(k)); neu.forEach((k) => gesehen.add(k));
      const aktuell = p.von <= L.heute() && L.heute() <= p.bis;
      return neu.length ? `<h3 class="monatskopf">${esc(p.titel)}${aktuell ? ' · aktuell' : ''}</h3>` + neu.map((k) => karte(k)).join('') : '';
    }).join('');
    const rest = Object.keys(plan().uebungen).filter((k) => !gesehen.has(k) && !/^pause/.test(k) && (z.kind === 'max' ? ['koerperspannung', 'beweglichkeit'].includes(k) : false));
    return `<input id="suche" class="suche" type="search" placeholder="Übung suchen" aria-label="Übung suchen">${gruppen}
      ${rest.length ? '<h3 class="monatskopf">Weitere Übungen</h3>' + rest.map((k) => karte(k)).join('') : ''}`;
  }
  function karte(k) {
    const u = ue(k);
    return `<details class="karte" data-such="${esc((u.titel + ' ' + (u.text || '') + ' ' + (u.liste || []).join(' ')).toLowerCase())}"><summary><b>${esc(u.titel)}</b><span class="mut klein">${esc([u.dauer, u.rpe ? 'RPE ' + u.rpe : ''].filter(Boolean).join(' · '))}</span></summary>
      <div class="koerper">${kartenInhalt(k)}<div class="knoepfe"><button class="knopf klein" data-a="neu:${esc(k)}">Erledigt eintragen</button></div></div></details>`;
  }
  function filterUebungen(q) {
    q = q.trim().toLowerCase();
    document.querySelectorAll('details.karte').forEach((d) => { d.hidden = q && !d.dataset.such.includes(q); });
    document.querySelectorAll('h3.monatskopf').forEach((h) => {
      let n = h.nextElementSibling, sichtbar = false;
      while (n && n.tagName !== 'H3') { if (!n.hidden) sichtbar = true; n = n.nextElementSibling; }
      h.hidden = !sichtbar;
    });
  }

  // ---------- Blätter (Dialoge) ----------
  let blattOffen = false;
  function blatt(html) {
    const o = document.getElementById('blattort');
    o.innerHTML = `<div class="decke" data-a="zu-hintergrund"><div class="blatt" role="dialog" aria-modal="true">${html}</div></div>`;
    blattOffen = true;
    nachRender(o);
    const f = o.querySelector('input:not([type=radio]):not([type=checkbox]),textarea,button');
    if (f && window.matchMedia('(pointer:fine)').matches) f.focus();
  }
  function zu() { document.getElementById('blattort').innerHTML = ''; blattOffen = false; }
  const kopfZeile = (t, unter) => `<div class="kopf"><div><h2>${esc(t)}</h2>${unter ? `<div class="mut">${esc(unter)}</div>` : ''}</div><button type="button" class="icon" data-a="zu" aria-label="Schließen">${SVG.zu}</button></div>`;

  function blattKarte(k) {
    const u = ue(k);
    blatt(kopfZeile(u.titel, [u.dauer, u.rpe ? 'RPE ' + u.rpe : '', u.ort].filter(Boolean).join(' · ')) + kartenInhalt(k) +
      `<div class="knoepfe"><button class="knopf" data-a="neu:${esc(k)}">Erledigt eintragen</button></div>`);
  }

  function blattEintrag(o) {
    // o: { e (bestehend) | datum, schluessel, uebung, wahl }
    const e = o.e || {};
    const datum = e.datum || o.datum || z.datum;
    const wahl = o.wahl || null;
    const uk = e.uebung || o.uebung || (wahl ? wahl[0] : '');
    const u = uk ? ue(uk) : null;
    const kindName = kindObj(e.kind || z.kind).name;
    const alle = [...new Set((plan().plaene || []).filter((p) => p.kind === (e.kind || z.kind)).flatMap((p) => Object.values(p.tage).flat().flatMap((x) => x.u ? [x.u] : x.wahl).concat(p.extras || [], (p.ziele || []).map((x) => x.u))))].filter((k) => !/^pause$/.test(k));
    const freiWahl = !o.schluessel && !e.schluessel;
    const rpe = e.rpe || '', gef = e.gefuehl || '';
    blatt(`<form id="f-eintrag">${kopfZeile(o.e ? 'Eintrag bearbeiten' : 'Eintragen', kindName + ' · ' + L.lang(datum))}
      ${wahl ? `<label>Was wurde gemacht?</label><div class="wahlreihe">${wahl.map((k, i) => `<input type="radio" name="f-wahl" id="f-wahl-${i}" value="${esc(k)}" ${k === uk ? 'checked' : ''}><label for="f-wahl-${i}">${esc(ue(k).titel)}</label>`).join('')}</div>` : ''}
      ${freiWahl ? `<label for="f-uebung">Einheit</label><select id="f-uebung"><option value="">Andere Einheit (Text unten)</option>${alle.map((k) => `<option value="${esc(k)}" ${k === uk ? 'selected' : ''}>${esc(ue(k).titel)}</option>`).join('')}</select>
        <label for="f-titel">Bezeichnung</label><input type="text" id="f-titel" maxlength="80" value="${esc(e.titel || (u ? u.titel : ''))}" placeholder="z. B. Bouldern in der Halle">` : ''}
      <label for="f-datum">Datum</label><input type="date" id="f-datum" value="${esc(datum)}">
      <label for="f-dauer">Dauer in Minuten</label><input type="number" id="f-dauer" inputmode="numeric" min="0" max="600" step="5" value="${esc(e.dauer || minuten(u))}">
      <label>Wie anstrengend war es? (RPE)</label><div class="wahlreihe">${Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<input type="radio" name="f-rpe" id="f-rpe-${n}" value="${n}" ${String(rpe) === String(n) ? 'checked' : ''}><label for="f-rpe-${n}">${n}</label>`).join('')}</div>
      <div class="rpe-hilfe">1–2 ganz locker · 5 mittel · 7–8 hart · 10 alles gegeben</div>
      <label>Wie war's?</label><div class="wahlreihe">${[['super', 'Super'], ['gut', 'Gut'], ['zaeh', 'Zäh'], ['schmerz', 'Schmerzen']].map(([v, n]) => `<input type="radio" name="f-gef" id="f-gef-${v}" value="${v}" ${gef === v ? 'checked' : ''}><label for="f-gef-${v}">${n}</label>`).join('')}</div>
      <label for="f-notiz">Notiz</label><textarea id="f-notiz" maxlength="1000" placeholder="z. B. Boulder 3 geschafft, Finger zwickt">${esc(e.notiz || '')}</textarea>
      <p class="klein mut">Wird eingetragen von: ${esc(e.von || ichName())}${ich() ? '' : ' (in den Einstellungen festlegen)'}</p>
      <div class="knoepfe">${o.e ? `<button type="button" class="knopf zwei" data-a="loeschen:${esc(e.id)}">Löschen</button>` : ''}<button type="submit" class="knopf">Speichern</button></div></form>`);
    const f = document.getElementById('f-eintrag');
    const sel = document.getElementById('f-uebung');
    if (sel) sel.addEventListener('change', () => { if (sel.value) { const x = ue(sel.value); document.getElementById('f-titel').value = x.titel; const m = minuten(x); if (m) document.getElementById('f-dauer').value = m; } });
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const w = f.querySelector('input[name=f-wahl]:checked');
      const uebung = w ? w.value : sel ? sel.value : uk;
      const titel = (document.getElementById('f-titel') ? document.getElementById('f-titel').value.trim() : '') || (uebung ? ue(uebung).titel : 'Training');
      const r = f.querySelector('input[name=f-rpe]:checked'), g = f.querySelector('input[name=f-gef]:checked');
      const neu = {
        id: e.id || L.neueId(), kind: e.kind || z.kind, datum: document.getElementById('f-datum').value || datum,
        schluessel: e.schluessel || o.schluessel || null, uebung: uebung || null, titel,
        dauer: Number(document.getElementById('f-dauer').value) || null, rpe: r ? Number(r.value) : null, gefuehl: g ? g.value : null,
        notiz: document.getElementById('f-notiz').value.trim(), von: e.von || ichName(), zeit: new Date().toISOString(),
      };
      zu();
      S.aendere([{ art: 'eintrag', e: neu }]);
    });
  }

  function blattEinstellungen(teil) {
    const ss = daten().supplemente.slice().sort((a, b) => Number(b.aktiv) - Number(a.aktiv));
    const link = S.zugang ? location.origin + location.pathname + S.alsHash(S.zugang) : '';
    let qr = '';
    if (teil === 'qr' && link && window.qrcode) { const q = window.qrcode(0, 'M'); q.addData(link); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
    blatt(`${kopfZeile('Einstellungen')}
      <label>Dieses Handy gehört</label><div class="wahlreihe">${Object.entries(ICH).map(([id, n]) => `<input type="radio" name="f-ich" id="f-ich-${id}" value="${id}" ${ich() === id ? 'checked' : ''}><label for="f-ich-${id}">${n}</label>`).join('')}</div>
      <p class="klein mut">Steht bei jedem Eintrag dabei und legt fest, wessen Plan beim Öffnen gezeigt wird.</p>

      <h2 class="monatskopf">Supplemente</h2>
      ${ss.length ? ss.map((s) => `<div class="supp ${s.aktiv ? '' : 'vorbei'}"><div class="t"><b>${esc(s.name)}</b><small>${esc(s.kinder.map((k) => kindObj(k).name).join(' + '))} · ${s.rhythmus === '2tage' ? 'alle 2 Tage' : 'täglich'} · ab ${L.kurz(s.ab)}${s.hinweis ? ' · ' + esc(s.hinweis) : ''}${s.aktiv ? '' : ' · beendet'}</small></div>
        <button class="knopf klein zwei" data-a="suppedit:${esc(s.id)}">Ändern</button></div>`).join('') : '<p class="leer">Noch keine angelegt.</p>'}
      <div class="knoepfe"><button class="knopf zwei" data-a="suppedit:">Supplement hinzufügen</button></div>

      <h2 class="monatskopf">Weiteres Handy verbinden</h2>
      <p class="klein">Auf dem anderen Handy den QR-Code mit der Kamera scannen oder den Link schicken, dann im Browser „Zum Home-Bildschirm“ wählen.</p>
      ${qr ? `<div class="qr">${qr}</div><div class="warn">Der Code enthält den Schlüssel zum Tagebuch. Nur innerhalb der Familie weitergeben, nicht in Gruppen posten.</div>` : ''}
      <div class="knoepfe">${qr ? '' : '<button class="knopf zwei" data-a="qr">QR-Code zeigen</button>'}<button class="knopf zwei" data-a="kopiere">Link kopieren</button></div>
      <p id="kopiert" class="klein mut" aria-live="polite"></p>

      <h2 class="monatskopf">Abgleich</h2>
      <p class="klein">Status: ${esc(statusText())}${S.wartend ? ` · ${S.wartend} Änderung(en) warten auf Empfang` : ''}<br>Plan-Stand: ${esc(plan() ? L.kurz(plan().stand) + L.ausIso(plan().stand).getFullYear() : '–')} · Daten: ${esc(S.zugang ? S.zugang.r : '–')}</p>
      <div class="knoepfe"><button class="knopf zwei" data-a="abgleich">Jetzt abgleichen</button><button class="knopf zwei" data-a="abmelden">Zugang auf diesem Handy entfernen</button></div>`);
    document.querySelectorAll('input[name=f-ich]').forEach((r) => r.addEventListener('change', () => {
      S.schreib('kp.ich', r.value);
      if (r.value !== 'eltern') { z.kind = r.value; S.schreib('kp.kind', r.value); }
      zeichne();
    }));
  }

  function blattSupp(id) {
    const s = daten().supplemente.find((x) => x.id === id) || { id: '', name: '', kinder: [z.kind], rhythmus: 'taeglich', ab: L.heute(), hinweis: '', aktiv: true };
    blatt(`<form id="f-supp">${kopfZeile(s.id ? 'Supplement ändern' : 'Supplement hinzufügen')}
      ${s.id ? '' : `<div class="zeile">${['Vitamin D3', 'Omega-3', 'Kreatin', 'Magnesium'].map((n) => `<button type="button" class="chip" data-vorschlag="${n}">${n}</button>`).join('')}</div>`}
      <label for="f-sname">Name</label><input type="text" id="f-sname" maxlength="40" required value="${esc(s.name)}">
      <div id="f-swarn"></div>
      <label>Für</label><div class="wahlreihe">${plan().kinder.map((k) => `<input type="checkbox" id="f-sk-${esc(k.id)}" value="${esc(k.id)}" ${s.kinder.includes(k.id) ? 'checked' : ''}><label for="f-sk-${esc(k.id)}">${esc(k.name)}</label>`).join('')}</div>
      <label>Wie oft?</label><div class="wahlreihe"><input type="radio" name="f-srh" id="f-srh-t" value="taeglich" ${s.rhythmus !== '2tage' ? 'checked' : ''}><label for="f-srh-t">Täglich</label><input type="radio" name="f-srh" id="f-srh-2" value="2tage" ${s.rhythmus === '2tage' ? 'checked' : ''}><label for="f-srh-2">Alle 2 Tage</label></div>
      <label for="f-sab">Ab</label><input type="date" id="f-sab" value="${esc(s.ab)}">
      <label for="f-shin">Menge / Hinweis</label><input type="text" id="f-shin" maxlength="80" value="${esc(s.hinweis)}" placeholder="z. B. 1 Tropfen zum Frühstück">
      <div class="knoepfe">${s.id && s.aktiv ? '<button type="button" class="knopf zwei" data-a="suppende">Beenden</button>' : ''}${s.id && !s.aktiv ? '<button type="button" class="knopf zwei" data-a="suppwieder">Wieder aufnehmen</button>' : ''}<button type="submit" class="knopf">Speichern</button></div></form>`);
    const f = document.getElementById('f-supp'), name = document.getElementById('f-sname'), warn = document.getElementById('f-swarn');
    const pruefe = () => { warn.innerHTML = /kreatin|creatin/i.test(name.value) ? '<div class="warn">Max und Paul sind unter 18. Kreatin bitte nur nach Rücksprache mit dem Arzt, z. B. bei der Untersuchung am 08.01.</div>' : ''; };
    name.addEventListener('input', pruefe); pruefe();
    f.querySelectorAll('[data-vorschlag]').forEach((b) => b.addEventListener('click', () => { name.value = b.dataset.vorschlag; pruefe(); }));
    const speichere = (aktiv) => {
      const kinder = plan().kinder.map((k) => k.id).filter((k) => document.getElementById('f-sk-' + k).checked);
      if (!name.value.trim() || !kinder.length) { warn.innerHTML = '<div class="warn">Bitte Name und mindestens ein Kind angeben.</div>'; return; }
      const neu = { id: s.id || L.neueId(), name: name.value.trim(), kinder, rhythmus: f.querySelector('input[name=f-srh]:checked').value,
        ab: document.getElementById('f-sab').value || L.heute(), hinweis: document.getElementById('f-shin').value.trim(), aktiv };
      S.aendere([{ art: 'supp', s: neu }]);
      blattEinstellungen();
    };
    f.addEventListener('submit', (ev) => { ev.preventDefault(); speichere(true); });
    f.querySelector('[data-a=suppende]') && f.querySelector('[data-a=suppende]').addEventListener('click', (ev) => { ev.stopPropagation(); speichere(false); });
    f.querySelector('[data-a=suppwieder]') && f.querySelector('[data-a=suppwieder]').addEventListener('click', (ev) => { ev.stopPropagation(); speichere(true); });
  }

  // ---------- Einrichten ----------
  function einrichten() {
    return `<div class="einrichten"><h1>Kletter<span>plan</span></h1>
      <p>Trainingspläne, Termine und Tagebuch für Max und Paul. Die Daten liegen privat bei GitHub.</p>
      <p class="mut">Am einfachsten: auf einem schon verbundenen Handy unter Einstellungen den QR-Code zeigen und hier mit der Kamera scannen.</p>
      <form id="f-zugang"><label for="f-repo">Daten-Repository</label><input id="f-repo" type="text" value="TorbenHilmers/kletterplan-daten" autocomplete="off" autocapitalize="off" spellcheck="false">
        <label for="f-token">Schlüssel (Fine-grained Token)</label><input id="f-token" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…">
        <label>Dieses Handy gehört</label><div class="wahlreihe">${Object.entries(ICH).map(([id, n]) => `<input type="radio" name="f-ich0" id="f-ich0-${id}" value="${id}" ${ich() === id ? 'checked' : ''}><label for="f-ich0-${id}">${n}</label>`).join('')}</div>
        <p id="f-zfehler" class="klein" aria-live="polite"></p>
        <div class="knoepfe"><button class="knopf" type="submit">Verbinden</button></div></form></div>`;
  }

  // ---------- Ereignisse ----------
  app.addEventListener('submit', (ev) => {
    if (ev.target.id !== 'f-zugang') return;
    ev.preventDefault();
    const r = document.getElementById('f-repo').value.trim(), t = document.getElementById('f-token').value.trim();
    const w = document.querySelector('input[name=f-ich0]:checked');
    if (!/^[\w.-]+\/[\w.-]+$/.test(r) || !/^[\w-]{10,255}$/.test(t)) { document.getElementById('f-zfehler').textContent = 'Bitte Repository und Schlüssel prüfen.'; return; }
    if (w) { S.schreib('kp.ich', w.value); if (w.value !== 'eltern') { z.kind = w.value; S.schreib('kp.kind', w.value); } }
    S.setzeZugang({ r, t });
    zeichne();
    S.abgleich();
  });
  app.addEventListener('input', (ev) => { if (ev.target.id === 'suche') filterUebungen(ev.target.value); });
  app.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    if (!el) return;
    const [a, ...rest] = el.dataset.a.split(':'), w = rest.join(':');
    if (a === 'zu-hintergrund') { if (ev.target === el) zu(); return; }
    ev.preventDefault();
    switch (a) {
      case 'zu': zu(); break;
      case 'kind': z.kind = w; S.schreib('kp.kind', w); zeichne(); break;
      case 'ansicht': z.ansicht = w; S.schreib('kp.ansicht', w); if (w === 'tag') z.datum = L.heute(); zeichne(); window.scrollTo(0, 0); break;
      case 'tag': z.datum = w === '0' ? L.heute() : L.plus(z.datum, Number(w)); zeichne(); break;
      case 'zeige': z.datum = w; z.ansicht = 'tag'; zeichne(); window.scrollTo(0, 0); break;
      case 'woche': z.mo = w === '0' ? L.montag(L.heute()) : L.plus(z.mo, Number(w) * 7); zeichne(); break;
      case 'filter': z.filter = w; zeichne(); break;
      case 'vorbei': z.vorbei = !z.vorbei; zeichne(); break;
      case 'karte': blattKarte(w); break;
      case 'haken': {
        const p = L.tag(plan(), z.kind, z.datum).punkte.find((x) => x.schluessel === w);
        const e = eintragFuer(z.kind, z.datum, w);
        if (e) blattEintrag({ e, wahl: p && p.wahl });
        else if (p) blattEintrag({ datum: z.datum, schluessel: w, uebung: p.u, wahl: p.wahl });
        break;
      }
      case 'neu': blattEintrag({ datum: z.datum, uebung: w || '' }); break;
      case 'bearbeite': { const e = daten().eintraege.find((x) => x.id === w); if (e) blattEintrag({ e }); break; }
      case 'loeschen':
        if (el.dataset.sicher) { zu(); S.aendere([{ art: 'eintrag_weg', id: w }]); }
        else { el.dataset.sicher = '1'; el.textContent = 'Wirklich löschen?'; }
        break;
      case 'supp': {
        const s = daten().supplemente.find((x) => x.id === w);
        if (!s) break;
        const e = L.einnahme(daten(), z.kind, s.id, z.datum);
        S.aendere([e ? { art: 'einnahme_weg', kind: z.kind, supp: s.id, datum: z.datum }
          : { art: 'einnahme', e: { id: L.neueId(), kind: z.kind, supp: s.id, name: s.name, datum: z.datum, von: ichName(), zeit: new Date().toISOString() } }]);
        break;
      }
      case 'einstellungen': blattEinstellungen(); break;
      case 'qr': blattEinstellungen('qr'); break;
      case 'suppedit': blattSupp(w); break;
      case 'kopiere': {
        const link = location.origin + location.pathname + S.alsHash(S.zugang);
        const m = document.getElementById('kopiert');
        Promise.resolve().then(() => navigator.clipboard.writeText(link)).then(() => { m.textContent = 'Link kopiert. Nur in der Familie weitergeben.'; }, () => { m.textContent = 'Kopieren ging nicht. Bitte den QR-Code nutzen.'; });
        break;
      }
      case 'abgleich': S.abgleich(); break;
      case 'abmelden':
        if (el.dataset.sicher) { zu(); S.abmelden(); zeichne(); }
        else { el.dataset.sicher = '1'; el.textContent = 'Wirklich entfernen?'; }
        break;
    }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && blattOffen) zu(); });

  // Neu zeichnen, wenn sich Daten oder Abgleich ändern. Ein offenes Blatt bleibt unberührt.
  S.beiAenderung(() => {
    if (!blattOffen) return zeichne();
    const sy = document.querySelector('.sync');
    if (sy) { sy.className = 'sync ' + S.status.art; sy.lastChild.textContent = statusText(); }
  });
  // Um Mitternacht oder nach langer Pause auf den neuen Tag springen
  let zuletzt = L.heute();
  setInterval(() => { const h = L.heute(); if (h !== zuletzt) { if (z.datum === zuletzt) z.datum = h; zuletzt = h; if (!blattOffen) zeichne(); } }, 60000);

  S.pruefeLink();
  zeichne();
  S.abgleich();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
