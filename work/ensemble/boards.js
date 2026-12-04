/* Builds the Ensemble documentation boards. Frame shown = location.hash. */
const ic = (n, cls = '') => `<svg class="ens-icon ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const BRANDS = ['docket', 'kin', 'ligne'];
const NAME = { docket: 'Docket', kin: 'Kin', ligne: 'Ligne' };
const FONT = { docket: 'General Sans', kin: 'Young Serif', ligne: 'Big Shoulders' };
/* Platforms, people, places and numbers below match work/docket, work/kin and work/ligne case.json. Names never cross products. */
const PLATFORM = { docket: 'Web app (desktop)', kin: 'iOS app + nurse web view', ligne: 'iOS app, widgets, Live Activity' };

/* ---------- WCAG contrast, computed from live tokens ---------- */
function hexOf(v) {
  v = v.trim();
  if (v.startsWith('#')) { if (v.length === 4) v = '#' + [...v.slice(1)].map(c => c + c).join(''); return v.toUpperCase(); }
  const m = v.match(/[\d.]+/g); if (!m) return '#000000';
  return '#' + m.slice(0, 3).map(x => Math.round(+x).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function lum(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
const probe = {};
function tok(brand, name) {
  if (!probe[brand]) { const d = document.createElement('div'); d.dataset.brand = brand; d.style.display = 'none'; document.body.appendChild(d); probe[brand] = d; }
  return hexOf(getComputedStyle(probe[brand]).getPropertyValue(name));
}
function verdict(r, kind) {
  if (kind === 'ui') return r >= 3 ? ['v-ui', '3:1 UI'] : ['v-fail', 'Fail'];
  if (r >= 7) return ['v-pass', 'AAA'];
  if (r >= 4.5) return ['v-pass', 'AA'];
  return ['v-fail', 'Fill only'];
}
const fmt = r => r.toFixed(2) + ':1';
window.__contrast = [];

/* ---------- content per brand ---------- */
const C = {
  docket: {
    field: ['Co-ownership arrears', '<span class="field-value is-mono">€6,941.20</span>', 'Handwritten note, page 87'],
    chips: [['Needs you', 1], ['To confirm', 0], ['Verified', 0]],
    row: [ic('doc'), 'Deposit to bid', '€18,000 · calculated, p. 12', '<span class="badge badge-signal">' + ic('error') + 'Check this</span>'],
    banner: ['Page 87 has two totals', 'One typed, one in pen.'],
    cta: 'Confirm 12 values',
  },
  kin: {
    field: ['Check-in reminder', '<span class="field-value">9:00</span>', 'Every morning, after breakfast'],
    chips: [['Tiredness', 1], ['Mouth sores', 0], ['Pain', 0]],
    row: ['<span class="avatar avatar-sm" style="width:40px;height:40px">CM</span>', 'Claire Martin', 'Nurse · read at 10:42', ic('cr')],
    banner: ['Claire read your check-in', 'Today at 10:42 · Nurse, day unit'],
    cta: 'Start check-in',
  },
  ligne: {
    field: ['To', '<span class="field-value">Parvis de La Défense</span>', 'From Saint-Denis'],
    chips: [['Plan B', 1], ['Plan C', 0], ['Usual', 0]],
    row: [ic('train'), 'Metro 12, then 1', 'Leave 07:53 · 59 min', '<span class="badge badge-success">Runs</span>'],
    banner: ['RER B: 1 train in 3', 'Strike until 20:00 today.'],
    cta: 'Start Plan B',
  },
};
function fieldHTML(b, extra = '') {
  const f = C[b].field;
  return `<div class="field ${extra}"><label class="field-label">${f[0]}</label><div class="field-control">${f[1]}</div></div>`;
}
const chipsHTML = (b, n = 3) => C[b].chips.slice(0, n).map(([t, s]) => `<span class="chip ${s ? 'is-selected' : ''}">${s ? ic('check') : ''}${t}</span>`).join('');
function rowHTML(b, cls = '') {
  const r = C[b].row;
  const lead = r[0].startsWith('<span class="avatar') ? r[0] : `<span class="list-lead">${r[0]}</span>`;
  return `<div class="list-row ${cls}">${lead}<span class="list-body"><span class="list-title">${r[1]}</span><span class="list-sub">${r[2]}</span></span><span class="list-trail">${r[3]}</span></div>`;
}
const bannerHTML = (b, v = '') => `<div class="banner ${v}">${ic(v.includes('warning') ? 'alert' : 'info')}<div class="banner-body"><p class="banner-title">${C[b].banner[0]}</p><p class="banner-text">${C[b].banner[1]}</p></div></div>`;

/* ---------- builders ---------- */
const build = {};

build.cover = () => {
  $('#cv-cards').innerHTML = BRANDS.map(b => `
    <div class="cv-card" data-brand="${b}">
      <div class="brandname">${NAME[b]}</div>
      ${fieldHTML(b)}
      <div class="cv-chips">${chipsHTML(b, 2)}</div>
      ${bannerHTML(b)}
      <button class="btn btn-filled btn-block">${C[b].cta}</button>
    </div>`).join('');
  // guides at the shared component tops, measured from the Docket card; labels give the measured height
  const card = $('#cv-cards .cv-card'), fr = $('#cover').getBoundingClientRect();
  const marks = [['.field-control', 'field'], ['.chip', 'chip'], ['.btn', 'button']];
  $('#cover-guides').innerHTML = marks.map(([s, l]) => {
    const r = $(s, card).getBoundingClientRect(), y = r.top - fr.top;
    return `<div class="g" style="top:${y}px"></div><div class="g g2" style="top:${r.bottom - fr.top}px"></div>
      <div class="gl" style="top:${y + r.height / 2}px"><b>${Math.round(r.height)}</b>${l}</div>`;
  }).join('');
};

build.thumb = () => {
  const t = {
    docket: ['Confirm 12 values', 'Needs you', '<span class="badge badge-signal">' + ic('error') + 'Check this</span>'],
    kin: ['Start check-in', 'Tiredness', '<span class="badge badge-primary">Read by Claire</span>'],
    ligne: ['Start Plan B', 'Plan B', '<span class="badge badge-warning">' + ic('alert') + '1 train in 3</span>'],
  };
  $('#th-cards').innerHTML = BRANDS.map(b => `
    <div class="th-card" data-brand="${b}">
      <div class="brandname">${NAME[b]}</div>
      <div class="progress" style="--value:62%"><span></span></div>
      <span class="chip is-selected" style="align-self:flex-start">${ic('check')}${t[b][1]}</span>
      <div>${t[b][2]}</div>
      <button class="btn btn-filled btn-block">${t[b][0]}</button>
      <button class="btn btn-outlined btn-block">Not now</button>
    </div>`).join('');
};

build.scope = () => {
  const S = {
    docket: ['Analysts and paralegals preparing bids on seized property at court auctions in Île-de-France.', 'At a desk, a 140-page auction file open, a hearing at Bobigny in seven weeks.', 'Show each fact the AI read next to its sentence, and the name of who checked it.'],
    kin: ['People between chemotherapy sessions, the family who help them, and the nurses who follow them.', 'At home in the morning, tired, maybe nauseous, answering with one thumb.', 'Four plain questions a day. If an answer needs a call, say who to call.'],
    ligne: ['Paris commuters on strike days, works and incidents.', 'At home at 06:30, before leaving. Then walking to Metro 12 with one hand free.', 'Give one time to leave and a plan B before you reach the platform.'],
  };
  $('#scope-cards').innerHTML = BRANDS.map(b => `
    <div class="tile sc-card" data-brand="${b}">
      <div class="sc-top"><span class="nm">${NAME[b]}</span><span class="pf">${PLATFORM[b]}</span></div>
      <div class="sc-body">
        <div><div class="lab">For</div><p>${S[b][0]}</p></div>
        <div><div class="lab">The moment</div><p>${S[b][1]}</p></div>
        <div><div class="lab">The UI must</div><p style="font-weight:600">${S[b][2]}</p></div>
      </div>
    </div>`).join('');
};

build.split = () => {
  const sw = r => `<span class="sw3">${BRANDS.map(b => `<i style="background:${tok(b, r)}"></i>`).join('')}</span>`;
  $('#split-brand').innerHTML = `
    <li>Primary + on-primary ${sw('--primary')}</li>
    <li>Secondary signal ${sw('--secondary')}</li>
    <li>Signal ink, for words ${sw('--secondary-ink')}</li>
    <li>Surfaces ${sw('--surface-container')}</li>
    <li>Outlines ${sw('--outline-strong')}</li>
    <li>Focus colour ${sw('--focus')}</li>
    <li>Inverse, for toasts ${sw('--inverse-surface')}</li>
    <li>Display font <span style="display:flex;gap:10px;font-size:22px;line-height:1">
      <span style="font-family:'General Sans';font-weight:600">Aa</span><span style="font-family:'Young Serif'">Aa</span><span style="font-family:'Big Shoulders';font-weight:700">Aa</span></span></li>
    <li style="grid-template-columns:1fr"><span class="p" style="font-size:15px;line-height:22px">That’s the whole list: 24 colour and font values per brand.</span></li>`;
};

build.colour = () => {
  const groups = [
    ['Text, needs 4.5:1', [
      ['--on-surface', '--surface', 'text', 'Body text'],
      ['--on-surface-var', '--surface-dim', 'text', 'Secondary text'],
      ['--on-primary', '--primary', 'text', 'Filled button'],
      ['--on-primary-container', '--primary-container', 'text', 'Tonal button, chip'],
      ['--primary', '--surface', 'text', 'Link, text button'],
      ['--secondary', '--surface', 'text', 'Signal colour as text'],
      ['--secondary-ink', '--surface-dim', 'text', 'Signal words, the ink role'],
      ['--on-secondary', '--secondary', 'text', 'Text on signal fill'],
      ['--on-secondary-container', '--secondary-container', 'text', 'Signal badge'],
      ['--inverse-primary', '--inverse-surface', 'text', 'Toast action'],
    ]],
    ['Non-text, needs 3:1', [
      ['--outline-strong', '--surface', 'ui', 'Input border'],
      ['--focus', '--surface', 'ui', 'Focus ring'],
    ]],
  ];
  const sw = ['--primary', '--secondary', '--primary-container', '--inverse-surface'];
  let h = `<div class="ct-row ct-head"><span class="lab">Role pair<small style="display:block;margin-top:6px;color:var(--muted)">Swatches: primary, secondary,<br>primary-container, inverse</small></span>${BRANDS.map(b => `<div data-brand="${b}"><span class="nm">${NAME[b]}</span><div class="sw-row">${sw.map(r => `<span class="swx"><i style="background:${tok(b, r)}"></i><b>${tok(b, r)}</b></span>`).join('')}</div></div>`).join('')}</div>`;
  for (const [title, pairs] of groups) {
    h += `<div class="ct-sec">${title}</div>`;
    h += pairs.map(([fg, bg, kind, use], i) => `<div class="ct-row" ${i === 0 ? 'style="border-top:0"' : ''}><span class="ct-use">${use}<small>${fg.slice(2)} on ${bg.slice(2)}</small></span>${BRANDS.map(b => {
      const f = tok(b, fg), g = tok(b, bg), r = ratio(f, g), [cls, txt] = verdict(r, kind);
      window.__contrast.push({ brand: b, fg, bg, f, g, ratio: +r.toFixed(2), verdict: txt });
      const aa = kind === 'ui'
        ? `<span class="aa" style="background:${g}"><span style="width:30px;height:20px;border-radius:6px;box-shadow:inset 0 0 0 ${fg === '--focus' ? 2 : 1}px ${f}"></span></span>`
        : `<span class="aa" style="background:${g};color:${f}${b === 'kin' ? ";font-family:'General Sans'" : ''}">Aa</span>`;
      return `<div class="ct-cell">${aa}<span>${fmt(r)}</span><span class="verdict ${cls}">${txt}</span></div>`;
    }).join('')}</div>`).join('');
  }
  $('#colour-table').innerHTML = h;
};

build.fixes = () => {
  const card = (title, why, before, after) => `
    <div class="tile fx"><div><h3 class="h3">${title}</h3><p class="p" style="margin-top:4px">${why}</p></div>
      <div class="fx-pair">${before}${after}</div></div>`;
  const spec = (inner, r, kind, tag, bg = '#fff') => {
    const [cls, txt] = verdict(r, kind);
    const before = !tag.startsWith('+');
    return `<div class="fx-spec" style="background:${bg}"><div class="fx-tag">${before ? 'Before' : 'After'} · ${tag.replace('+ ', '')}</div><div>${inner}</div><div class="meta"><span>${fmt(r)}</span><span class="verdict ${cls}">${kind === 'ui' && r < 3 ? 'Fail' : (txt === 'Fill only' ? 'Fail' : txt)}</span></div></div>`;
  };
  const d = 'docket', k = 'kin';
  const c1 = card('Brand accents get an ink for words', 'Docket orange marks AI-read values, but as text on white it fails. Fills keep the orange; words use a darker ink role.',
    spec(`<span data-brand="docket" style="font:600 16px/24px 'General Sans';color:${tok(d, '--secondary')}">${ic('doc', 'ens-icon-xs')} AI read this value</span>`, ratio(tok(d, '--secondary'), '#FFFFFF'), 'text', 'secondary on surface'),
    spec(`<span data-brand="docket" style="font:600 16px/24px 'General Sans';color:${tok(d, '--secondary-ink')}">${ic('doc', 'ens-icon-xs')} AI read this value</span>`, ratio(tok(d, '--secondary-ink'), '#FFFFFF'), 'text', '+ secondary-ink'));
  const c2 = card('Kin coral is decoration only', 'Coral warms illustrations and charts. It fails even the 3:1 rule for borders, so it never carries meaning alone.',
    spec(`<span style="display:inline-flex;align-items:center;height:32px;padding:0 14px;border-radius:8px;box-shadow:inset 0 0 0 1.5px ${tok(k, '--secondary')};font:500 14px/20px 'General Sans';color:${tok(k, '--secondary')}">Tonight's reminder</span>`, ratio(tok(k, '--secondary'), '#FFFFFF'), 'text', 'secondary on surface'),
    spec(`<span class="badge" style="background:${tok(k, '--secondary-container')};color:${tok(k, '--on-secondary-container')};height:32px;padding:0 14px;font-size:14px">Tonight's reminder</span>`, ratio(tok(k, '--on-secondary-container'), tok(k, '--secondary-container')), 'text', '+ on-secondary-container'));
  const sc = tok(d, '--success-container');
  const c3 = card('Status text gets its own darker role', 'Green text on its pale container misses 4.5:1. Icons keep the base colour; text gets a darker role.',
    spec(`<span style="font:500 15px/22px 'General Sans';color:${tok(d, '--success')}">${ic('check', 'ens-icon-xs')} 12 values confirmed</span>`, ratio(tok(d, '--success'), sc), 'text', 'success on container', sc),
    spec(`<span style="font:500 15px/22px 'General Sans';color:${tok(d, '--on-success-container')}">${ic('check', 'ens-icon-xs')} 12 values confirmed</span>`, ratio(tok(d, '--on-success-container'), sc), 'text', '+ on-success-container', sc));
  const c4 = card('Inputs need an edge you can see', 'The divider grey is fine between rows. A field border marks a control, so it needs 3:1.',
    spec(`<span style="display:flex;align-items:center;height:44px;padding:0 14px;border-radius:12px;box-shadow:inset 0 0 0 1px ${tok(d, '--outline')};font:400 16px/24px 'General Sans';color:#5C5F66">Search clauses</span>`, ratio(tok(d, '--outline'), '#FFFFFF'), 'ui', 'outline on surface'),
    spec(`<span style="display:flex;align-items:center;height:44px;padding:0 14px;border-radius:12px;box-shadow:inset 0 0 0 1px ${tok(d, '--outline-strong')};font:400 16px/24px 'General Sans';color:#5C5F66">Search clauses</span>`, ratio(tok(d, '--outline-strong'), '#FFFFFF'), 'ui', '+ outline-strong'));
  $('#fix-cards').innerHTML = c1 + c2 + c3 + c4;
};


