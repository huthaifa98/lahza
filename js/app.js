/* لحظة · Lahza — منطق الموقع
   موقع ثابت بالكامل: محتوى كل لحظة يتخزن داخل الرابط نفسه (بعد علامة #)
   فما نحتاج سيرفر ولا قاعدة بيانات، ويشتغل على GitHub Pages مباشرة. */
(() => {
  'use strict';
  // منع عرض الموقع داخل إطار بموقع ثاني (clickjacking)
  if (window.top !== window.self) { try { window.top.location.replace(window.location.href); } catch (e) { document.documentElement.innerHTML = ''; return; } }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');

  const TYPES = ['apology', 'greeting', 'confession', 'event', 'wedding', 'engagement'];
  const INVITES = ['event', 'wedding', 'engagement'];
  const OCC = ['eid_fitr', 'eid_adha', 'ramadan', 'birthday', 'newyear', 'graduation', 'other'];
  const ACC = { apology: '#4a6fb0', greeting: '#8a3ffc', confession: '#d6456a', event: '#6a4cff', wedding: '#a07a40', engagement: '#b55d6b' };
  const REPLIES = { apology: ['forgive', 'talk'], confession: ['metoo', 'think'], greeting: ['thanks'], event: ['attend', 'decline'], wedding: ['attend', 'decline'], engagement: ['attend', 'decline'] };

  let lang = localStorage.getItem('lahza_lang') || 'ar';
  let timers = [], twTimer = null, current = null, cleanups = [];
  document.documentElement.classList.add('js');
  const drafts = JSON.parse(sessionStorage.getItem('lahza_drafts') || '{}');
  const sugIdx = {};

  const t = k => STR[lang][k] ?? STR.ar[k] ?? k;
  const tl = (l, k) => STR[l][k] ?? k;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // اهتزاز خفيف كإضافة بس (ما نعتمد عليه لأي معلومة)، وبعد أول لمسة حقيقية فقط
  const buzz = p => { try { if (navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(p); } catch (e) { } };

  /* ---------- أيقونات ---------- */
  const sv = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const HEART = 'M12 20s-7.5-4.6-9.4-9.3A5 5 0 0 1 12 6.2a5 5 0 0 1 9.4 4.5C19.5 15.4 12 20 12 20z';
  const ICONS = {
    apology: sv(`<path d="${HEART}"/><rect x="8" y="10.2" width="8" height="3.4" rx="1.7" transform="rotate(-35 12 11.9)"/>`),
    greeting: sv('<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/><path d="M17 3.5l.7 1.5 1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7z"/>'),
    confession: sv(`<path d="${HEART}"/>`),
    event: sv('<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14.5 6v12" stroke-dasharray="1.5 2"/>'),
    wedding: sv('<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M10.5 5.5l1.5-2 1.5 2-1.5 1.5z"/>'),
    engagement: sv('<circle cx="12" cy="15" r="6"/><path d="M9 6.5l1.5-3h3l1.5 3-3 2.5z"/>')
  };
  const ARR = '<svg class="arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  const WA = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.4z"/></svg>';
  const ORN = '<svg class="cv-orn" viewBox="0 0 120 20" fill="none" stroke="currentColor" stroke-width="1"><path d="M2 10h40M78 10h40"/><path d="M60 3l7 7-7 7-7-7z"/><circle cx="46" cy="10" r="1.6" fill="currentColor"/><circle cx="74" cy="10" r="1.6" fill="currentColor"/></svg>';

  /* ---------- حقول النماذج ---------- */
  const F = (k, o = {}) => ({ k, type: 'text', label: k, ...o });
  const lockFields = () => [
    F('unlock', { type: 'datetime-local', hint: 'hint_unlock' }),
    F('pin', { half: 1, im: 1, ph: 'ph_pin', hint: 'hint_pin' }), F('pinHint', { half: 1, ph: 'ph_pinHint' })
  ];
  const msgFields = (fromOpts = {}) => [
    F('to', { req: 1, half: 1, ph: 'ph_to' }),
    F('from', { req: 1, half: 1, ph: 'ph_from', ...fromOpts }),
    F('message', { req: 1, type: 'textarea' }),
    F('story', { type: 'textarea', noSug: 1, hint: 'hint_story', ph: 'ph_story' }),
    F('reply', { type: 'tel', hint: 'hint_reply' }),
    ...lockFields(),
    F('intro', { type: 'select', options: ['auto', 'envelope', 'cake', 'rain', 'chat', 'lanterns', 'curtain', 'ringbox'], pre: 'intro_' }),
    F('music', { type: 'select', options: ['on', 'off'], pre: 'music_' })
  ];
  const inviteTail = [
    F('date', { type: 'date', req: 1, half: 1 }), F('time', { type: 'time', half: 1 }),
    F('venue', { req: 1, ph: 'ph_venue' }), F('map', { type: 'url' }),
    F('message', { type: 'textarea', label: 'details' }),
    F('program', { type: 'textarea', noSug: 1, hint: 'hint_program', ph: 'ph_program' }),
    F('reply', { type: 'tel', label: 'rsvp', hint: 'hint_rsvp' }),
    ...lockFields(),
    F('intro', { type: 'select', options: ['auto', 'envelope', 'cake', 'rain', 'chat', 'lanterns', 'curtain', 'ringbox'], pre: 'intro_' }),
    F('music', { type: 'select', options: ['on', 'off'], pre: 'music_' })
  ];
  const FIELDS = {
    apology: msgFields(),
    greeting: (() => { const f = msgFields(); f.splice(2, 0, F('age', { type: 'number', half: 1, ph: 'ph_age' }), F('born', { type: 'date', half: 1, hint: 'hint_born' })); return f; })(),
    confession: msgFields({ req: 0, hint: 'hint_anon' }),
    event: [F('title', { req: 1, ph: 'ph_title' }), F('host', { ph: 'ph_host' }), ...inviteTail],
    wedding: [F('groom', { req: 1, half: 1 }), F('bride', { req: 1, half: 1 }), F('family', { ph: 'ph_family' }), ...inviteTail],
    engagement: [F('groom', { req: 1, half: 1, label: 'p1' }), F('bride', { req: 1, half: 1, label: 'p2' }), F('family', { ph: 'ph_family' }), ...inviteTail]
  };

  /* ---------- أدوات ---------- */
  const futureDate = days => { const d = new Date(Date.now() + days * 864e5); return d.toISOString().slice(0, 10); };
  const locale = L => (L === 'ar' ? 'ar-IQ' : 'en-GB');
  // العمر والأيام من تاريخ الميلاد (أو من العمر تقريباً)
  function lifeOf(d) {
    const b = d.born ? new Date(d.born + 'T00:00') : null;
    if (b && !isNaN(b) && b < new Date()) {
      const now = new Date(); let age = now.getFullYear() - b.getFullYear();
      if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) age--;
      return { age, days: Math.floor((now - b) / 864e5), approx: false };
    }
    const a = parseInt(d.age, 10);
    return a > 0 ? { age: a, days: Math.round(a * 365.25), approx: true } : null;
  }
  // تشفير بسيط للرمز حتى ما ينقرأ من الرابط مباشرة
  const pinHash = v => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (const ch of 'lahza|' + v) { const c = ch.charCodeAt(0); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };
  // كل المواعيد تنحسب بتوقيت بغداد (UTC+3، ماكو توقيت صيفي)، حتى الضيف اللي برا العراق يشوف العدّ الصحيح
  const TZ = 'Asia/Baghdad';
  const bgd = (date, time) => new Date(`${date}T${/^([01]\d|2[0-3]):[0-5]\d$/.test(time || '') ? time : '00:00'}:00+03:00`);
  const awayFromBaghdad = () => new Date().getTimezoneOffset() !== -180;
  const unlockAt = d => {
    const u = String(d.unlock || ''); if (!u) return 0;
    const v = /^\d+$/.test(u) ? +u : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(u) ? bgd(u.slice(0, 10), u.slice(11, 16)).getTime() : NaN;
    return isNaN(v) ? 0 : v;
  };
  const parseDT = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) return null; const x = bgd(d.date, d.time); return isNaN(x) ? null : x; };
  const tzNote = L => awayFromBaghdad() ? ` <small class="tz">${tl(L, 'tzBaghdad')}</small>` : '';

  function waNum(n) {
    let d = String(n || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('0')) d = '964' + d.slice(1);
    else if (d.length === 10 && d.startsWith('7')) d = '964' + d;
    return d.length >= 10 ? d : '';
  }
  const waLink = (num, text) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;

  // ترميز البيانات داخل الرابط (مضغوطة إذا المتصفح يدعم)
  const b64 = {
    enc: bytes => { let s = ''; bytes.forEach(b => (s += String.fromCharCode(b))); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    dec: str => { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const bin = atob(str); return Uint8Array.from(bin, c => c.charCodeAt(0)); }
  };
  async function pack(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (window.CompressionStream) {
      try {
        const out = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
        if (out.length < bytes.length) return 'z' + b64.enc(out);
      } catch (e) { /* fallback */ }
    }
    return 'b' + b64.enc(bytes);
  }
  async function unpack(s) {
    const kind = s[0]; let bytes = b64.dec(s.slice(1));
    if (kind === 'z') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else if (kind !== 'b') throw new Error('bad');
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  /* ---------- توقيع الروابط (ECDSA P-256) ----------
     الاستوديو يوقّع كل رابط بالمفتاح الخاص (موجود بس على جهازك)،
     والموقع يتحقق بالمفتاح العام؛ أي رابط مزوّر أو معدّل ما ينفتح. */
  const ENC = new TextEncoder(), ECD = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
  let privKey = null, pubKeys = null;
  const hasStudio = () => !!(window.LAHZA_KEY && window.LAHZA_KEY.d);
  async function signPayload(pl) {
    privKey ||= await crypto.subtle.importKey('jwk', window.LAHZA_KEY, ECD, false, ['sign']);
    return b64.enc(new Uint8Array(await crypto.subtle.sign(SIG, privKey, ENC.encode(pl))));
  }
  async function verifyPayload(pl, sig) {
    const list = [].concat(cfg().publicKey || []).filter(k => k && k.x);
    if (!list.length) { console.error('Lahza: no public key configured — links cannot be verified'); return false; } // يرفض بدل ما يقبل
    if (!sig || !window.crypto?.subtle) return false;
    pubKeys ||= await Promise.all(list.map(k => crypto.subtle.importKey('jwk', { kty: k.kty, crv: k.crv, x: k.x, y: k.y }, ECD, false, ['verify'])));
    const sb = b64.dec(sig), data = ENC.encode(pl);
    for (const k of pubKeys) if (await crypto.subtle.verify(SIG, k, sb, data)) return true;
    return false;
  }
  /* ---------- تشفير البطاقة المقفولة برمز (AES-GCM، والمفتاح من الرمز عبر PBKDF2) ----------
     الرابط يحمل الكلام مشفّر؛ بدون الرمز ما ينقرأ. ملاحظة صريحة: الرمز القصير يگدر مبرمج
     مصمّم يكسره بالتجربة، فالأفضل ٦ أرقام أو أكثر. */
  const PBKDF2_ITER = 210000;
  async function pinKey(pin, salt) {
    const base = await crypto.subtle.importKey('raw', ENC.encode('lahza|' + pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: PBKDF2_ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function sealSecret(obj, pin) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pinKey(pin, salt), ENC.encode(await pack(obj))));
    const all = new Uint8Array(28 + ct.length); all.set(salt); all.set(iv, 16); all.set(ct, 28);
    return b64.enc(all);
  }
  async function openSecret(enc, pin) {
    const all = b64.dec(enc); if (all.length < 45) throw new Error('short');
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(16, 28) }, await pinKey(pin, all.slice(0, 16)), all.slice(28));
    return sanitize(await unpack(new TextDecoder().decode(pt)));
  }
  // الحقول اللي تبقى ظاهرة بالبطاقة المشفّرة (تلزم قبل إدخال الرمز)
  const PUBLIC_KEYS = ['t', 'l', 'to', 'pinL', 'pinHint', 'unlock', 'intro', 'music'];

  // نقبل بس الحقول المعروفة، نصوص قصيرة
  const KEYS = new Set(['t', 'l', 'occasion', 'pinH', 'pinL', 'enc', ...Object.values(FIELDS).flat().map(f => f.k)]);
  KEYS.delete('pin');
  function sanitize(o) {
    const out = {};
    if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
    for (const k of KEYS) {
      const v = Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
      if (typeof v === 'string' || typeof v === 'number') out[k] = String(v).slice(0, k === 'enc' ? 12000 : 1500);
    }
    return out;
  }
  function siteBase() {
    const b = String(cfg().siteUrl || '').trim();
    if (/^https:\/\//i.test(b)) return b.replace(/\/?$/, '/');
    return location.origin + location.pathname.replace(/[^/]*$/, '');
  }

  function setDocLang(l) {
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  }

  /* ---------- مؤثرات الخلفية ---------- */
  function particles(type, count) {
    const R = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
    const cfg = { apology: ['dot', 16], greeting: ['balloon', 14], confession: ['heart', 16], event: ['confetti', 30], wedding: ['petal', 16], engagement: ['petal', 16] }[type];
    const n = count ?? cfg[1];
    const conf = ['#c4f25a', '#8b7bff', '#ff6b9a', '#ffd166', '#5ee0ff'];
    let out = '';
    for (let i = 0; i < n; i++) {
      const base = `left:${R(2, 96)}%;animation-duration:${R(8, 16)}s;animation-delay:-${R(0, 16)}s;`;
      switch (cfg[0]) {
        case 'star': out += `<i class="fx fx-tw" style="left:${R(2, 96)}%;top:${R(2, 94)}%;font-size:${R(6, 14)}px;animation-duration:${R(2, 5)}s;animation-delay:-${R(0, 5)}s">✦</i>`; break;
        case 'heart': out += `<i class="fx fx-up fx-heart" style="${base}font-size:${R(9, 22)}px">♥</i>`; break;
        case 'dot': { const s = R(3, 9); out += `<i class="fx fx-up fx-dot" style="${base}width:${s}px;height:${s}px"></i>`; break; }
        case 'confetti': out += `<i class="fx fx-down" style="${base}width:${R(5, 8)}px;height:${R(9, 14)}px;background:${conf[i % conf.length]};border-radius:2px"></i>`; break;
        case 'balloon': { const w = +R(16, 26); out += `<i class="fx fx-up fx-balloon" style="${base}width:${w}px;height:${(w * 1.2).toFixed(1)}px;--bc:${conf[i % conf.length]}"></i>`; break; }
        case 'petal': out += `<i class="fx fx-down fx-petal" style="${base}width:${R(9, 15)}px;height:${R(6, 10)}px"></i>`; break;
      }
    }
    return out;
  }

  /* ---------- البطاقة (نفس القالب للمعاينة والعرض) ---------- */
  function messageBody(d, L, s) {
    const heading = d.t === 'greeting' ? s('occH_' + (OCC.includes(d.occasion) ? d.occasion : 'birthday')) : s('h_' + d.t);
    const n = waNum(d.reply), asks = d.t === 'apology' || d.t === 'confession';
    const actions = n && !asks ? REPLIES[d.t].map((k, i) => `<a class="cv-btn ${i === 0 ? 'solid' : ''}" target="_blank" rel="noopener" href="${waLink(n, s('rt_' + k))}">${s('rb_' + k)}</a>`).join('') : '';
    const ask = asks ? `<div class="ask" data-ask><p class="ask-q">${s('ask_' + d.t)}</p><div class="ask-btns"><button type="button" class="cv-btn solid" data-yes>${s('yes_' + d.t)}</button><button type="button" class="cv-btn ask-no" data-no>${s('no_' + d.t)}</button></div></div>` : '';
    return `
      <div class="cv-icon">${ICONS[d.t]}</div>
      ${d.to ? `<p class="cv-eyebrow">${s('toLbl')} ${esc(d.to)}</p>` : ''}
      <h1 class="cv-title">${esc(heading)}</h1>
      ${d.t === 'greeting' && lifeOf(d) ? `<div class="cv-age"><b>${new Intl.NumberFormat(locale(L)).format(lifeOf(d).age)}</b><span>${s('candles')} 🕯️</span></div>` : ''}
      <div class="cv-divider"></div>
      <p class="cv-message">${esc(d.message)}</p>
      <p class="cv-sign">${d.from ? esc(d.from) : s('anonymous')}</p>
      ${d.t === 'greeting' && n ? `<div class="wish" data-wish><p class="wish-q">${s('wishQ')} ${d.from ? esc(d.from) : ''} 🌠</p><textarea maxlength="220" rows="2" placeholder="${esc(s('wishPh'))}"></textarea><button type="button" class="cv-btn solid" data-wishsend>${WA}${s('wishSend')}</button></div>` : ''}
      ${actions ? `<div class="cv-actions">${actions}</div>` : ''}
      ${ask}`;
  }

  function inviteBody(d, L, s) {
    if (d.t === 'event') return eventBody(d, L, s);
    const dt = parseDT(d), loc = locale(L);
    let dateHTML = '', timeHTML = '';
    if (dt) {
      const f = o => new Intl.DateTimeFormat(loc, { ...o, timeZone: TZ }).format(dt);
      dateHTML = `<div class="cv-date"><div class="side">${f({ weekday: 'long' })}</div><div class="day">${f({ day: 'numeric' })}</div><div class="side">${f({ month: 'long', year: 'numeric' })}</div></div>`;
      if (d.time) timeHTML = `<p class="cv-time">${f({ hour: 'numeric', minute: '2-digit' })}${tzNote(L)}</p>`;
    }
    const head = d.t === 'event'
      ? `<p class="cv-eyebrow">${d.host ? `${esc(d.host)} ${s('invitesYou')}` : s('youreInvited')}</p><h1 class="cv-event">${esc(d.title)}</h1>`
      : `<p class="cv-eyebrow">${d.family ? esc(d.family) : s('eb_' + d.t)}</p><p class="cv-sub">${s('line_' + d.t)}</p>
         <h1 class="cv-names">${esc(d.groom)}<span class="amp">${s('and')}</span>${esc(d.bride)}</h1>`;
    const n = waNum(d.reply);
    const map = /^https?:\/\//i.test(d.map || '') ? `<a class="cv-btn" target="_blank" rel="noopener" href="${esc(d.map)}">${PIN}${s('mapBtn')}</a>` : '';
    const rsvp = n ? REPLIES[d.t].map((k, i) => `<a class="cv-btn ${i === 0 ? 'solid' : ''}" target="_blank" rel="noopener" href="${waLink(n, s('rt_' + k))}">${s('rb_' + k)}</a>`).join('') : '';
    return `
      ${ORN}
      ${head}
      <div class="cv-divider"></div>
      ${dateHTML}${timeHTML}
      ${d.venue ? `<p class="cv-venue">${PIN}<span>${esc(d.venue)}</span></p>` : ''}
      ${d.message ? `<p class="cv-message small">${esc(d.message)}</p>` : ''}
      ${programHTML(d, s)}
      ${dt ? `<div class="cv-count" data-count="${dt.getTime()}"></div>` : ''}
      <div class="cv-actions">${map}${dt ? `<button type="button" class="cv-btn" data-ics>${CAL}${s('addCal')}</button>` : ''}${rsvp}</div>`;
  }

  function programHTML(d, s) {
    const ls = String(d.program || '').split('\n').map(x => x.trim()).filter(Boolean);
    if (!ls.length) return '';
    return `<div class="program"><h3>${s('programT')}</h3><ol>${ls.map(l => {
      const m = l.match(/^([\d٠-٩]{1,2}[:.٫][\d٠-٩]{2}\s*(?:م|ص|am|pm|AM|PM)?)\s+(.+)$/);
      return `<li><b>${esc(m ? m[1] : '')}</b><span>${esc(m ? m[2] : l)}</span></li>`;
    }).join('')}</ol></div>`;
  }

  function eventBody(d, L, s) {
    const dt = parseDT(d), f = o => dt ? new Intl.DateTimeFormat(locale(L), { ...o, timeZone: TZ }).format(dt) : '—';
    const no = String(Math.abs([...String(d.title || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 9000 + 1000);
    const n = waNum(d.reply);
    const map = /^https?:\/\//i.test(d.map || '') ? `<a class="cv-btn" target="_blank" rel="noopener" href="${esc(d.map)}">${PIN}${s('mapBtn')}</a>` : '';
    const rsvp = n ? REPLIES.event.map((k, i) => `<a class="cv-btn ${i === 0 ? 'solid' : ''}" target="_blank" rel="noopener" href="${waLink(n, s('rt_' + k))}">${s('rb_' + k)}</a>`).join('') : '';
    return `
      <p class="cv-eyebrow">${d.host ? `${esc(d.host)} ${s('invitesYou')}` : s('youreInvited')}</p>
      <div class="ticket" data-tilt>
        <div class="tk-main">
          <span class="tk-label">${s('tkAdmit')}</span>
          <h1 class="cv-event">${esc(d.title)}</h1>
          <div class="tk-grid">
            <div><span>${s('f_date')}</span><b>${f({ day: 'numeric', month: 'long' })}</b></div>
            <div><span>${s('f_time')}</span><b>${d.time ? f({ hour: 'numeric', minute: '2-digit' }) : '—'}${d.time ? tzNote(L) : ''}</b></div>
            <div class="wide"><span>${s('f_venue')}</span><b>${esc(d.venue || '—')}</b></div>
          </div>
        </div>
        <div class="tk-stub"><span class="tk-day">${f({ weekday: 'short' })}</span><span class="tk-bar"></span><span class="tk-no">№ ${no}</span></div>
        <span class="tk-shine"></span>
      </div>
      ${d.message ? `<p class="cv-message small">${esc(d.message)}</p>` : ''}
      ${programHTML(d, s)}
      ${dt ? `<div class="cv-count" data-count="${dt.getTime()}"></div>` : ''}
      <div class="cv-actions">${map}${dt ? `<button type="button" class="cv-btn" data-ics>${CAL}${s('addCal')}</button>` : ''}${rsvp}</div>`;
  }

  function cardHTML(d, { cover = false, fx = true, stat = false, full = false, demo = false } = {}) {
    const L = d.l === 'en' ? 'en' : 'ar', s = k => tl(L, k);
    const inv = INVITES.includes(d.t);
    return `<div class="cv th-${d.t} ${inv ? 'invite' : 'msg'} ${stat ? 'static' : ''} ${cover ? 'sealed' : ''} ${full ? 'full' : ''} ${demo ? 'demo' : ''}" lang="${L}" dir="${L === 'ar' ? 'rtl' : 'ltr'}">
      <div class="cv-fx">${fx ? particles(d.t) : ''}</div>
      ${inv ? '<div class="cv-frame"></div>' : ''}
      <div class="cv-inner">${inv ? inviteBody(d, L, s) : messageBody(d, L, s)}</div>
      ${full ? `<div class="cv-foot">${s('madeWith')} <a href="./">${s('brand')}</a> · <a href="./">${s('orderYours')}</a></div>` : ''}
      ${cover ? `<div class="xp-layer"></div><button type="button" class="music-btn off" data-music hidden aria-label="music"><span class="eq"><i></i><i></i><i></i><i></i></span></button>` : ''}
    </div>`;
  }

  // قيم افتراضية تظهر بالمعاينة لحد ما المستخدم يكتب
  function previewData(d) {
    const L = d.l, ar = L === 'ar';
    const fb = {
      to: ar ? 'اسم الشخص' : 'Their name', from: d.t === 'confession' ? '' : (ar ? 'اسمك' : 'Your name'),
      message: TPL[L][d.t][0], title: ar ? 'اسم الفعالية' : 'Event name',
      groom: ar ? (d.t === 'wedding' ? 'العريس' : 'الخطيب') : (d.t === 'wedding' ? 'Groom' : 'Him'),
      bride: ar ? (d.t === 'wedding' ? 'العروس' : 'الخطيبة') : (d.t === 'wedding' ? 'Bride' : 'Her'),
      date: futureDate(30), time: '20:00', venue: ar ? 'اسم القاعة — بغداد' : 'Venue — Baghdad'
    };
    const out = { ...d };
    for (const k in fb) if (!String(out[k] ?? '').trim() && !(k === 'message' && INVITES.includes(d.t))) out[k] = fb[k];
    return out;
  }

  /* ---------- عدّاد تنازلي ---------- */
  function tickCounts() {
    $$('[data-count]').forEach(el => {
      const L = el.closest('.cv').lang, s = k => tl(L, k);
      const diff = +el.dataset.count - Date.now();
      if (diff <= 0) { el.innerHTML = `<p class="cv-today">${s(diff > -864e5 ? 'today' : 'passed')}</p>`; return; }
      const nf = new Intl.NumberFormat(locale(L));
      const parts = [[Math.floor(diff / 864e5), 'days'], [Math.floor(diff / 36e5) % 24, 'hours'], [Math.floor(diff / 6e4) % 60, 'mins'], [Math.floor(diff / 1e3) % 60, 'secs']];
      el.innerHTML = parts.map(([v, k]) => `<div><b>${nf.format(v)}</b><span>${s(k)}</span></div>`).join('');
    });
  }

  /* ---------- ملف تقويم .ics ---------- */
  function downloadICS(d) {
    const start = parseDT({ ...d, time: d.time || '18:00' }); if (!start) return;
    const end = new Date(start.getTime() + 3 * 36e5);
    const f = x => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const e = x => String(x || '').replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const L = d.l === 'en' ? 'en' : 'ar';
    const title = d.t === 'event' ? d.title : `${tl(L, 'type_' + d.t)}: ${d.groom} ${tl(L, 'and')} ${d.bride}`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lahza//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@lahza`, `DTSTAMP:${f(new Date())}`,
      `DTSTART:${f(start)}`, `DTEND:${f(end)}`, `SUMMARY:${e(title)}`, `LOCATION:${e(d.venue)}`, `DESCRIPTION:${e(d.map || '')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'lahza.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------- كتابة الرسالة حرف حرف ---------- */
  function typewrite(el) {
    const full = el.textContent;
    if (!full || reduced()) return;
    el.style.minHeight = el.offsetHeight + 'px';
    el.textContent = ''; el.classList.add('typing');
    const chars = [...full]; let i = 0;
    const done = () => { clearTimeout(twTimer); el.textContent = full; el.classList.remove('typing'); };
    const step = () => {
      if (i >= chars.length) return done();
      const c = chars[i++]; el.textContent += c;
      twTimer = setTimeout(step, c === '\n' ? 260 : /[.،,!؟?…]/.test(c) ? 200 : 34);
    };
    el.addEventListener('click', done, { once: true });
    step();
  }

  /* ---------- أجزاء مشتركة ---------- */
  const nf2 = n => new Intl.NumberFormat(locale(lang), { minimumIntegerDigits: 2 }).format(n);
  const SEAL = '<span class="seal-mark" aria-hidden="true">ل</span>';
  const NAV = [['moments', 'nav_moments'], ['opens', 'nav_opens'], ['craft', 'nav_craft'], ['faq', 'nav_faq']];
  const topbar = (home = false) => `<header class="hdr" id="hdr"><div class="hdr-in">
      <a class="brand" href="#/">${SEAL}<span>${t('brand')}</span></a>
      ${home ? `<nav class="hdr-nav" aria-label="${t('navLabel')}">${NAV.map(([id, k]) => `<button type="button" data-scroll="${id}">${t(k)}</button>`).join('')}</nav>` : ''}
      <div class="hdr-end">
        <button type="button" class="lang" data-lang aria-label="Language">${t('langBtn')}</button>
        ${home ? `<button type="button" class="btn btn-ink btn-sm" data-order="">${t('orderShort')}</button>` : ''}
      </div>
    </div></header>`;
  const blobs = '';
  const chHead = (n, title, lede) => `<header class="ch-head" data-rv><span class="ch-num tnum">${nf2(n)}</span><h2 class="ch-title">${t(title)}</h2>${lede ? `<p class="ch-lede">${t(lede)}</p>` : ''}</header>`;

  /* ---------- نماذج حية لكل نوع ---------- */
  function sample(type, L) {
    const ar = L === 'ar', T = TPL[L][type], demo = '07700000000', map = 'https://maps.google.com';
    const data = {
      apology: { to: ar ? 'مريم' : 'Maryam', from: ar ? 'أحمد' : 'Ahmed', message: T[1], reply: demo,
        story: ar ? 'أعرف إني زعلتك…\nوكل ساعة مرّت بدون ما نحچي چانت ثقيلة\nفحبيت أگولها بطريقة تليق بيك' : 'I know I upset you…\nEvery hour without talking felt heavy\nSo I wanted to say it in a way worthy of you' },
      greeting: { occasion: 'birthday', to: ar ? 'سارة' : 'Sara', from: ar ? 'زينب' : 'Zainab', born: (() => { const n = new Date(); return `${n.getFullYear() - 25}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; })(), message: T[0], reply: demo,
        unlock: String(Date.now() + 11000), pin: '0770', pinHint: ar ? 'أول ٤ أرقام من رقم تلفوني 😉 — للتجربة: 0770' : 'First 4 digits of my number 😉 — demo: 0770' },
      confession: { to: ar ? 'نور' : 'Noor', message: T[0], reply: demo,
        story: ar ? 'من أول مرة حچينا…\nصرت أنتظر رسايلك بدون ما أحس\nواليوم قررت ما أسكت' : 'Ever since we first talked…\nI started waiting for your messages without noticing\nAnd today I decided not to stay quiet' },
      event: { title: ar ? 'حفلة تخرّج دفعة 2026' : 'Class of 2026 Graduation', host: ar ? 'طلاب كلية الهندسة' : 'The Engineering Class', date: futureDate(40), time: '20:00', venue: ar ? 'نادي الصيد — بغداد' : 'Al-Sayd Club — Baghdad', map, message: T[1], reply: demo,
        program: ar ? '8:00 م الاستقبال\n8:30 م كلمة الدفعة\n9:00 م الحفل والموسيقى' : '8:00 PM Welcome\n8:30 PM Class speech\n9:00 PM Party & music' },
      wedding: { groom: ar ? 'علي' : 'Ali', bride: ar ? 'زهراء' : 'Zahraa', family: ar ? 'عائلة الموسوي وعائلة الجبوري' : 'The Mousawi & Jubouri families', date: futureDate(45), time: '19:30', venue: ar ? 'قاعة الماسة — بغداد' : 'Al-Masa Hall — Baghdad', map, message: T[0], reply: demo,
        program: ar ? '7:30 م استقبال الضيوف\n8:30 م زفة العروسين\n9:30 م العشاء\n10:30 م قطع الكيك' : '7:30 PM Guests arrive\n8:30 PM The zaffa\n9:30 PM Dinner\n10:30 PM Cake cutting' },
      engagement: { groom: ar ? 'مصطفى' : 'Mustafa', bride: ar ? 'رقية' : 'Ruqaya', family: ar ? 'عائلة الكعبي' : 'The Kaabi family', date: futureDate(25), time: '19:00', venue: ar ? 'فندق بابل — بغداد' : 'Babylon Hotel — Baghdad', map, message: T[0], reply: demo }
    }[type];
    return { t: type, l: L, ...data };
  }

  const cfg = () => window.LAHZA || {};
  const price = k => String(cfg().prices?.[k] || '').trim();

  /* ---------- الصفحة الرئيسية: قصة بفصول ---------- */
  const ART = [
    () => `<div class="art-chat"><div class="bub">${t('art_hi')}<small>9:41</small></div><div class="bub me">${t('art_msg')}<span class="bub-link"><b>${t('brand')}</b><span>lahza / #/m/…</span></span><small>9:42 ✓✓</small></div></div>`,
    () => `<div class="art-seal"><span class="art-env"></span><span class="art-ring"></span><span class="seal-mark lg">ل</span></div>`,
    () => `<div class="art-card" lang="${lang}"><small>${t('art_to')}</small><b>${t('art_h')}</b><i></i><p>${t('art_p')}</p><em>${t('art_sign')}</em></div>`
  ];

  function homeRoute() {
    const hasPrices = TYPES.some(k => price(k));
    const ig = String(cfg().instagram || '').replace(/^@/, '').trim();
    let ch = 0;
    app.innerHTML = `${topbar(true)}
    <main id="main">
      <section class="hero">
        <div class="hero-text">
          <p class="kicker" data-rv style="--d:0">${t('h_kicker')}</p>
          <h1>${t('h_title').split('|').map((x, i) => `<span class="ln"><span style="--d:${i}">${x}</span></span>`).join('')}</h1>
          <p class="lede" data-rv style="--d:1">${t('h_lede')}</p>
          <div class="hero-cta" data-rv style="--d:2">
            <button type="button" class="btn btn-ink" data-order="">${WA}${t('orderCta')}</button>
            <button type="button" class="btn btn-line" data-scroll="moments">${t('h_browse')} ${ARR}</button>
          </div>
        </div>
        <figure class="hero-stage" data-rv style="--d:3">
          <div class="phone"><div class="phone-screen" id="heroScreen" aria-hidden="true"></div></div>
          <figcaption class="hero-cap"><span class="tnum" id="heroN"></span><b id="heroT"></b></figcaption>
        </figure>
      </section>
      <p class="occasions" data-rv>${TYPES.map(k => `<span>${t('occ_short_' + k)}</span>`).join('')}</p>

      <section class="ch wrap" id="moments">
        ${chHead(++ch, 'm_title', 'm_lede')}
        <div class="moments-grid">
          <ol class="moments">${TYPES.map((k, i) => `<li class="moment" data-k="${k}" data-rv style="--d:${i}">
            <a class="m-link" href="#/demo/${k}">
              <span class="m-num tnum">${nf2(i + 1)}</span>
              <span class="m-swatch th-${k}" aria-hidden="true">${ICONS[k]}</span>
              <span class="m-main">
                <span class="m-name">${t('type_' + k)}${price(k) ? `<span class="m-price">${esc(price(k))}</span>` : ''}</span>
                <span class="m-desc">${t('mom_' + k)}</span>
                <span class="m-opens">${t('opensBy')} <i>${t('opens_' + k)}</i></span>
              </span>
              <span class="m-go" aria-hidden="true">${ARR}</span>
            </a></li>`).join('')}</ol>
          <aside class="moments-peek" aria-hidden="true">
            <div class="phone"><div class="phone-screen" id="peekScreen"></div></div>
            <p class="peek-cap">${t('peekCap')}</p>
          </aside>
        </div>
      </section>

      <section class="ch wrap" id="opens">
        ${chHead(++ch, 'o_title', 'o_lede')}
        <div class="scene-grid">
          <ol class="beats">${[1, 2, 3].map(n => `<li class="beat${n === 1 ? ' on' : ''}" data-beat="${n}">
            <span class="beat-n tnum">${nf2(n)}</span><h3>${t('b' + n + '_t')}</h3><p>${t('b' + n + '_d')}</p>
            <div class="art" aria-hidden="true">${ART[n - 1]()}</div></li>`).join('')}</ol>
          <div class="stage-frame" aria-hidden="true">${[1, 2, 3].map(n => `<div class="art-panel${n === 1 ? ' on' : ''}" data-panel="${n}"><div class="art">${ART[n - 1]()}</div></div>`).join('')}</div>
        </div>
      </section>

      <section class="ch wrap" id="craft">
        <div class="craft-grid">
          <div class="craft-intro">
            ${chHead(++ch, 'c_title', 'c_lede')}
            <button type="button" class="btn btn-ink" data-order="custom" data-rv>${WA}${t('customCta')}</button>
          </div>
          <div>
            <p class="spec-t" data-rv>${t('c_specT')}</p>
            <ol class="spec">${t('c_spec').split('|').map((x, i) => `<li data-rv style="--d:${i % 2}"><span class="tnum">${nf2(i + 1)}</span>${x}</li>`).join('')}</ol>
            <p class="spec-t" data-rv>${t('c_ideasT')}</p>
            <ul class="ideas">${t('c_ideas').split('|').map(x => { const [a, b] = x.split('::'); return `<li data-rv><b>${a}</b><span>${b}</span></li>`; }).join('')}</ul>
          </div>
        </div>
      </section>

      <section class="ch wrap" id="process">
        ${chHead(++ch, 'p_title')}
        <ol class="process">${[1, 2, 3].map(n => `<li class="proc" data-rv style="--d:${n - 1}"><span class="proc-n tnum">${new Intl.NumberFormat(locale(lang)).format(n)}</span><h3>${t('p' + n + '_t')}</h3><p>${t('p' + n + '_d')}</p></li>`).join('')}</ol>
      </section>

      ${hasPrices ? `<section class="ch wrap" id="prices">
        ${chHead(++ch, 'pricesTitle', 'pricesSub')}
        <ul class="price-list" data-rv>${TYPES.filter(price).map(k => `<li><b>${t('type_' + k)}</b><i></i><span>${esc(price(k))}</span></li>`).join('')}</ul>
      </section>` : ''}

      <section class="ch wrap" id="faq">
        <div class="faq-grid">
          ${chHead(++ch, 'f_title', 'f_lede')}
          <div class="faq" data-rv>${[1, 2, 3, 4, 5, 6].map(i => `<details><summary>${t('q' + i)}</summary><div class="ans"><p>${t('a' + i)}</p></div></details>`).join('')}</div>
        </div>
      </section>

      <section class="closing">
        <div data-rv>
          <span class="seal-mark lg" aria-hidden="true">ل</span>
          <h2>${t('end_t')}</h2>
          <p>${t('end_d')}</p>
          <button type="button" class="btn btn-paper" data-order="">${WA}${t('orderCta')}</button>
        </div>
      </section>
    </main>

    <footer class="foot"><div class="foot-in">
      <a class="brand" href="#/">${SEAL}<span>${t('brand')}</span></a>
      <span>${t('foot_tag')}</span>
      <nav class="foot-links" aria-label="${t('navLabel')}">
        <button type="button" data-scroll="moments">${t('nav_moments')}</button>
        <button type="button" data-scroll="faq">${t('nav_faq')}</button>
        <button type="button" data-order="">${t('contact')}</button>
        ${ig ? `<a target="_blank" rel="noopener" href="https://instagram.com/${encodeURIComponent(ig)}">${t('instagram')}</a>` : ''}
      </nav>
      <div class="foot-line"><span>© ${new Date().getFullYear()} ${t('brand')}</span><span>${t('footLine')}</span></div>
    </div></footer>`;

    // الهاتف بالافتتاحية: البطاقات تتبدّل
    const screen = $('#heroScreen'), hn = $('#heroN'), ht = $('#heroT'); let i = 0;
    const show = () => {
      const k = TYPES[i % TYPES.length];
      screen.innerHTML = cardHTML(sample(k, lang), { stat: true });
      hn.textContent = `${nf2(i % TYPES.length + 1)} / ${nf2(TYPES.length)}`;
      ht.textContent = t('type_' + k);
      tickCounts();
    };
    show();
    timers.push(setInterval(() => {
      screen.classList.add('swap'); ht.style.opacity = 0;
      setTimeout(() => { i++; show(); screen.classList.remove('swap'); ht.style.opacity = 1; }, 500);
    }, 5000));
    timers.push(setInterval(tickCounts, 1000));

    // معاينة اللحظة عند المرور عليها (كمبيوتر)
    const peek = $('#peekScreen'), wide = matchMedia('(min-width: 1081px)');
    let cur = '';
    const setPeek = k => {
      if (k === cur || !wide.matches) return; cur = k;
      $$('.moment').forEach(m => m.classList.toggle('on', m.dataset.k === k));
      peek.classList.add('swap');
      setTimeout(() => { peek.innerHTML = cardHTML(sample(k, lang), { stat: true }); tickCounts(); peek.classList.remove('swap'); }, 260);
    };
    $$('.moment').forEach(m => { m.addEventListener('pointerenter', () => setPeek(m.dataset.k)); m.addEventListener('focusin', () => setPeek(m.dataset.k)); });
    if (wide.matches) { cur = TYPES[0]; peek.innerHTML = cardHTML(sample(TYPES[0], lang), { stat: true }); $('.moment')?.classList.add('on'); }

    // «شلون تنفتح»: الخطوة الفعّالة ويا التمرير
    const beatIO = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const n = e.target.dataset.beat;
      $$('.beat').forEach(b => b.classList.toggle('on', b === e.target));
      $$('.art-panel').forEach(p => p.classList.toggle('on', p.dataset.panel === n));
    }), { rootMargin: '-45% 0px -45% 0px' });
    $$('.beat').forEach(b => beatIO.observe(b));
    cleanups.push(() => beatIO.disconnect());

    revealAll();
    requestAnimationFrame(() => $('.hero')?.classList.add('in'));
  }

  // ظهور العناصر بهدوء أول ما توصل للشاشة
  function revealAll() {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('[data-rv]').forEach(el => io.observe(el));
    cleanups.push(() => io.disconnect());
  }
  // الشريط العلوي يتثبّت بخط رفيع أول ما يبدأ التمرير
  const onScroll = () => $('#hdr')?.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- صفحة النموذج الحي ---------- */
  function demoRoute(type) {
    const d = sample(type, lang);
    current = d;
    document.body.className = `viewing th-${type}`;
    app.innerHTML = cardHTML(d, { cover: true, full: true, demo: true }) +
      `<div class="demo-bar" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
        <a class="demo-back" href="#/" aria-label="${t('back')}">${ARR}</a>
        <span class="demo-tag">${t('demoBadge')} · ${t('type_' + type)}</span>
        <button type="button" class="demo-order" data-order="${type}">${t('demoLike')}</button>
      </div>`;
    $$('.cv-inner > *').forEach((c, i) => c.style.setProperty('--i', i));
    startExperience(d);
    tickCounts();
    timers.push(setInterval(tickCounts, 1000));
  }

  /* ---------- نافذة الطلب ---------- */
  function showOrder(type) {
    const sel = TYPES.includes(type) ? type : '', isCustom = type === 'custom';
    const wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML = `<form class="modal-card order-card" novalidate>
      <button type="button" class="x" data-close aria-label="close">×</button>
      <h2>${t('orderTitle')}</h2><p>${t('orderSub')}</p>
      <div class="field"><label>${t('o_type')}</label>
        <div class="type-pick">${TYPES.map(k => `<label class="pick" style="--c:${ACC[k]}"><input type="radio" name="type" value="${k}" ${k === sel ? 'checked' : ''}><span>${ICONS[k]}${t('type_' + k)}</span></label>`).join('')}</div>
      </div>
      <div class="field"><label>${t('o_style')}</label>
        <div class="seg">${['sample', 'custom'].map(v => `<label><input type="radio" name="style" value="${v}" ${(v === 'custom') === isCustom ? 'checked' : ''}><span>${t('o_style_' + v)}</span></label>`).join('')}</div>
      </div>
      <div class="row2">
        <div class="field"><label>${t('o_name')}</label><input class="input" name="name" maxlength="60"></div>
        <div class="field"><label>${t('o_when')} <span class="opt">(${t('optional')})</span></label><input class="input" type="date" name="when"></div>
      </div>
      <div class="field"><label>${t('o_lang')}</label>
        <div class="seg">${[['ar', 'العربية'], ['en', 'English'], ['both', t('o_both')]].map(([v, n]) => `<label><input type="radio" name="lang" value="${v}" ${v === lang ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
      </div>
      <div class="field"><label>${t('o_notes')} <span class="opt">(${t('optional')})</span></label><textarea class="input" name="notes" rows="3" maxlength="800" placeholder="${esc(t('o_notesPh'))}"></textarea></div>
      <button class="btn btn-wa submit-wa" type="submit">${WA}${t('o_send')}</button>
    </form>`;
    document.body.appendChild(wrap);
    const form = wrap.querySelector('form');
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) wrap.remove(); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      if (!f.type) { form.querySelector('.type-pick').classList.add('shake'); setTimeout(() => form.querySelector('.type-pick').classList.remove('shake'), 500); return; }
      const lines = [t('o_head'), '', `• ${t('o_type')}: ${t('type_' + f.type)}`, `• ${t('o_style')}: ${t('o_style_' + (f.style === 'custom' ? 'custom' : 'sample'))}`];
      if (f.name?.trim()) lines.push(`• ${t('o_name')}: ${f.name.trim()}`);
      if (/^\d{4}-\d{2}-\d{2}$/.test(f.when || '')) lines.push(`• ${t('o_when')}: ${new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(f.when + 'T12:00'))}`);
      lines.push(`• ${t('o_lang')}: ${f.lang === 'both' ? t('o_both') : f.lang === 'en' ? 'English' : 'العربية'}`);
      if (f.notes?.trim()) lines.push('', f.notes.trim());
      const msg = lines.join('\n'), biz = waNum(cfg().whatsapp);
      const href = biz ? waLink(biz, msg) : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      // معاينة الرسالة قبل ما ينفتح الواتساب
      const pv = document.createElement('div');
      pv.className = 'modal-card order-preview';
      pv.innerHTML = `<button type="button" class="x" data-close aria-label="close">×</button>
        <h2>${t('o_previewT')}</h2><p>${t('o_previewSub')}</p>
        <div class="wa-preview" dir="auto"></div>
        <a class="btn btn-wa submit-wa" target="_blank" rel="noopener" href="${esc(href)}" data-sent>${WA}${t('o_open')}</a>
        <button type="button" class="link-plain" data-back>${t('o_back')}</button>`;
      pv.querySelector('.wa-preview').textContent = msg;
      form.hidden = true; wrap.appendChild(pv);
      pv.querySelector('[data-back]').onclick = () => { pv.remove(); form.hidden = false; };
      pv.querySelector('[data-sent]').addEventListener('click', () => setTimeout(() => wrap.remove(), 300));
    });
  }

  /* ---------- الاستوديو (خاص بيك) ---------- */
  function studioRoute() {
    app.innerHTML = `${blobs}${topbar()}
    <section class="page studio">
      <h1 class="page-title">${t('studioTitle')}</h1>
      <p class="page-sub">${t('studioSub')}</p>
      <div class="studio-grid">${TYPES.map(k => `<a class="studio-item" href="#/studio/${k}" style="--c:${ACC[k]}"><span class="badge th-${k}">${ICONS[k]}</span><b>${t('type_' + k)}</b>${ARR}</a>`).join('')}</div>
    </section>`;
  }

  /* ---------- صفحة الإنشاء ---------- */
  function fieldHTML(f, d) {
    const v = d[f.k] ?? '';
    const ph = f.ph ? ` placeholder="${esc(t(f.ph))}"` : '';
    let input;
    if (f.type === 'textarea') input = `<textarea class="input" name="${f.k}" maxlength="${f.noSug ? 500 : 700}" rows="${f.noSug ? 3 : 5}"${ph}>${esc(v)}</textarea>`;
    else if (f.type === 'select') input = `<select class="input" name="${f.k}">${(f.options || OCC).map(o => `<option value="${o}" ${v === o ? 'selected' : ''}>${t((f.pre || 'occ_') + o)}</option>`).join('')}</select>`;
    else {
      const extra = f.type === 'tel' ? ' inputmode="tel" dir="ltr" placeholder="07XX XXX XXXX"' : f.type === 'url' ? ' dir="ltr" placeholder="https://maps.app.goo.gl/…"' : ph + (f.im ? ' inputmode="numeric" dir="ltr" autocomplete="off"' : '');
      input = `<input class="input" name="${f.k}" type="${f.type}" value="${esc(v)}" maxlength="${f.type === 'url' ? 500 : 80}"${extra}>`;
    }
    const opt = f.req ? '' : ` <span class="opt">(${t('optional')})</span>`;
    const label = f.type === 'textarea' && !f.noSug
      ? `<div class="label-row"><label>${t('f_' + f.label)}${opt}</label><button type="button" class="suggest" data-suggest>✦ ${t('suggest')}</button></div>`
      : `<label>${t('f_' + f.label)}${opt}</label>`;
    return `<div class="field" data-f="${f.k}">${label}${input}${f.hint ? `<p class="hint">${t(f.hint)}</p>` : ''}<p class="err-msg">${t(f.k === 'pin' ? 'pinShort' : 'required')}</p></div>`;
  }

  function fieldsHTML(type, d) {
    const fs = FIELDS[type]; let out = '';
    for (let i = 0; i < fs.length; i++) {
      if (fs[i].half && fs[i + 1]?.half) { out += `<div class="row2">${fieldHTML(fs[i], d)}${fieldHTML(fs[i + 1], d)}</div>`; i++; }
      else out += fieldHTML(fs[i], d);
    }
    return out;
  }

  const saveDrafts = () => sessionStorage.setItem('lahza_drafts', JSON.stringify(drafts));

  function createRoute(type) {
    const d = drafts[type] ||= { t: type, l: lang, ...(type === 'greeting' ? { occasion: 'birthday' } : {}) };
    app.innerHTML = `${blobs}${topbar()}
    <main class="create" style="--acc:${ACC[type]}">
      <form class="form-card" id="form" novalidate>
        <a class="back-link" href="#/studio">${ARR}${t('studioTitle')}</a>
        <div class="create-head">
          <div class="badge th-${type}">${ICONS[type]}</div>
          <div><h1>${t('type_' + type)}</h1><p>${t('desc_' + type)}</p></div>
        </div>
        <div class="field"><div class="label-row"><label>${t('cardLang')}</label>
          <div class="seg">${['ar', 'en'].map(l => `<button type="button" data-cardlang="${l}" class="${d.l === l ? 'on' : ''}">${l === 'ar' ? 'العربية' : 'English'}</button>`).join('')}</div>
        </div></div>
        ${fieldsHTML(type, d)}
        <button class="btn btn-ink submit" type="submit">${t('create')} ✨</button>
        <p class="privacy-note">${t('privacyNote')}</p>
      </form>
      <aside class="preview-col">
        <div class="phone"><div class="phone-screen" id="pv">${cardHTML(previewData(d), { stat: true })}</div></div>
        <p class="pv-label"><span class="live-dot"></span>${t('livePreview')}</p>
      </aside>
    </main>`;

    const form = $('#form');
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const cv = $('#pv .cv'), tmp = document.createElement('div');
        tmp.innerHTML = cardHTML(previewData(d), { stat: true, fx: false });
        const fresh = tmp.firstElementChild;
        cv.querySelector('.cv-inner').replaceWith(fresh.querySelector('.cv-inner'));
        cv.lang = fresh.lang; cv.dir = fresh.dir;
        tickCounts();
      });
      saveDrafts();
    };
    form.addEventListener('input', e => {
      const el = e.target; if (!el.name) return;
      if (el.name === 'pin') el.value = el.value.replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '').slice(0, 8);
      d[el.name] = el.value;
      el.closest('.field')?.classList.remove('err');
      update();
    });
    form.addEventListener('click', e => {
      const cl = e.target.closest('[data-cardlang]');
      if (cl) { d.l = cl.dataset.cardlang; $$('[data-cardlang]').forEach(b => b.classList.toggle('on', b === cl)); update(); }
      if (e.target.closest('[data-suggest]')) {
        const list = TPL[d.l][type];
        sugIdx[type] = ((sugIdx[type] ?? -1) + 1) % list.length;
        const ta = form.elements.message; ta.value = d.message = list[sugIdx[type]];
        ta.closest('.field').classList.remove('err');
        update();
      }
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      let first = null;
      FIELDS[type].forEach(f => {
        const fieldEl = form.querySelector(`[data-f="${f.k}"]`);
        const bad = !!f.req && !String(d[f.k] ?? '').trim();
        fieldEl.classList.toggle('err', bad);
        if (bad && !first) first = fieldEl;
      });
      if (first) { first.querySelector('.input').focus(); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      let clean = {};
      for (const [k, v] of Object.entries(d)) { const s = String(v ?? '').trim(); if (s) clean[k] = s; }
      if (clean.unlock && unlockAt(clean) <= Date.now()) delete clean.unlock;
      if (clean.pin) {
        const pin = clean.pin;
        if (!/^\d{4,8}$/.test(pin)) { const fe = form.querySelector('[data-f="pin"]'); fe.classList.add('err'); fe.querySelector('.input').focus(); return; }
        delete clean.pin;
        const pub = { pinL: String(pin.length) };
        PUBLIC_KEYS.forEach(k => { if (clean[k]) pub[k] = clean[k]; });
        const secret = { ...clean }; delete secret.pinHint; delete secret.unlock;
        try { pub.enc = await sealSecret(secret, pin); } catch (err) { alert(t('signErr')); return; }
        clean = pub;
      } else delete clean.pinHint;
      const pl = await pack(clean);
      let sig;
      try { sig = await signPayload(pl); } catch (err) { alert(t('signErr')); return; }
      const url = siteBase() + '#/m/' + pl + '.' + sig;
      showShare(url, d);
    });
    timers.push(setInterval(tickCounts, 1000));
  }

  function showShare(url, d) {
    const L = d.l, msg = `${tl(L, 'shareText')}\n${url}`;
    const wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true">
      <div class="ok-badge seal-mark lg" aria-hidden="true">✓</div>
      <h2>${t('ready')}</h2><p>${t('readySub')}</p>
      <div class="link-box"><input readonly value="${esc(url)}"><button type="button" data-copy>${t('copy')}</button></div>
      <div class="share-row">
        <a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${WA}${t('shareWa')}</a>
        ${navigator.share ? `<button type="button" class="btn btn-line" data-native>${t('shareMore')}</button>` : `<a class="btn btn-line" target="_blank" rel="noopener" href="${esc(url)}">${t('openIt')}</a>`}
      </div>
      ${navigator.share ? `<a class="link-plain" target="_blank" rel="noopener" href="${esc(url)}">${t('openIt')} ${ARR}</a>` : ''}
      <button type="button" class="link-plain" data-close>${t('edit')}</button>
    </div>`;
    document.body.appendChild(wrap);
    wrap.addEventListener('click', async e => {
      if (e.target === wrap || e.target.closest('[data-close]')) return wrap.remove();
      const cp = e.target.closest('[data-copy]');
      if (cp) {
        const inp = wrap.querySelector('input');
        try { await navigator.clipboard.writeText(url); } catch { inp.select(); document.execCommand('copy'); }
        cp.textContent = t('copied'); setTimeout(() => (cp.textContent = t('copy')), 1800);
      }
      if (e.target.closest('[data-native]')) { try { await navigator.share({ title: tl(L, 'brand'), text: tl(L, 'shareText'), url }); } catch { } }
    });
  }

  /* =========================================================
     التجربة التفاعلية: ظرف ← قصة ← مفاجأة ← البطاقة
     ========================================================= */
  const splitLines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
  const HEART_O = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="${HEART}"/></svg>`;
  const HEART_F = `<svg viewBox="0 0 24 24"><path d="${HEART}" fill="currentColor"/></svg>`;
  const CONF = ['#c4f25a', '#8b7bff', '#ff6b9a', '#ffd166', '#5ee0ff'];
  let xp = null, xpTimeouts = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); xpTimeouts.push(id); return id; };

  function coverName(d, s) {
    if (d.t === 'event') return esc(d.title);
    if (d.t === 'wedding' || d.t === 'engagement') return `${esc(d.groom)} ${s('and')} ${esc(d.bride)}`;
    return esc(d.to || '');
  }

  // انفجار قلوب/نجوم/قصاصات من عنصر معيّن
  function burst(el, kind = 'star', n = 26) {
    const host = $('.cv.full') || document.body, r = el.getBoundingClientRect(), hr = host.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), a = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 170;
      p.className = 'bp bp-' + kind;
      p.style.left = (r.left - hr.left + r.width / 2) + 'px';
      p.style.top = (r.top - hr.top + r.height / 2) + 'px';
      p.style.setProperty('--x', Math.cos(a) * dist + 'px');
      p.style.setProperty('--y', Math.sin(a) * dist - 50 + 'px');
      p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      p.style.fontSize = (12 + Math.random() * 14) + 'px';
      if (kind === 'confetti') p.style.background = CONF[i % CONF.length];
      else p.textContent = kind === 'heart' ? '♥' : '✦';
      host.appendChild(p);
      setTimeout(() => p.remove(), 1600);
    }
  }

  /* ---------- موسيقى هادئة تتولّد بالمتصفح (بدون ملفات) ---------- */
  const Music = {
    ctx: null, on: false, timer: null, master: null, type: null,
    scales: { apology: [0, 3, 5, 7, 10], confession: [0, 2, 3, 7, 9], greeting: [0, 2, 4, 7, 9], event: [0, 2, 4, 7, 9], wedding: [0, 2, 4, 7, 9, 11], engagement: [0, 2, 4, 7, 9] },
    base: { apology: 220, confession: 233.08, greeting: 261.63, event: 293.66, wedding: 261.63, engagement: 277.18 },
    start(type) {
      this.type = type;
      if (this.on) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx ||= new AC(); const c = this.ctx; c.resume();
        const m = c.createGain(); m.gain.setValueAtTime(0, c.currentTime); m.gain.linearRampToValueAtTime(.16, c.currentTime + 2);
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
        const dl = c.createDelay(); dl.delayTime.value = .34; const fb = c.createGain(); fb.gain.value = .35;
        m.connect(lp); lp.connect(c.destination); lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(c.destination);
        this.master = m; this.on = true;
        const sc = this.scales[type], b = this.base[type]; let step = 0, idx = 3;
        const tick = () => {
          if (!this.on) return;
          const now = c.currentTime;
          if (!this.paused && Math.random() > .2) {
            idx = Math.max(0, Math.min(sc.length * 2 - 1, idx + [-2, -1, 1, 2, 1, -1][Math.floor(Math.random() * 6)]));
            this.note(b * Math.pow(2, (sc[idx % sc.length] + 12 * Math.floor(idx / sc.length)) / 12), now, 1.9);
          }
          if (!this.paused && step % 8 === 0) this.note(b / 2, now, 3.4, .55);
          step++;
          this.timer = setTimeout(tick, type === 'event' ? 300 : 430);
        };
        tick();
        $('.music-btn')?.removeAttribute('hidden');
        $('.music-btn')?.classList.remove('off');
      } catch (e) { /* بدون صوت */ }
    },
    note(freq, t0, dur, vol = 1) {
      const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
      o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = freq; o2.frequency.value = freq * 2; g2.gain.value = .12;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.master);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.5 * vol, t0 + .015); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
      o.start(t0); o2.start(t0); o.stop(t0 + dur); o2.stop(t0 + dur);
    },
    stop() {
      this.on = false; clearTimeout(this.timer);
      const m = this.master; this.master = null;
      if (m) { try { m.gain.setTargetAtTime(0, this.ctx.currentTime, .25); } catch (e) { } setTimeout(() => m.disconnect(), 1500); }
      $('.music-btn')?.classList.add('off');
    },
    toggle() { this.on ? this.stop() : this.start(this.type); },
    // لحن «Happy Birthday» (ملكية عامة)
    birthday() {
      if (!this.on || !this.ctx) return;
      const c = this.ctx, N = { G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
      const seq = [['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2], ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
        ['G4', .75], ['G4', .25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2], ['F5', .75], ['F5', .25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2.5]];
      const beat = .4; let t = c.currentTime + .15;
      this.paused = true;
      seq.forEach(([n, d]) => { this.note(N[n], t, d * beat + .7, 1.15); t += d * beat; });
      setTimeout(() => (this.paused = false), (t - c.currentTime) * 1000 + 600);
    }
  };

  /* ---------- المراحل ---------- */
  const STAGES = {
    lock: {
      html: (d, s) => `<div class="stage stage-lock">
          <p class="cover-brand">${s('brand')}</p>
          <div class="lock-gift"><span class="gift-box"></span><span class="gift-lid"><i class="bow"></i></span><span class="lock-tag">🔒</span></div>
          <p class="gate-t">${d.to ? esc(d.to) + '، ' : ''}${s('lockT')}</p>
          <div class="lock-count"></div>
          <p class="gate-h">${s('lockH')}</p>
        </div>`,
      init(el, d, s) {
        const at = unlockAt(d), box = el.querySelector('.lock-count'), nf = new Intl.NumberFormat(locale(d.l), { minimumIntegerDigits: 2 });
        const tick = () => {
          const diff = at - Date.now();
          if (diff <= 0) {
            el.classList.add('open'); box.innerHTML = '';
            el.querySelector('.gate-t').textContent = s('lockDone'); el.querySelector('.gate-h').textContent = '';
            buzz([40, 60, 40]); burst(el.querySelector('.lock-gift'), 'confetti', 60);
            return later(nextStage, 2200);
          }
          const parts = [[Math.floor(diff / 864e5), 'days'], [Math.floor(diff / 36e5) % 24, 'hours'], [Math.floor(diff / 6e4) % 60, 'mins'], [Math.floor(diff / 1e3) % 60, 'secs']];
          const show = parts[0][0] ? parts : parts.slice(1);
          box.innerHTML = show.map(([v, k]) => `<div><b>${nf.format(v)}</b><span>${s(k)}</span></div>`).join('');
          later(tick, 1000 - (Date.now() % 1000) + 5);
        };
        tick();
        el.addEventListener('click', kick);
      }
    },
    pass: {
      html: (d, s) => {
        const len = parseInt(d.pinL, 10) || String(d.pin || '').length || 4;
        const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
        return `<div class="stage stage-pass">
          <div class="padlock"><span class="pl-shackle"></span><span class="pl-body"><i class="pl-hole"></i></span></div>
          <p class="gate-t">${s('passT')}</p>
          ${d.pinHint ? `<p class="pass-hint">💡 ${esc(d.pinHint)}</p>` : ''}
          <div class="pin-dots" dir="ltr">${'<i></i>'.repeat(len)}</div>
          <div class="keypad" dir="ltr">${keys.map(k => k ? `<button type="button" data-k="${k}">${k}</button>` : '<span></span>').join('')}</div>
        </div>`;
      },
      init(el, d, s) {
        const dots = [...el.querySelectorAll('.pin-dots i')], len = dots.length; let v = '', busy = false, fails = 0;
        const paint = () => dots.forEach((x, i) => x.classList.toggle('on', i < v.length));
        const ok = async x => {
          if (d.enc) { try { unlockSecret(await openSecret(d.enc, x)); return true; } catch { return false; } }
          return d.pin ? x === String(d.pin) : pinHash(x) === d.pinH;
        };
        const press = async k => {
          kick(); if (busy) return;
          if (k === '⌫') v = v.slice(0, -1); else if (v.length < len) v += k;
          buzz(8); paint();
          if (v.length < len) return;
          busy = true; el.classList.add('checking');
          const good = await ok(v); el.classList.remove('checking');
          if (good) {
            el.classList.add('ok'); el.querySelector('.gate-t').textContent = s('passOk');
            buzz(50); later(() => burst(el.querySelector('.padlock'), 'star', 34), 350); later(nextStage, 1700);
          } else {
            el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad');
            el.querySelector('.gate-t').textContent = s('passWrong'); buzz([30, 40, 30]);
            fails++;
            if (fails % 5 === 0) {
              let w = 30; const tt = el.querySelector('.gate-t');
              const cd = () => { if (w <= 0) { tt.textContent = s('passT'); v = ''; paint(); busy = false; return; } tt.textContent = s('passWait').replace('{n}', new Intl.NumberFormat(locale(d.l)).format(w--)); later(cd, 1000); };
              later(cd, 650);
            } else later(() => { v = ''; paint(); busy = false; }, 650);
          }
        };
        el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => press(b.dataset.k));
        el.tabIndex = -1; el.focus?.({ preventScroll: true });
        el.addEventListener('keydown', e => { const k = e.key.replace(/[٠-٩]/, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)); if (/^\d$/.test(k)) press(k); else if (k === 'Backspace') press('⌫'); });
      }
    },
    numbers: {
      html: (d, s) => {
        const life = lifeOf(d), days = life.days;
        const rows = [['🗓️', days, 'num_days'], ['💓', days * 24 * 60 * 72, 'num_beats'], ['🌬️', days * 24 * 60 * 16, 'num_breaths'], ['🌕', Math.floor(days / 29.53), 'num_moons']];
        return `<div class="stage stage-numbers">
          <p class="gate-t">${s('numT')}</p>
          <div class="nums">${rows.map(([ic, n, k], i) => `<div class="num" style="--i:${i}"><span class="num-ic">${ic}</span><b data-n="${n}">0</b><span>${s(k)}</span></div>`).join('')}</div>
          ${life.approx ? `<p class="num-note">${s('approx')}</p>` : ''}
          <p class="num-end">${s('numEnd')}</p>
          <button type="button" class="cv-btn solid num-next">${s('numNext')}</button>
        </div>`;
      },
      init(el, d) {
        const nf = new Intl.NumberFormat(locale(d.l)), bs = [...el.querySelectorAll('[data-n]')], t0 = performance.now();
        const run = ts => {
          if (!el.isConnected) return;
          let done = true;
          bs.forEach((b, i) => { const p = Math.min(1, Math.max(0, (ts - t0 - i * 350) / 1600)); if (p < 1) done = false; b.textContent = nf.format(Math.round(+b.dataset.n * (1 - Math.pow(1 - p, 3)))); });
          if (!done) requestAnimationFrame(run); else el.classList.add('done');
        };
        requestAnimationFrame(run);
        el.querySelector('.num-next').onclick = () => { kick(); nextStage(); };
      }
    },
    env: {
      html: (d, s) => {
        const mono = d.t === 'wedding' || d.t === 'engagement';
        const seal = mono ? `<span class="mono">${esc([...String(d.groom || '')][0] || '')}<i>${s('and')}</i>${esc([...String(d.bride || '')][0] || '')}</span>` : ICONS[d.t];
        return `<div class="stage stage-env">
          <p class="cover-brand">${s('brand')}</p>
          <p class="cover-kicker">${s('cover_' + d.t)}</p>
          <div class="env" data-open role="button" tabindex="0" aria-label="${s('tapOpen')}">
            <div class="env-back"></div>
            <div class="env-letter"><span class="env-letter-ic">${ICONS[d.t]}</span><span class="ln"></span><span class="ln short"></span><span class="ln"></span></div>
            <div class="env-front"><span class="env-to">${coverName(d, s)}</span></div>
            <div class="env-flap"></div>
            <span class="env-seal">${seal}</span>
          </div>
          <p class="cover-hint">${s('tapOpen')}</p>
        </div>`;
      }
    },
    cake: {
      html: (d, s) => {
        const age = parseInt(d.age, 10), n = age >= 1 && age <= 7 ? age : 5;
        return `<div class="stage stage-cake">
          <p class="gate-t">${s('cakeT')}</p>
          <div class="cake">
            <div class="candles">${Array.from({ length: n }, (_, i) => `<button type="button" class="candle" style="--h:${(2.1 + (i % 2) * .5).toFixed(1)}em;--c:${CONF[i % CONF.length]}" aria-label="${s('cakeH')}"><span class="flame"></span><span class="stick"></span></button>`).join('')}</div>
            <span class="tier t2"></span><span class="tier t1"></span><span class="plate"></span>
          </div>
          <p class="gate-h">${s('cakeH')}</p>
        </div>`;
      },
      init(el, d, s) {
        const cs = [...el.querySelectorAll('.candle')]; let out = 0;
        cs.forEach(c => c.onclick = () => {
          kick();
          if (c.classList.contains('out')) return;
          c.classList.add('out'); out++; buzz(15);
          if (out === cs.length) {
            el.classList.add('done');
            el.querySelector('.gate-t').textContent = s('cakeDone');
            el.querySelector('.gate-h').textContent = '';
            burst(el.querySelector('.cake'), 'confetti', 60);
            Music.birthday();
            later(nextStage, 4200);
          }
        });
      }
    },
    rain: {
      html: (d, s) => `<div class="stage stage-rain">
          <div class="rain">${Array.from({ length: 45 }, () => `<i style="left:${(Math.random() * 100).toFixed(1)}%;animation-duration:${(.6 + Math.random() * .6).toFixed(2)}s;animation-delay:-${(Math.random() * 2).toFixed(2)}s"></i>`).join('')}</div>
          <span class="sun"></span>
          <div class="clouds"><span class="cloud c1"></span><span class="cloud c2"></span><span class="cloud c3"></span></div>
          <div class="rain-text"><p class="gate-t">${s('rainT')}</p><p class="gate-h">${s('rainH')}</p></div>
        </div>`,
      init(el, d, s) {
        const clouds = [...el.querySelectorAll('.cloud')]; let n = 0;
        el.addEventListener('click', () => {
          kick();
          if (n >= clouds.length) return;
          clouds[n++].classList.add('gone'); buzz(15);
          if (n === clouds.length) {
            el.classList.add('clear');
            el.querySelector('.gate-t').textContent = s('rainDone');
            el.querySelector('.gate-h').textContent = '';
            later(nextStage, 2300);
          }
        });
      }
    },
    chat: {
      html: (d, s) => `<div class="stage stage-chat">
          <button type="button" class="notif"><span class="notif-ic">${ICONS[d.t]}</span><span class="notif-txt"><b>${s('brand')}</b><span>${s('cover_' + d.t)}</span></span><span class="notif-time">${s('now')}</span></button>
          <p class="gate-h">${s('tapOpenMsg')}</p>
        </div>`,
      init(el, d, s) {
        el.querySelector('.notif').onclick = () => {
          kick();
          const who = d.from || (INVITES.includes(d.t) ? (d.host || d.family || s('brand')) : s('anonymous'));
          const av = d.from ? esc([...d.from][0]) : (d.l === 'ar' ? '؟' : '?');
          el.innerHTML = `<div class="chat"><div class="chat-head"><span class="avatar">${av}</span><span><b>${esc(who)}</b><small>${s('typing')}</small></span></div><div class="chat-body"></div></div>`;
          const body = el.querySelector('.chat-body'), status = el.querySelector('.chat-head small');
          const ls = splitLines(d.story); if (!ls.length) ls.push(s('chatDefault'));
          let i = 0;
          const step = () => {
            if (i >= ls.length) { status.textContent = s('online'); later(nextStage, 2000); return; }
            const b = document.createElement('div');
            b.className = 'bubble typing-b'; b.innerHTML = '<i></i><i></i><i></i>';
            body.appendChild(b); body.scrollTop = body.scrollHeight;
            later(() => {
              b.className = 'bubble'; b.textContent = ls[i++]; buzz(10);
              body.scrollTop = body.scrollHeight;
              later(step, Math.max(1400, b.textContent.length * 45));
            }, 1100 + Math.random() * 500);
          };
          later(step, 500);
        };
      }
    },
    lanterns: {
      html: (d, s) => `<div class="stage stage-lanterns">
          <span class="moon"></span>
          <div class="lanterns">${[0, 1, 2].map(i => `<button type="button" class="lantern" style="--rope:${[4, 7, 2.5][i]}em;--d:${i * -.8}s" aria-label="${s('lanternH')}"><span class="l-rope"></span><span class="l-cap"></span><span class="l-body"><span class="l-flame"></span></span><span class="l-base"></span></button>`).join('')}</div>
          <p class="gate-t">${s('lanternT')}</p><p class="gate-h">${s('lanternH')}</p>
        </div>`,
      init(el) {
        const ls = [...el.querySelectorAll('.lantern')]; let lit = 0;
        ls.forEach(l => l.onclick = () => {
          kick();
          if (l.classList.contains('lit')) return;
          l.classList.add('lit'); lit++; buzz(15); burst(l.querySelector('.l-body'), 'star', 10);
          if (lit === ls.length) { el.classList.add('all'); later(nextStage, 1800); }
        });
      }
    },
    curtain: {
      html: (d, s) => `<div class="stage stage-curtain">
          <span class="spot"></span>
          <span class="curtain cl"></span><span class="curtain cr"></span><span class="valance"></span>
          <div class="curtain-cta"><p class="gate-t">${s('curtainT')}</p><button type="button" class="cv-btn solid">${s('curtainBtn')}</button></div>
        </div>`,
      init(el) {
        el.querySelector('.curtain-cta button').onclick = () => {
          kick(); el.classList.add('up'); buzz(30);
          later(() => burst(el.querySelector('.spot'), 'confetti', 50), 600);
          later(nextStage, 2000);
        };
      }
    },
    ringbox: {
      html: (d, s) => `<div class="stage stage-ring">
          <p class="gate-t">${s('ringT')}</p>
          <button type="button" class="ringbox" aria-label="${s('ringH')}"><span class="rb-ring"><i class="rb-gem"></i></span><span class="rb-base"></span><span class="rb-lid"></span></button>
          <p class="gate-h">${s('ringH')}</p>
        </div>`,
      init(el) {
        const b = el.querySelector('.ringbox');
        b.onclick = () => {
          kick();
          if (b.classList.contains('open')) return;
          b.classList.add('open'); buzz(40);
          later(() => burst(b.querySelector('.rb-gem'), 'star', 30), 900);
          later(nextStage, 2600);
        };
      }
    },
    story: {
      html: (d, s) => `<div class="stage stage-story">
          <div class="story-bars">${splitLines(d.story).map(() => '<i><b></b></i>').join('')}</div>
          <div class="story-ic">${ICONS[d.t]}</div>
          <p class="story-line"></p>
          <p class="story-hint">${s('tapNext')}</p>
        </div>`,
      init(el, d) {
        const ls = splitLines(d.story), bars = el.querySelectorAll('.story-bars b'), line = el.querySelector('.story-line');
        let i = -1, tm;
        const go = () => {
          clearTimeout(tm); i++;
          if (i >= ls.length) { el.onclick = null; return nextStage(); }
          const dur = Math.max(3400, ls[i].length * 85);
          bars.forEach((b, j) => { b.className = j < i ? 'done' : ''; b.style.animationDuration = ''; });
          bars[i].style.animationDuration = dur + 'ms'; void bars[i].offsetWidth; bars[i].className = 'run';
          line.classList.remove('in'); void line.offsetWidth; line.textContent = ls[i]; line.classList.add('in');
          tm = later(go, dur);
        };
        el.onclick = go;
        go();
      }
    },
    hold: {
      html: (d, s) => `<div class="stage stage-gate">
          <p class="gate-t">${s('holdT')}</p>
          <button type="button" class="hold" aria-label="${s('holdT')}"><span class="hold-o">${HEART_O}</span><span class="hold-f">${HEART_F}</span></button>
          <p class="gate-h">${s('holdH')}</p>
        </div>`,
      init(el) {
        const b = el.querySelector('.hold'); let p = 0, down = false, last = 0, done = false;
        const loop = ts => {
          if (!b.isConnected) return;
          const dt = last ? Math.min(.05, (ts - last) / 1000) : 0; last = ts;
          p = Math.min(1, Math.max(0, p + (down ? dt / 1.6 : -dt / .9)));
          b.style.setProperty('--p', p.toFixed(3));
          if (p >= 1 && !done) { done = true; b.classList.remove('down'); b.classList.add('full'); buzz(60); burst(b, 'heart', 34); later(nextStage, 1300); return; }
          requestAnimationFrame(loop);
        };
        const start = e => { e.preventDefault(); down = true; b.classList.add('down'); };
        const stop = () => { down = false; b.classList.remove('down'); };
        b.addEventListener('pointerdown', start);
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, stop));
        b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); down = true; } });
        b.addEventListener('keyup', stop);
        b.addEventListener('contextmenu', e => e.preventDefault());
        requestAnimationFrame(loop);
      }
    },
    gift: {
      html: (d, s) => `<div class="stage stage-gate">
          <p class="gate-t">${s(['eid_fitr', 'eid_adha'].includes(d.occasion) ? 'giftEid' : 'giftT')}</p>
          <button type="button" class="gift" aria-label="${s('giftH')}"><span class="gift-glow"></span><span class="gift-box"></span><span class="gift-lid"><i class="bow"></i></span></button>
          <p class="gate-h">${s('giftH')}</p>
        </div>`,
      init(el) {
        const g = el.querySelector('.gift'); let n = 0;
        g.onclick = () => {
          n++;
          if (n < 3) { g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); buzz(20); return; }
          g.onclick = null; g.classList.add('open'); buzz(50);
          burst(g, 'star', 40); later(nextStage, 1600);
        };
      }
    },
    scratch: {
      html: (d, s) => {
        const dt = parseDT(d), f = o => dt ? new Intl.DateTimeFormat(locale(d.l), o).format(dt) : '';
        return `<div class="stage stage-gate">
          <p class="gate-t">${s('scratchT')}</p>
          <div class="scratch"><div class="scratch-under"><span>${f({ weekday: 'long' })}</span><b>${f({ day: 'numeric' })}</b><span>${f({ month: 'long', year: 'numeric' })}</span></div><canvas></canvas></div>
          <p class="gate-h">${s('scratchH')}</p>
        </div>`;
      },
      init(el, d, s) {
        const wrap = el.querySelector('.scratch'), c = wrap.querySelector('canvas');
        const r = wrap.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
        c.width = r.width * dpr; c.height = r.height * dpr;
        const x = c.getContext('2d', { willReadFrequently: true }); x.scale(dpr, dpr);
        const acc = getComputedStyle(el).getPropertyValue('--accent').trim() || '#b76e79';
        const g = x.createLinearGradient(0, 0, r.width, r.height);
        g.addColorStop(0, acc); g.addColorStop(.5, '#ead2cd'); g.addColorStop(1, acc);
        x.fillStyle = g; x.fillRect(0, 0, r.width, r.height);
        x.fillStyle = 'rgba(255,255,255,.55)';
        for (let i = 0; i < 70; i++) x.fillRect(Math.random() * r.width, Math.random() * r.height, 1.6, 1.6);
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = `700 ${Math.round(r.height * .15)}px ${getComputedStyle(el).fontFamily}`;
        x.fillText(s('scratchHere'), r.width / 2, r.height / 2);
        x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = r.height * .24;
        let down = false, lastP = null, moves = 0, done = false;
        const pt = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
        const check = () => {
          const data = x.getImageData(0, 0, c.width, c.height).data; let clear = 0, tot = 0;
          for (let i = 3; i < data.length; i += 64) { tot++; if (data[i] < 40) clear++; }
          if (clear / tot > .45 && !done) { done = true; c.classList.add('clear'); buzz(50); burst(wrap, 'star', 34); later(nextStage, 2300); }
        };
        const draw = e => {
          if (!down || done) return;
          const p = pt(e); x.beginPath(); x.moveTo(...(lastP || p)); x.lineTo(...p); x.stroke(); lastP = p;
          if (++moves % 10 === 0) check();
        };
        c.addEventListener('pointerdown', e => { down = true; lastP = null; c.setPointerCapture?.(e.pointerId); draw(e); });
        c.addEventListener('pointermove', draw);
        c.addEventListener('pointerup', () => { down = false; lastP = null; check(); });
      }
    }
  };

  const INTROS = ['envelope', 'cake', 'rain', 'chat', 'lanterns', 'curtain', 'ringbox'];
  const DEFAULT_INTRO = { apology: 'rain', confession: 'chat', greeting: 'cake', event: 'curtain', wedding: 'envelope', engagement: 'ringbox' };
  function kick() {
    if (!xp || xp.kicked) return;
    xp.kicked = true;
    if (xp.d.music !== 'off') Music.start(xp.d.t);
    else { Music.type = xp.d.t; $('.music-btn')?.removeAttribute('hidden'); $('.music-btn')?.classList.add('off'); }
  }
  function startExperience(d) {
    const s = k => tl(d.l, k);
    const steps = [];
    if (unlockAt(d) > Date.now()) steps.push('lock');
    if (d.pinH || d.pin || d.enc) steps.push('pass');
    xp = { d, s, steps: steps.concat(restSteps(d)), i: 0 };
    renderStage();
  }
  function restSteps(d) {
    const intro = INTROS.includes(d.intro) ? d.intro : DEFAULT_INTRO[d.t], steps = [intro === 'envelope' ? 'env' : intro];
    if (d.t === 'greeting' && lifeOf(d)) steps.push('numbers');
    if (splitLines(d.story).length && intro !== 'chat') steps.push('story');
    const gate = { confession: 'hold', greeting: 'gift', engagement: 'scratch' }[d.t];
    if (gate && (gate !== 'scratch' || parseDT(d))) steps.push(gate);
    return steps;
  }
  // بعد الرمز الصحيح: نكمّل البيانات ونرسم البطاقة الحقيقية
  function unlockSecret(sec) {
    const d = xp.d, keep = { t: d.t, l: d.l };
    Object.assign(d, sec, keep); delete d.enc;
    const L = d.l, s = k => tl(L, k), inner = $('.cv-inner');
    if (inner) { inner.innerHTML = INVITES.includes(d.t) ? inviteBody(d, L, s) : messageBody(d, L, s); $$('.cv-inner > *').forEach((c, i) => c.style.setProperty('--i', i)); }
    document.title = cardTitle(d);
    xp.steps = xp.steps.slice(0, xp.i + 1).concat(restSteps(d));
    tickCounts();
  }
  function renderStage() {
    const layer = $('.xp-layer'); if (!layer || !xp) return;
    const k = xp.steps[xp.i];
    layer.innerHTML = STAGES[k].html(xp.d, xp.s);
    STAGES[k].init?.(layer.firstElementChild, xp.d, xp.s);
  }
  function nextStage() {
    if (!xp) return;
    xp.i++;
    if (xp.i >= xp.steps.length) return reveal();
    $('.xp-layer .stage')?.classList.add('leaving');
    later(renderStage, 450);
  }
  function openEnvelope() {
    const env = $('.env:not(.open)'); if (!env || !xp) return;
    env.classList.add('open'); buzz(30);
    kick();
    later(nextStage, 2000);
  }
  function reveal() {
    const cv = $('.cv.sealed'), layer = $('.xp-layer'); if (!cv) return;
    layer?.classList.add('gone'); later(() => layer?.remove(), 1000);
    cv.classList.remove('sealed'); cv.classList.add('opened');
    const msg = cv.classList.contains('msg') && cv.querySelector('.cv-message');
    if (msg) later(() => typewrite(msg), 900);
    initAsk(cv, xp.d);
    initWish(cv, xp.d);
    initTilt(cv);
    if (cv.classList.contains('demo')) later(showDemoHint, 3800);
  }

  /* ---------- سؤال «تسامحني؟» / «شنو رأيك؟» وزر «لا» اللي يهرب ---------- */
  function initAsk(cv, d) {
    const box = cv.querySelector('[data-ask]'); if (!box) return;
    const s = k => tl(d.l, k), no = box.querySelector('[data-no]'), yes = box.querySelector('[data-yes]');
    const teases = s('teases_' + d.t).split('|'), num = waNum(d.reply);
    let dodges = 0, soft = false;
    const dodge = e => {
      if (dodges >= teases.length) return;
      e.preventDefault(); e.stopPropagation();
      dodges++; buzz(15);
      const dx = (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * Math.min(110, innerWidth * .25));
      const dy = (Math.random() - .5) * 120;
      no.style.transform = `translate(${dx}px, ${dy}px) rotate(${(Math.random() - .5) * 18}deg)`;
      no.textContent = teases[dodges - 1];
      yes.style.transform = `scale(${1 + dodges * .1})`;
      if (dodges >= teases.length) setTimeout(() => { no.style.transform = ''; no.textContent = s('soft_' + d.t); no.classList.add('soft'); soft = true; }, 700);
    };
    no.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') dodge(e); });
    no.addEventListener('pointerdown', dodge);
    no.addEventListener('click', e => { e.preventDefault(); if (soft) finish(false); });
    yes.addEventListener('click', () => finish(true));
    function finish(ok) {
      const key = REPLIES[d.t][ok ? 0 : 1];
      if (ok) burst(yes, 'heart', 40);
      box.innerHTML = `<p class="ask-done">${s((ok ? 'doneYes_' : 'doneSoft_') + d.t)}</p>
        ${num ? `<a class="cv-btn solid" target="_blank" rel="noopener" href="${waLink(num, s('rt_' + key))}">${WA}${s('replyWa')}</a>` : ''}`;
      box.classList.add('done');
    }
  }

  // تنبيه بالنموذج: كلشي يتعدّل
  function showDemoHint() {
    if ($('.demo-hint') || !$('.demo-bar')) return;
    const h = document.createElement('div');
    h.className = 'demo-hint'; h.dir = lang === 'ar' ? 'rtl' : 'ltr';
    h.innerHTML = `<button type="button" class="x" aria-label="close">×</button>
      <b>${t('hintT')}</b><p>${t('hintD')}</p>
      <button type="button" class="hint-cta" data-order="custom">${t('hintCta')} ${ARR}</button>`;
    const close = () => { h.classList.add('out'); setTimeout(() => h.remove(), 450); };
    h.querySelector('.x').onclick = close;
    app.appendChild(h);
    later(close, 9000);
  }

  // أمنية عيد الميلاد توصل للمرسل على واتساب
  function initWish(cv, d) {
    const box = cv.querySelector('[data-wish]'); if (!box) return;
    const s = k => tl(d.l, k), ta = box.querySelector('textarea');
    box.querySelector('[data-wishsend]').onclick = () => {
      const w = ta.value.trim();
      if (!w) { ta.classList.remove('shake'); void ta.offsetWidth; ta.classList.add('shake'); ta.focus(); return; }
      window.open(waLink(waNum(d.reply), `${s('wishMsg')}\n\n«${w}» 🌠`), '_blank', 'noopener');
      burst(box, 'star', 30);
      box.innerHTML = `<p class="ask-done">${s('wishSent')}</p>`;
    };
  }

  // ميلان التذكرة ويا حركة الإصبع/الماوس
  function initTilt(cv) {
    const tk = cv.querySelector('[data-tilt]'); if (!tk || reduced()) return;
    tk.addEventListener('pointermove', e => {
      const r = tk.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      tk.style.setProperty('--ry', (px * 14).toFixed(1) + 'deg'); tk.style.setProperty('--rx', (-py * 12).toFixed(1) + 'deg');
    });
    tk.addEventListener('pointerleave', () => { tk.style.setProperty('--ry', '0deg'); tk.style.setProperty('--rx', '0deg'); });
  }

  /* ---------- صفحة عرض اللحظة ---------- */
  async function viewRoute(payload) {
    let d;
    try {
      if (payload.length > 9000) throw 0;
      const [pl, sig, extra] = payload.split('.');
      if (extra !== undefined || !(await verifyPayload(pl, sig))) throw 0;
      d = sanitize(await unpack(pl));
      if (!TYPES.includes(d.t)) throw 0;
    } catch { return invalidView(); }
    d.l = d.l === 'en' ? 'en' : 'ar';
    current = d;
    setDocLang(d.l);
    document.title = cardTitle(d);
    document.body.className = `viewing th-${d.t}`;
    app.innerHTML = cardHTML(d, { cover: true, full: true });
    $$('.cv-inner > *').forEach((c, i) => c.style.setProperty('--i', i));
    startExperience(d);
    tickCounts();
    timers.push(setInterval(tickCounts, 1000));
  }

  function cardTitle(d) {
    const who = d.enc ? d.to : INVITES.includes(d.t) ? (d.t === 'event' ? d.title : (d.groom && d.bride ? `${d.groom} ${tl(d.l, 'and')} ${d.bride}` : '')) : d.to;
    return `${tl(d.l, 'brand')} · ${who || tl(d.l, 'type_' + d.t)}`;
  }
  function openCard() { openEnvelope(); }

  function invalidView() {
    setDocLang(lang);
    app.innerHTML = `${blobs}${topbar()}<section class="invalid"><div class="badge th-apology">${ICONS.apology}</div><h1>${t('invalid')}</h1><p>${t('invalidSub')}</p><a class="btn btn-ink" href="#/">${t('home')}</a></section>`;
  }

  /* ---------- التوجيه ---------- */
  function route() {
    timers.forEach(clearInterval); timers = []; clearTimeout(twTimer);
    cleanups.forEach(f => f()); cleanups = [];
    Music.stop(); xpTimeouts.forEach(clearTimeout); xpTimeouts = []; xp = null;
    $$('.modal').forEach(m => m.remove());
    document.body.className = '';
    document.title = lang === 'ar' ? 'لحظة · كل شعور يستاهل لحظة' : 'Lahza · Every feeling deserves a moment';
    const h = location.hash.slice(1) || (hasStudio() ? '/studio' : '/');
    window.scrollTo(0, 0);
    if (h.startsWith('/m/')) return viewRoute(h.slice(3));
    setDocLang(lang);
    const m = h.match(/^\/(studio|demo)(?:\/(\w+))?/);
    if (m && m[1] === 'demo' && TYPES.includes(m[2])) return demoRoute(m[2]);
    if (m && m[1] === 'studio' && hasStudio()) { TYPES.includes(m[2]) ? createRoute(m[2]) : studioRoute(); return onScroll(); }
    homeRoute(); onScroll();
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-lang]')) {
      lang = lang === 'ar' ? 'en' : 'ar';
      localStorage.setItem('lahza_lang', lang);
      const y = window.scrollY; route(); requestAnimationFrame(() => window.scrollTo(0, y));
    }
    const sc = e.target.closest('[data-scroll]');
    if (sc) document.getElementById(sc.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' });
    if (e.target.closest('[data-open]')) openCard();
    if (e.target.closest('[data-music]')) Music.toggle();
    const od = e.target.closest('[data-order]');
    if (od) showOrder(od.dataset.order);
    if (e.target.closest('[data-ics]') && current && !e.target.closest('.static')) downloadICS(current);
  });

  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.env')) { e.preventDefault(); openCard(); } });
  window.addEventListener('hashchange', route);
  route();
})();
