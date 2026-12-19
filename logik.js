/* Reine Logik ohne Oberfläche: Datumsrechnung, Pläne, Änderungen am Tagebuch, Auswertungen. */
(function () {
  'use strict';

  // ---------- Datum (immer lokale Kalendertage als 'JJJJ-MM-TT') ----------
  const z2 = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + z2(d.getMonth() + 1) + '-' + z2(d.getDate());
  const ausIso = (s) => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t, 12); };
  const heute = () => iso(new Date());
  const plus = (s, tage) => { const d = ausIso(s); d.setDate(d.getDate() + tage); return iso(d); };
  const tageZwischen = (a, b) => Math.round((ausIso(b) - ausIso(a)) / 864e5);
  const wochentag = (s) => { const w = ausIso(s).getDay(); return w === 0 ? 7 : w; };   // Mo=1 … So=7
  const montag = (s) => plus(s, 1 - wochentag(s));
  function kw(s) {
    const d = ausIso(s); d.setDate(d.getDate() + 4 - (d.getDay() || 7));
    const j1 = new Date(d.getFullYear(), 0, 1, 12);
    return Math.ceil(((d - j1) / 864e5 + 1) / 7);
  }
  const WT = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const WTK = ['', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const MONK = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const kurz = (s) => { const d = ausIso(s); return z2(d.getDate()) + '.' + z2(d.getMonth() + 1) + '.'; };
  const lang = (s) => { const d = ausIso(s); return WT[wochentag(s)] + ', ' + d.getDate() + '. ' + MON[d.getMonth()]; };
  function relativ(s, bezug) {
    const n = tageZwischen(bezug || heute(), s);
    if (n === 0) return 'heute';
    if (n === 1) return 'morgen';
    if (n === -1) return 'gestern';
    if (n > 1) return n < 14 ? 'in ' + n + ' Tagen' : 'in ' + Math.round(n / 7) + ' Wochen';
    return 'vor ' + (-n) + ' Tagen';
  }

  // ---------- Plan ----------
  function plaeneAm(plan, kind, datum) {
    return (plan.plaene || []).filter((p) => p.kind === kind && p.von <= datum && datum <= p.bis);
  }
  /* Was steht an einem Tag an? Gibt Punkte mit stabilen Schlüsseln zurück. */
  function tag(plan, kind, datum) {
    const wt = String(wochentag(datum));
    const ps = plaeneAm(plan, kind, datum);
    const punkte = [], extras = [], ziele = [], hinweise = [], orte = [];
    ps.forEach((p, pi) => {
      (p.tage[wt] || []).forEach((e, i) => punkte.push({ schluessel: p.von + ':' + wt + ':' + i, ...e, plan: p.titel }));
      (p.extras || []).forEach((u) => extras.push(u));
      (p.ziele || []).forEach((z) => ziele.push(z));
      if (p.hinweis) hinweise.push(p.hinweis);
      if (p.ort && p.ort[wt]) orte.push(p.ort[wt]);
    });
    return { punkte, extras, ziele, hinweise, orte, plaene: ps };
  }
  function phasenAm(plan, kind, datum) {
    return ((plan.phasen || {})[kind] || []).filter((p) => p.von <= datum && datum <= p.bis);
  }
  function naechstePhase(plan, kind, datum) {
    return ((plan.phasen || {})[kind] || []).filter((p) => p.von > datum).sort((a, b) => a.von.localeCompare(b.von))[0];
  }
  function termine(plan, kind, von, bis) {
    return (plan.termine || []).filter((t) => (!kind || t.kinder.includes(kind)) && (t.bis || t.datum) >= von && t.datum <= bis)
      .sort((a, b) => a.datum.localeCompare(b.datum));
  }
  const termineAm = (plan, kind, d) => termine(plan, kind, d, d);

  // ---------- Tagebuch: Änderungen ----------
  const leer = () => ({ version: 1, eintraege: [], einnahmen: [], supplemente: [] });
  function pruefe(d) {
    if (!d || typeof d !== 'object') throw new Error('kein Tagebuch');
    return { version: 1, eintraege: Array.isArray(d.eintraege) ? d.eintraege : [], einnahmen: Array.isArray(d.einnahmen) ? d.einnahmen : [],
      supplemente: Array.isArray(d.supplemente) ? d.supplemente : [] };
  }
  function anwenden(daten, aenderungen) {
    const d = { version: 1, eintraege: daten.eintraege.slice(), einnahmen: daten.einnahmen.slice(), supplemente: daten.supplemente.slice() };
    for (const a of aenderungen) {
      if (a.art === 'eintrag') { d.eintraege = d.eintraege.filter((e) => e.id !== a.e.id); d.eintraege.push(a.e); }
      else if (a.art === 'eintrag_weg') d.eintraege = d.eintraege.filter((e) => e.id !== a.id);
      else if (a.art === 'einnahme') {
        if (!d.einnahmen.some((e) => e.kind === a.e.kind && e.supp === a.e.supp && e.datum === a.e.datum)) d.einnahmen.push(a.e);
      } else if (a.art === 'einnahme_weg') d.einnahmen = d.einnahmen.filter((e) => !(e.kind === a.kind && e.supp === a.supp && e.datum === a.datum));
      else if (a.art === 'supp') { d.supplemente = d.supplemente.filter((s) => s.id !== a.s.id); d.supplemente.push(a.s); }
    }
    d.eintraege.sort((a, b) => (a.datum + a.zeit).localeCompare(b.datum + b.zeit));
    d.einnahmen.sort((a, b) => (a.datum + a.zeit).localeCompare(b.datum + b.zeit));
    return d;
  }
  const alsDatei = (d) => JSON.stringify(d, null, 1) + '\n';

  // ---------- Supplemente ----------
  function faellig(s, datum) {
    if (!s.aktiv || datum < s.ab) return false;
    if (s.rhythmus === '2tage') return tageZwischen(s.ab, datum) % 2 === 0;
    return true;
  }
  const suppsFuer = (daten, kind) => daten.supplemente.filter((s) => s.aktiv && s.kinder.includes(kind));
  const einnahme = (daten, kind, supp, datum) => daten.einnahmen.find((e) => e.kind === kind && e.supp === supp && e.datum === datum);

  // ---------- Auswertung ----------
  const eintraegeAm = (daten, kind, datum) => daten.eintraege.filter((e) => e.kind === kind && e.datum === datum);
  function woche(daten, kind, mo) {
    const so = plus(mo, 6);
    const es = daten.eintraege.filter((e) => e.kind === kind && e.datum >= mo && e.datum <= so);
    const mitRpe = es.filter((e) => e.rpe);
    return {
      anzahl: es.length,
      minuten: es.reduce((s, e) => s + (Number(e.dauer) || 0), 0),
      rpe: mitRpe.length ? Math.round(mitRpe.reduce((s, e) => s + Number(e.rpe), 0) / mitRpe.length * 10) / 10 : null,
      last: es.reduce((s, e) => s + (Number(e.dauer) || 0) * (Number(e.rpe) || 0), 0),
    };
  }
  function zielStand(daten, kind, u, datum) {
    const mo = montag(datum), so = plus(mo, 6);
    return daten.eintraege.filter((e) => e.kind === kind && e.uebung === u && e.datum >= mo && e.datum <= so).length;
  }

  const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  window.Logik = {
    iso, ausIso, heute, plus, tageZwischen, wochentag, montag, kw, WT, WTK, MON, MONK, kurz, lang, relativ,
    tag, plaeneAm, phasenAm, naechstePhase, termine, termineAm,
    leer, pruefe, anwenden, alsDatei, faellig, suppsFuer, einnahme, eintraegeAm, woche, zielStand, neueId,
  };
})();