/* ===================== round 2 builders ===================== */
const SB = (t = '9:41') => `<div class="sb"><span>${t}</span><span class="sb-r">
  <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg>
  <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M1.5 4.2a9.5 9.5 0 0113 0M4 7a6 6 0 018 0"/><circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none"/></svg>
  <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2.5" y="2.5" width="17" height="8" rx="2" fill="currentColor"/><rect x="25" y="4.5" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".45"/></svg>
  </span></div><div class="island"></div>`;
const pinsHTML = (arr) => arr.map((t, i) => `<div class="note"><span class="pn">${i + 1}</span><div><b>${t[0]}</b><p>${t[1]}</p></div></div>`).join('');
const builtHTML = (arr) => `<div class="built"><span class="lab">Built only from</span>${arr.map(x => `<span class="pill">.${x}</span>`).join('')}</div>`;
const radio = (on) => `<span style="width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 ${on ? 7 : 2}px ${on ? 'var(--primary)' : 'var(--outline-strong)'};display:block"></span>`;

build.type = () => {
  const rows = [
    ['display-s', '36 / 44', 'brand', { docket: '12 need you', kin: 'Good morning, Mina.', ligne: 'Leave at 07:53' }],
    ['headline-m', '28 / 36', 'brand', { docket: 'Deposit to bid', kin: 'How are you today?', ligne: 'RER B: 1 train in 3' }],
    ['title-l', '22 / 28', 'shared', { docket: 'Lot 3, Saint-Denis', kin: 'Today’s check-in', ligne: 'Home to work' }],
    ['body-l', '16 / 24', 'shared', { docket: 'The page gives a rule, not an amount: 10% of the €180,000 starting bid.', kin: 'Claire’s team reads check-ins on weekdays, usually before noon.', ligne: 'Metro 12 and Metro 1 run normally. Leave 12 min earlier than usual.' }],
    ['label-l', '14 / 20', 'shared', { docket: 'Handwritten note · p. 87', kin: 'Read by Claire at 10:42', ligne: 'Updated 07:30' }],
    ['data', '14 / 20 mono', 'shared', { docket: '€6,941.20', kin: '38.0 °C · 8:53', ligne: '07:53 → 08:52' }],
  ];
  let h = `<div class="hd"></div>${BRANDS.map(b => `<div class="hd" data-brand="${b}" style="flex-direction:column;align-items:flex-start;gap:6px"><span style="font:var(--headline-s)">${NAME[b]}</span><span class="nm">${FONT[b]}${b === 'docket' ? ' 600' : b === 'kin' ? ' 400' : ' 700'}</span></div>`).join('')}`;
  for (const [t, size, kind, ex] of rows) {
    const cls = kind === 'brand' ? 'brandrow' : '';
    h += `<div class="tl ${cls}"><b>--${t}</b><span>${size}</span><span class="ty-tag ${kind === 'brand' ? 'tag-b' : 'tag-s'}">${kind === 'brand' ? 'brand face' : 'shared'}</span></div>`;
    h += BRANDS.map(b => `<div class="${cls}" data-brand="${b}" style="background:none"><span style="font:var(--${t});color:var(--on-surface)${t === 'body-l' ? ';max-width:290px' : ''}">${ex[b]}</span></div>`).join('');
  }
  $('#ty').innerHTML = h;
};

build.scales = () => {
  const sp = [[1, 4], [2, 8], [3, 12], [4, 16], [5, 20], [6, 24], [8, 32], [10, 40], [12, 48], [16, 64], [20, 80], [24, 96]];
  $('#sp-rows').innerHTML = sp.map(([n, v]) => `<div class="sp-row"><span>--sp-${n}</span><span>${v}</span><span><span class="bar" style="display:block;width:${v * 3.4}px;${v % 8 ? 'opacity:.4' : ''}"></span></span></div>`).join('')
    + `<p class="p" style="margin-top:14px;font-size:14px;line-height:20px">Solid bars sit on the 8 dp rhythm. Light ones are for tight internals only.</p>`;
};

/* ---------- redline helpers ---------- */
function overlay(frame) { let o = $('.rl', frame); if (!o) { o = document.createElement('div'); o.className = 'rl'; o.style.inset = '0'; frame.appendChild(o); } return o; }
function R(el, frame) { const a = el.getBoundingClientRect(), f = frame.getBoundingClientRect(); return { l: a.left - f.left, r: a.right - f.left, t: a.top - f.top, b: a.bottom - f.top, w: a.width, h: a.height }; }
function hdim(o, x1, x2, y, z = 2, pos = 'above') {
  const v = Math.round((x2 - x1) / z);
  o.insertAdjacentHTML('beforeend', `<div class="rl-line" style="left:${x1}px;top:${y}px;width:${x2 - x1}px;height:1.5px"></div>
    <div class="rl-line" style="left:${x1}px;top:${y - 6}px;width:1.5px;height:13px"></div><div class="rl-line" style="left:${x2 - 1.5}px;top:${y - 6}px;width:1.5px;height:13px"></div>
    <div class="rl-tag" style="left:${(x1 + x2) / 2}px;top:${y + (pos === 'above' ? -16 : 18)}px">${v}</div>`);
}
function vdim(o, y1, y2, x, z = 2, side = 'right', txt) {
  const v = txt || Math.round((y2 - y1) / z);
  o.insertAdjacentHTML('beforeend', `<div class="rl-line" style="left:${x}px;top:${y1}px;width:1.5px;height:${y2 - y1}px"></div>
    <div class="rl-line" style="left:${x - 6}px;top:${y1}px;width:13px;height:1.5px"></div><div class="rl-line" style="left:${x - 6}px;top:${y2 - 1.5}px;width:13px;height:1.5px"></div>
    <div class="rl-tag" style="left:${x + (side === 'right' ? 22 : -22)}px;top:${(y1 + y2) / 2}px">${v}</div>`);
}
function pin(o, n, x, y) { o.insertAdjacentHTML('beforeend', `<span class="pn" style="position:absolute;left:${x - 12}px;top:${y - 12}px">${n}</span>`); }
function tag(o, t, x, y) { o.insertAdjacentHTML('beforeend', `<div class="rl-tag" style="left:${x}px;top:${y}px;background:#fff;color:var(--red);box-shadow:inset 0 0 0 1.5px var(--red)">${t}</div>`); }

build.anatomy = () => {
  $('#an-btn').innerHTML = `<div class="an-spec" style="left:48px;top:38px" data-brand="docket"><button class="btn btn-filled" id="a-btn">${ic('check')}<span id="a-btn-l">Confirm 12 values</span></button></div>`;
  $('#an-field').innerHTML = `<div class="an-spec" style="left:56px;top:34px;width:236px" data-brand="kin"><div class="field" id="a-f"><label class="field-label" id="a-fl">Note for Mina</label><div class="field-control" id="a-fc"><span class="field-value" id="a-fv">Rest when you can</span></div><p class="field-helper" id="a-fh">Mina sees this with your name.</p></div></div>`;
  $('#an-row').innerHTML = `<div class="an-spec" style="left:40px;top:44px;width:290px" data-brand="ligne"><div class="list-row" id="a-r" style="box-shadow:0 0 0 1px var(--outline-var);border-radius:2px"><span class="list-lead" id="a-rl">${ic('train')}</span><span class="list-body" id="a-rb"><span class="list-title">Metro 12, then 1</span><span class="list-sub">Leave 07:53 · 59 min</span></span><span class="list-trail" id="a-rt"><span class="badge badge-success">Runs</span></span></div></div>`;
};
window.after = window.after || {};
window.after.anatomy = () => {
  const fr = $('#anatomy'), o = overlay(fr);
  // button
  let b = R($('#a-btn'), fr), i = R($('#a-btn .ens-icon'), fr), l = R($('#a-btn-l'), fr);
  const ya = b.t - 22;
  hdim(o, b.l, i.l, ya); hdim(o, i.l, i.r, ya); hdim(o, i.r, l.l, ya); hdim(o, l.r, b.r, ya);
  vdim(o, b.t, b.b, b.r + 26);
  tag(o, 'r 12', b.l - 34, b.t + 4);
  pin(o, 1, b.r - 40, b.b + 30); pin(o, 2, (i.l + i.r) / 2, b.b + 30); pin(o, 3, (l.l + l.r) / 2, b.b + 30);
  o.insertAdjacentHTML('beforeend', `<div class="rl-line" style="left:${(i.l + i.r) / 2}px;top:${b.b - 30}px;width:1px;height:48px;opacity:.5"></div><div class="rl-line" style="left:${(l.l + l.r) / 2}px;top:${b.b - 30}px;width:1px;height:48px;opacity:.5"></div>`);
  // field
  const fl = R($('#a-fl'), fr), fc = R($('#a-fc'), fr), fv = R($('#a-fv'), fr), fh = R($('#a-fh'), fr);
  vdim(o, fl.b, fc.t, fc.l - 22, 2, 'left'); vdim(o, fc.b, fh.t, fc.l - 22, 2, 'left');
  vdim(o, fc.t, fc.b, fc.r + 26);
  hdim(o, fc.l, fv.l, fc.b - 14, 2, 'above');
  tag(o, 'r 12', fc.r - 10, fc.t - 16);
  pin(o, 1, fc.r + 84, (fl.t + fl.b) / 2); pin(o, 2, fc.r + 84, (fc.t + fc.b) / 2 ); pin(o, 3, fc.r + 84, (fh.t + fh.b) / 2);
  o.insertAdjacentHTML('beforeend', `<div class="rl-line" style="left:${fl.r + 12}px;top:${(fl.t + fl.b) / 2}px;width:${fc.r + 70 - fl.r - 12}px;height:1px;opacity:.5"></div><div class="rl-line" style="left:${fh.r + 12}px;top:${(fh.t + fh.b) / 2}px;width:${fc.r + 70 - fh.r - 12}px;height:1px;opacity:.5"></div>`);
  // row
  const r = R($('#a-r'), fr), rl = R($('#a-rl'), fr), rb = R($('#a-rb'), fr), rt = R($('#a-rt'), fr);
  const yr = r.t - 22;
  hdim(o, r.l, rl.l, yr); hdim(o, rl.l, rl.r, yr); hdim(o, rl.r, rb.l, yr); hdim(o, rt.r, r.r, yr);
  vdim(o, r.t, r.b, r.r + 26);
  pin(o, 1, (rl.l + rl.r) / 2, r.b + 30); pin(o, 2, rb.l + 60, r.b + 30); pin(o, 3, (rt.l + rt.r) / 2, r.b + 30);
};

build.states = () => {
  const cols = ['Enabled', 'Hover', 'Focus', 'Pressed', 'Disabled', 'Special'];
  const btn = (v, st, label = 'Confirm') => `<button class="btn btn-${v} ${st}">${st === 'is-loading' ? `<span>${label}</span>` : label}</button>`;
  const rows = [
    ['Filled', st => btn('filled', st), 'is-loading', 'Loading'],
    ['Tonal', st => btn('tonal', st), 'is-loading', 'Loading'],
    ['Outlined', st => btn('outlined', st), 'is-loading', 'Loading'],
    ['Text', st => btn('text', st), 'is-loading', 'Loading'],
    ['Field', st => st === 'is-pressed' ? '<span class="na">same as focus</span>' : `<div class="field ${st.replace('is-loading', '')}"><div class="field-control">${st === 'is-hover' || st === 'is-focus' || st === 'is-error' ? '<span class="field-value is-mono">26/00412</span>' : st === 'is-disabled' ? '<span class="field-value is-mono">26/00412</span>' : '<span class="field-value field-placeholder">Case number</span>'}</div></div>`, 'is-error', 'Error'],
    ['Chip', st => `<span class="chip ${st}">${st === 'is-selected' ? ic('check') : ''}Needs you</span>`, 'is-selected', 'Selected'],
    ['List row', st => `<div class="list-row ${st}"><span class="list-lead">${ic('doc', 'ens-icon-sm')}</span><span class="list-body"><span class="list-title" style="font:var(--body-m)">Lot 3</span></span></div>`, 'is-selected', 'Selected'],
  ];
  const states = ['', 'is-hover', 'is-focus', 'is-pressed', 'is-disabled'];
  let h = `<div></div>${cols.map((c, i) => `<div class="ch">${c}</div>`).join('')}`;
  for (const [name, f, sp, spName] of rows) {
    h += `<div class="rh">${name}<div class="lab" style="font-size:12px;margin-top:2px">${spName.toLowerCase()} →</div></div>` + [...states, sp].map(st => `<div class="cell">${f(st)}</div>`).join('');
  }
  $('#st').innerHTML = h.replace('<div class="rh">Filled', '<div class="rh">Filled');
  $('#st').querySelectorAll('.rh .lab').forEach(x => x.remove());
  const strip = ['kin', 'ligne'].map(b => `<div class="rh" style="font:600 15px/20px 'General Sans'">Filled<div class="lab" style="font-size:12px">${NAME[b]}</div></div>` + [...states, 'is-loading'].map(st => `<div class="cell" data-brand="${b}" style="background:none">${btn('filled', st, b === 'kin' ? 'Send' : 'Start')}</div>`).join('')).join('');
  $('#st-strip').outerHTML = `<div class="tile st" style="margin-top:20px;padding-top:22px;padding-bottom:22px"><div style="grid-column:1/-1" class="lab">The same filled row, Kin and Ligne. No extra work per brand.</div>${strip}</div>`;
};

build.swap = () => {
  const S = {
    docket: { banner: ['We couldn’t read page 47', 'Two facts are missing. Upload a clearer copy or type them in.'], toast: ['12 values confirmed', 'Undo'], btn: ['Save and verify', 'Cancel'], chips: ['Needs you', 'Verified'], field: ['Hearing date', '31/02/2027', 'No such date. Check the day and month.'], tabs: ['Facts', 'Comments', 'History'] },
    kin: { banner: ['Not sent yet', 'You’re offline. Your answers are safe on this phone for now.'], toast: ['Sent to Claire’s team', 'View'], btn: ['Start check-in', 'Finish later'], chips: ['Tiredness', 'Pain'], field: ['Call logged at', '25:10', 'No such time. Use 24-hour time, like 9:19.'], tabs: ['Today', 'My weeks', 'Care team'] },
    ligne: { banner: ['RER B: 1 train in 3', 'Strike until 20:00. Metro 12 and Metro 1 run normally.'], toast: ['Plan B started', 'Undo'], btn: ['Start Plan B', 'Compare'], chips: ['Plan B', 'Usual'], field: ['From', 'Front Populare', 'No station with that name. Pick one from the list.'], tabs: ['Today', 'Lines', 'Routines'] },
  };
  $('#swp').innerHTML = BRANDS.map(b => { const s = S[b]; return `
    <div class="swx" data-brand="${b}">
      <div class="nm">${NAME[b]}</div>
      <div class="banner banner-warning">${ic('alert')}<div class="banner-body"><p class="banner-title">${s.banner[0]}</p><p class="banner-text">${s.banner[1]}</p></div></div>
      <div class="toast"><span class="toast-text">${s.toast[0]}</span><button class="toast-action">${s.toast[1]}</button></div>
      <div class="bset"><button class="btn btn-filled">${s.btn[0]}</button><button class="btn btn-outlined">${s.btn[1]}</button></div>
      <div style="display:flex;gap:8px"><span class="chip is-selected">${ic('check')}${s.chips[0]}</span><span class="chip">${s.chips[1]}</span></div>
      <div class="field is-error"><label class="field-label">${s.field[0]}</label><div class="field-control"><span class="field-value">${s.field[1]}</span></div><p class="field-helper">${ic('error')}${s.field[2]}</p></div>
      <div class="tabs tabs-fill">${s.tabs.map((t, i) => `<button class="tab ${i ? '' : 'is-selected'}">${t}</button>`).join('')}</div>
    </div>`; }).join('');
};

build.a11y = () => {
  const fr = BRANDS.map(b => fmt(ratio(tok(b, '--focus'), tok(b, '--surface-dim'))));
  $('#ay').innerHTML = `
  <div class="tile"><div><h3 class="h3">A focus ring you can see in every brand</h3><p class="p">2 px, offset 2 px, in the brand’s focus colour. On each brand’s dimmed surface: ${fr.join(', ')}. Docket clears 3:1 by a hair, so it’s on the watch list.</p></div>
    <div class="demo" style="background:none;padding:0;gap:12px;display:grid;grid-template-columns:repeat(3,1fr)">${BRANDS.map(b => `<div data-brand="${b}" style="background:var(--surface-dim);border-radius:14px;padding:22px 18px;flex:1;display:grid;place-items:center"><button class="btn btn-outlined is-focus btn-compact">${{ docket: 'Open page 87', kin: 'Call the day unit', ligne: 'Start Plan B' }[b]}</button></div>`).join('')}</div></div>
  <div class="tile"><div><h3 class="h3">48 dp targets, even when the shape is smaller</h3><p class="p">The chip is 32 tall and the icon button 40 wide, but each one catches a tap across the full 48.</p></div>
    <div class="demo" data-brand="kin" style="gap:36px;justify-content:center">
      <span style="display:grid;justify-items:center;gap:10px"><span class="hit" style="height:48px;padding:0"><span class="chip">Tiredness</span></span><span class="hit-lab">32 → 48</span></span>
      <span style="display:grid;justify-items:center;gap:10px"><span class="hit" style="width:48px;height:48px"><button class="icon-btn">${ic('more')}</button></span><span class="hit-lab">40 → 48</span></span>
      <span style="display:grid;justify-items:center;gap:10px"><span class="hit" style="height:48px"><button class="btn btn-text">Skip</button></span><span class="hit-lab">48</span></span>
    </div></div>
  <div class="tile"><div><h3 class="h3">Never colour alone</h3><p class="p">Every status has a word, and usually an icon. Selected chips get a check. Errors get an icon and a sentence.</p></div>
    <div class="demo" data-brand="docket" style="gap:10px">
      <span class="badge badge-signal">${ic('error')}Check this</span><span class="badge badge-success">${ic('check')}Verified</span><span class="badge badge-warning">${ic('alert')}2 sources</span><span class="badge badge-error">${ic('error')}Not found</span>
      <span class="chip is-selected">${ic('check')}Needs you</span>
    </div></div>
  <div class="tile"><div><h3 class="h3">Text can grow, motion can stop</h3><p class="p">Rows use min-height, never a fixed height, so 200% text wraps instead of clipping. Animations respect the system setting.</p></div>
    <pre class="code"><span class="k">.list-row</span>{ min-height:56px; }  <span class="c">/* not height */</span>
<span class="k">@media</span> (prefers-reduced-motion: reduce){
  <span class="k">.btn</span>, <span class="k">.card</span>{ transition:none; }
}</pre></div>`;
};

build['pattern-docket'] = () => {
  const rows = [['Starting bid', '€180,000', '12', 'ok'], ['Deposit to bid', '€18,000, calculated', '12', 'check'], ['Hearing', '21 Jan 2027', '2', 'ok'], ['Hearing time', '13:30, handwritten', '2', 'check'], ['Occupancy', 'Vacant or occupied', 'PV 4', 'check'], ['Co-ownership arrears', '€6,412.38', '87', 'check', 1]];
  $('#pd-spec').innerHTML = `<div class="win" data-brand="docket" style="position:relative"><div class="win-bar"><i></i><i></i><i></i><span class="url">docket.concept/dossiers/saint-denis-gabriel-peri-14/review</span></div>
    <div style="padding:20px 24px 24px;display:grid;gap:16px">
      <div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font:var(--label-m);color:var(--on-surface-var)">Lot 3 · 14 rue Gabriel Péri, Saint-Denis · TJ Bobigny</div><div style="font:var(--headline-s);margin-top:2px">Facts</div></div><span class="badge badge-signal" data-pin="1">${ic('error')}12 need you</span></div>
      <table class="table table-compact" style="border-radius:12px;overflow:hidden;box-shadow:0 0 0 1px var(--outline-var)"><thead><tr><th>Fact</th><th>Value</th><th class="num">Page</th><th>Status</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="${r[4] ? 'is-selected' : ''}"><td style="font-weight:500">${r[0]}</td><td>${r[1]}</td><td class="num">${r[2]}</td><td>${r[3] === 'ok' ? `<span class="badge badge-success">${ic('check')}Verified</span>` : `<span class="badge badge-signal">${ic('error')}Check this</span>`}</td></tr>`).join('')}
      </tbody></table>
      <div class="card" style="display:grid;gap:14px;padding:20px;box-shadow:inset 0 0 0 1px var(--outline-var), inset 4px 0 0 var(--secondary)">
        <div style="display:flex;justify-content:space-between;align-items:center"><span style="font:var(--title-m)">Co-ownership arrears</span><a class="btn btn-text btn-compact" style="min-height:32px">${ic('link', 'ens-icon-sm')}Open page 87</a></div>
        <div style="display:grid;grid-template-columns:1fr 1.25fr;gap:16px">
          <div><div class="lab" style="margin-bottom:6px">AI read</div><div style="font:var(--body-l)">€6,412.38, the typed total</div><div style="font:var(--body-m);color:var(--secondary-ink);margin-top:6px;font-weight:600;display:inline-block" data-pin="3">Check this: handwritten note</div></div>
          <div data-pin="2" data-side="l"><div class="lab" style="margin-bottom:6px">Letter from the managing agent, page 87</div><div style="font:italic 400 14px/21px var(--font-body);color:var(--on-surface-var);padding-left:12px;box-shadow:inset 2px 0 0 var(--outline)">« Total dû : 6 412,38 € »<br>In pen, beside it: « 6 941,20 € au 18/10 »</div></div>
        </div>
        <div style="display:flex;gap:8px"><button class="btn btn-filled btn-compact">${ic('check', 'ens-icon-sm')}Accept<span class="kb kb-on">↵</span></button><button class="btn btn-outlined btn-compact" data-pin="4">${ic('edit', 'ens-icon-sm')}Edit<span class="kb">E</span></button></div>
      </div></div></div>`;
  $('#pd-notes').innerHTML = pinsHTML([
    ['Orange means one thing', 'A person is needed. Once someone accepts or edits the fact, the orange goes.'],
    ['The proof sits next to the claim', 'The typed total and the pen note from page 87, one click from the scan.'],
    ['A reason, not a score', '“Check this: handwritten note” says what to look at. A percentage wouldn’t.'],
    ['Two keys, two acts', 'Accept or Edit. Both have a shortcut, so the hand stays on the keyboard.'],
  ]) + builtHTML(['table', 'badge-signal', 'card', 'btn-filled', 'btn-outlined', 'btn-text']);
};

build['pattern-kin'] = () => {
  const opts = [['About as usual', 'Close to my normal'], ['Tired, but managing', 'Slower than usual', 1], ['Not good', 'Struggling today'], ['Very unwell', 'I need help today']];
  $('#pk-phone').innerHTML = SB('8:51') + `
    <div class="top-bar" style="min-height:56px;padding-top:0"><button class="icon-btn">${ic('cl')}</button><span class="top-bar-title" style="font:var(--title-m)">Today’s check-in</span><span style="font:var(--label-l);color:var(--on-surface-var);margin-right:16px">1 of 4</span></div>
    <div style="padding:0 20px"><div class="progress-steps"><i class="is-done"></i><i></i><i></i><i></i></div></div>
    <div style="padding:28px 20px 8px"><h1 style="margin:0;font:var(--headline-m)" data-pin="1" data-side="l">How are you today, Mina?</h1></div>
    <div style="padding:8px 20px 0"><div class="banner" data-pin="3" data-side="l">${ic('heart')}<div class="banner-body"><p class="banner-title">Claire’s team reads this</p><p class="banner-text">On weekdays, usually before noon. Feeling worse before then? Call the day unit.</p></div></div></div>
    <div class="list" style="position:absolute;left:4px;right:4px;bottom:96px">${opts.map((o, i) => `<div class="list-row ${o[2] ? 'is-selected' : ''}" ${i === 3 ? 'data-pin="2" data-side="l"' : ''} style="border-radius:16px;margin:2px 0"><span class="list-body"><span class="list-title" style="font-weight:${o[2] ? 600 : 400}">${o[0]}</span><span class="list-sub">${o[1]}</span></span><span class="list-trail">${radio(o[2])}</span></div>`).join('')}</div>
    <div style="position:absolute;left:20px;right:20px;bottom:34px"><button class="btn btn-text btn-block" data-pin="4" data-side="l">${ic('mic')}Say it instead</button></div><div class="hi"></div>`;
  $('#pk-notes').innerHTML = pinsHTML([
    ['Her normal, not a scale', 'Each answer compares today with her usual day. No 0 to 10, no clinical grades to learn.'],
    ['No red for a symptom', 'Even “Very unwell” is a plain row. Only the call screen gets colour, and its button stays green.'],
    ['Say who reads it, and when', 'A team with a name and a time replaces “Your answer has been recorded”.'],
    ['One tap moves on', 'Answers sit low, in thumb reach, and advance to question 2. Voice is always there.'],
  ]) + builtHTML(['top-bar', 'progress-steps', 'banner', 'list-row', 'btn-text']);
};

build['pattern-ligne'] = () => {
  const routes = [['route', 'Plan B: Metro 12, then 1', 'Arrive 08:52–08:59 · not on strike', '<span class="badge badge-success">Runs</span>', 1], ['train', 'Usual: RER B, then RER A', 'Arrive 08:50–09:25 · 1 train in 3', '<span class="badge badge-warning" data-pin="2">' + ic('alert') + 'Strike</span>'], ['walk', 'Plan C: Metro 13, then 1', 'Arrive 08:55–09:08 · 16 min walk', '<span class="badge badge-success">Runs</span>']];
  $('#pl-phone').innerHTML = SB('07:31') + `
    <div class="top-bar" style="min-height:56px;padding-top:0"><button class="icon-btn">${ic('cl')}</button><span class="top-bar-title" style="font:var(--title-m)">Home → Work</span><button class="icon-btn">${ic('swap')}</button></div>
    <div style="padding:12px 20px 0"><div style="font:var(--label-l);color:var(--on-surface-var)">Be there by 09:00 · best plan today</div><div style="font:var(--display-m);margin-top:6px;display:inline-block" data-pin="1">Leave at 07:53</div><div style="font:var(--body-l);color:var(--on-surface-var);margin-top:6px" ><span data-pin="4">12 min earlier than usual</span></div></div>
    <div style="padding:20px 20px 4px"><div class="banner banner-warning" data-pin="3" data-side="l">${ic('alert')}<div class="banner-body"><p class="banner-title">RER B: 1 train in 3 until 20:00</p><p class="banner-text">Strike today. Your usual route could pass your 09:10 limit.</p></div></div></div>
    <div class="list" style="padding:4px 4px 0">${routes.map(r => `<div class="list-row ${r[4] ? 'is-selected' : ''}" style="border-radius:16px;margin:2px 0;padding-right:12px"><span class="list-lead" ${r[4] ? 'style="background:var(--primary);color:var(--on-primary)"' : ''}>${ic(r[0])}</span><span class="list-body"><span class="list-title" style="font-weight:${r[4] ? 600 : 400}">${r[1]}</span><span class="list-sub">${r[2]}</span></span><span class="list-trail">${r[3]}</span></div>`).join('')}</div>
    <div style="position:absolute;left:0;right:0;bottom:0"><div style="padding:0 20px 16px"><button class="btn btn-filled btn-block">Start Plan B</button></div>
    <nav class="nav-bar" style="height:84px;padding-bottom:22px"><a class="nav-item is-selected"><span class="nav-pill">${ic('clock')}</span>Today</a><a class="nav-item"><span class="nav-pill">${ic('train')}</span>Lines</a><a class="nav-item"><span class="nav-pill">${ic('route')}</span>Routines</a></nav></div><div class="hi"></div>`;
  $('#pl-notes').innerHTML = pinsHTML([
    ['The answer first', '“Leave at 07:53” is what someone at home at 06:30 needs. The reason comes second.'],
    ['Disruption lives on the route', 'The strike shows where it changes a decision, not in a separate alerts tab.'],
    ['The same warning as everywhere', 'Docket and Kin use this exact banner. Status is learnt once, across products.'],
    ['Numbers people say', '24-hour times, minutes as numerals, lines named the way Parisians say them: RER&nbsp;B, Metro&nbsp;12.'],
  ]) + builtHTML(['top-bar', 'banner-warning', 'list-row', 'badge', 'btn-filled', 'nav-bar']);
};

build.voice = () => {
  const V = {
    docket: ['Precise, calm, accountable', [.2, .3, .55], 'Couldn’t save 3 edits. You’re offline. Keep this tab open and they’ll save when you reconnect.'],
    kin: ['Warm, plain, steady', [.6, .85, .35], 'Saved on your phone. Kin will send it to Claire’s team as soon as you’re back online.'],
    ligne: ['Quick, direct, practical', [.75, .45, .95], 'No signal. Plan saved at 08:14. It still works: get off at Concorde.'],
  };
  const ends = [['Formal', 'Casual'], ['Reserved', 'Warm'], ['Explains', 'Brief']];
  $('#vc').innerHTML = BRANDS.map(b => `<div class="tile vc" data-brand="${b}"><div><div class="nm">${NAME[b]}</div><div class="tone">${V[b][0]}</div></div>
    ${ends.map((e, i) => `<div class="sl"><div class="ends"><span>${e[0]}</span><span>${e[1]}</span></div><div class="track"><i style="left:${V[b][1][i] * 100}%"></i></div></div>`).join('')}
    <div class="say"><span class="lab">Same moment: offline</span>${V[b][2]}</div></div>`).join('');
};

build.rules = () => {
  const Rr = [
    ['Sentence case, everywhere', 'Easier to read, and it never fights a brand’s display face.', 'Upload documents', 'Upload Documents'],
    ['Buttons say what happens', 'A verb plus the thing. People should know the result before they tap.', 'Confirm 12 values', 'OK'],
    ['Say what to do next', 'An error with no next step is a dead end.', 'That date doesn’t exist. Check the day and month.', 'Invalid date format.'],
    ['No blame', 'Describe the problem, not the person who met it.', 'That code has expired. We’ve sent a new one.', 'You entered the wrong code.'],
    ['Numerals, with units', 'Digits are faster to scan, and units stop guessing.', 'Leave in 3 min · €180,000 starting bid', 'Leave in three minutes · 180000 start'],
    ['Key word first', 'People read the first two words. Put the fact there.', 'RER B: 1 train in 3 until 20:00', 'Due to a social movement, traffic on RER B is disrupted'],
  ];
  $('#ru').innerHTML = Rr.map((r, i) => `<div class="tile"><span class="rn">0${i + 1}</span><h3>${r[0]}</h3><p class="why">${r[1]}</p>
    <div class="dd do"><svg class="ens-icon"><use href="#i-check"/></svg><span>${r[2]}</span></div>
    <div class="dd dont"><svg class="ens-icon"><use href="#i-x"/></svg><span>${r[3]}</span></div></div>`).join('');
};

build.copyui = () => {
  const rows = [
    ['docket',
      `<div class="dlg"><h4>Are you sure?</h4><p>This action cannot be undone.</p><div class="acts"><button class="btn btn-text btn-compact">No</button><button class="btn btn-filled btn-compact">Yes</button></div></div>`,
      `<div class="dlg"><h4>Confirm 12 values?</h4><p>You can still edit them until you export the report.</p><div class="acts"><button class="btn btn-text btn-compact">Keep reviewing</button><button class="btn btn-filled btn-compact">Confirm 12 values</button></div></div>`],
    ['kin',
      `<div class="banner banner-error">${ic('error')}<div class="banner-body"><p class="banner-title">WARNING: Severe symptom detected!</p><p class="banner-text">Please contact your healthcare provider immediately.</p></div></div>`,
      `<div class="banner">${ic('phone')}<div class="banner-body"><p class="banner-title">Please call the day unit this morning.</p><p class="banner-text">You told us you feel very unwell. We’ve also sent your answers to Claire’s team. Calling is still the fastest way.</p><div class="banner-actions"><button class="btn btn-text">Call the day unit</button></div></div></div>`],
    ['ligne',
      `<div class="banner banner-warning">${ic('alert')}<div class="banner-body"><p class="banner-title">Traffic information</p><p class="banner-text">Due to a social movement, traffic is disrupted on RER B. We apologise for the inconvenience.</p></div></div>`,
      `<div class="banner banner-warning">${ic('alert')}<div class="banner-body"><p class="banner-title">RER B: 1 train in 3 until 20:00</p><p class="banner-text">Plan B via Metro 12 and 1 runs normally. Leave at 07:53, 12 min earlier.</p><div class="banner-actions"><button class="btn btn-text">Start Plan B</button></div></div></div>`],
  ];
  $('#cu').innerHTML = rows.map(([b, before, after]) => `<div class="cu" data-brand="${b}" style="background:none"><span class="bn">${NAME[b]}</span>
    <div class="stage before"><span class="bl2">Before</span>${before}</div><svg class="ens-icon arrow"><use href="#i-ar"/></svg><div class="stage"><span class="bl2">After</span>${after}</div></div>`).join('');
};

build.figma = () => {
  const rows = [
    ['Core', ['Value'], 'Space 13, radius 6, touch target, focus width and offset'],
    ['Colour roles', ['Neutral', 'Docket', 'Kin', 'Ligne'], '34 roles: surfaces, on-colours, primary, secondary, status, inverse'],
    ['Type', ['Neutral', 'Docket', 'Kin', 'Ligne'], 'Display family and weight. 16 text styles are built on top'],
    ['State', ['Value'], 'Hover 8, focus 10, pressed 12, disabled 12 and 38'],
  ];
  $('#vtab').innerHTML = rows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1].map(m => `<span class="mode">${m}</span>`).join('')}</td><td>${r[2]}</td></tr>`).join('')
    + `<tr><td><b>Effect styles</b></td><td><span class="mode">n/a</span></td><td>Elevation e-1 to e-3. Shadows can’t be variables yet, so they stay styles</td></tr>`;
};

const COMPS = ['Button', 'Icon button', 'Field', 'Chip', 'Badge', 'Card', 'List row', 'Banner', 'Tabs', 'Sheet', 'Toast', 'Table', 'Nav bar', 'Top bar', 'Avatar', 'Progress'];
build['opt-modes'] = () => {
  $('#os-a').innerHTML = `<div style="display:grid;grid-template-columns:1fr 40px 180px 40px 170px;align-items:center;height:100%">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${COMPS.slice(0, 12).map(c => `<span class="obox" style="padding:5px 8px;font-size:12px">${c}</span>`).join('')}</div>
    <svg class="ens-icon" style="color:var(--acc);justify-self:center"><use href="#i-ar"/></svg>
    <div class="obox" style="background:#14161C;color:#F4F5F7;padding:20px 12px;line-height:24px">Roles<br><span style="color:#A3AAB8">--primary<br>--surface<br>--on-*<br>--font-display</span></div>
    <svg class="ens-icon" style="color:var(--acc);justify-self:center"><use href="#i-ar"/></svg>
    <div style="display:grid;gap:10px">${BRANDS.map(b => `<span class="obox" style="background:${tok(b, '--primary')};color:${tok(b, '--on-primary')};padding:12px">${NAME[b]}</span>`).join('')}</div></div>`;
};
build['opt-overrides'] = () => {
  const mark = (i, j) => ((i * 7 + j * 5) % 4 === 0) || ((i + j) % 5 === 0);
  const tweaks = ['radius', 'height', 'colour', 'padding', 'font'];
  $('#os-b').innerHTML = `<div class="ogrid"><span></span>${BRANDS.map(b => `<span style="font-weight:600">${NAME[b]}</span>`).join('')}
    ${COMPS.slice(0, 8).map((c, i) => `<span>${c}</span>${BRANDS.map((b, j) => mark(i, j) ? `<span style="background:#FFDDD9;color:#8F1A13">${tweaks[(i + j) % 5]} override</span>` : `<span style="background:var(--tint)"></span>`).join('')}`).join('')}</div>`;
};
build['opt-forks'] = () => {
  const drift = { docket: ['12px', '48px'], kin: ['20px', '52px'], ligne: ['4px', '44px'] };
  $('#os-c').innerHTML = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;height:100%">${BRANDS.map(b => `<div style="display:flex;flex-direction:column;gap:8px">
    <span style="font:600 14px/20px 'General Sans'">${NAME[b]} library</span>
    <span style="height:${drift[b][1]};border-radius:${drift[b][0]};background:${tok(b, '--primary')};color:${tok(b, '--on-primary')};display:grid;place-items:center;font:600 14px 'General Sans'">Button</span>
    <span style="height:40px;border-radius:${drift[b][0]};box-shadow:inset 0 0 0 1px #C9CED6;display:flex;align-items:center;padding-left:12px;font:400 13px 'General Sans';color:#545A66">Field</span>
    <span class="mono" style="font-size:12px;color:var(--muted)">radius ${drift[b][0]} · height ${drift[b][1]}</span>
    <span class="mono" style="font-size:12px;color:var(--muted)">+ 15 more, drifting</span></div>`).join('')}</div>`;
};

function placePins(id) {
  const fr = $('#' + id), o = overlay(fr);
  $$('[data-pin]', fr).forEach(el => {
    const r = R(el, fr), side = el.dataset.side;
    const x = side === 'l' ? r.l - 16 : side === "l2" ? r.l - 72 : r.r + 18, y = side ? (r.t + Math.min(r.h, 40) / 2) : (r.t + r.b) / 2;
    pin(o, el.dataset.pin, x, y);
  });
}
['pattern-docket', 'pattern-kin', 'pattern-ligne'].forEach(id => { window.after[id] = () => placePins(id); });
/* ---------- run ---------- */
const FONTS = ['400 16px "General Sans"', '500 16px "General Sans"', '600 16px "General Sans"', '700 16px "General Sans"',
  '400 16px "IBM Plex Mono"', '700 16px "IBM Plex Mono"', '400 16px "Young Serif"', '400 16px "Big Shoulders"', '700 16px "Big Shoulders"'];
Promise.all(FONTS.map(f => document.fonts.load(f))).then(() => document.fonts.ready).then(() => {
  const [id, hh] = (location.hash || '#cover').slice(1).split('@');
  const f = document.getElementById(id);
  if (!f) return;
  f.classList.add('on');
  f.style.height = (hh ? +hh : innerHeight) + 'px';
  if (build[id]) build[id]();
  if (window.after && window.after[id]) requestAnimationFrame(() => window.after[id]());
  /* measure mode (#id@h@m): write the content bottom into the DOM, for trimming frame heights */
  if (location.hash.endsWith('@m')) setTimeout(() => { const fr = f.getBoundingClientRect(); let b = 0; [...f.children].forEach(c => { if (c.classList.contains('rl')) return; b = Math.max(b, c.getBoundingClientRect().bottom - fr.top); }); document.body.setAttribute('data-content-bottom', Math.round(b)); }, 300);
});
