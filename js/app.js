'use strict';
/* DesignDrop front end. Plain JavaScript, hash routing, data in localStorage (no back end).
   Test logins are in README.md. Failure demos: add ?fail=vendors|orders|preview|tracking|save to the URL. */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rs = n => 'Rs. ' + n.toLocaleString('en-US');
const FAIL = new URLSearchParams(location.search).get('fail');
const KEY = 'dd_state_v2';

// ---------- state ----------
const fresh = () => ({
  role: null, me: null, loginRole: 'customer', accounts: [], pwOver: {}, fp: { step: 1 }, lang: 'en', onboarded: false, attempts: 3,
  design: { product: 'tshirt', template: null, file: null, colour: 'Midnight', size: 'M', hist: [], redo: [] },
  vendor: null, qty: 2, chat: [], quote: null, quoteAccepted: false, pay: 'online', wallet: '',
  orders: JSON.parse(JSON.stringify(DB.orders)), lastOrder: null, loaded: {}, filter: 'All', ofilter: 'All',
  q: '', sort: 'rating', fPrice: 1500, fRating: 4, fDist: 2000, fDays: 5, occ: 'All', lastActive: Date.now()
});
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = fresh(); }
S.loaded = {}; S.failedOnce = S.failedOnce || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked: keep working in memory */ } };
const t = s => (S.lang === 'ur' && UR[s]) || s;
const prod = id => DB.products.find(p => p.id === id);
const vend = id => DB.vendors.find(v => v.id === id);
// ---------- accounts ----------
const allUsers = () => [...Object.entries(DB.users).map(([role, u]) => ({ role, ...u })), ...S.accounts];
const findAcc = (phone, role) => allUsers().find(u => u.phone === phone && (!role || u.role === role));
const pwOf = u => S.pwOver[u.phone + u.role] || u.password;
const myName = () => (S.me && S.me.name) || 'Guest';
const firstName = () => myName().split(' ')[0];
const initials = () => myName().split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
const mineOrders = () => S.orders.filter(o => o.mine && S.me && o.owner === S.me.phone);
const NAV = [];
const trackNav = () => { const h = location.hash || '#/s01'; if (NAV[NAV.length - 1] !== h) NAV.push(h); if (NAV.length > 60) NAV.shift(); };
const homeHash = () => S.role === 'vendor' ? '#/s15' : '#/s02';

// ---------- art (simple vector product drawings) ----------
function art(p, colour = '#1B1B2F', text = '', big = false) {
  const lines = text.split('\n'), tc = (colour === '#FFFFFF' || colour === '#fff') ? '#1B1B2F' : '#FFFFFF';
  const tx = lines.map((l, i) => `<text x="100" y="${88 + i * 16}" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="${big ? 14 : 13}" fill="${tc}">${esc(l)}</text>`).join('');
  const shapes = {
    tshirt: `<path d="M60 20 L10 50 L28 82 L50 72 L50 170 L150 170 L150 72 L172 82 L190 50 L140 20 Q100 40 60 20Z" fill="${colour}" stroke="#8A8AA3"/>${tx}`,
    hoodie: `<path d="M62 18 L8 52 L26 88 L48 76 L48 172 L152 172 L152 76 L174 88 L192 52 L138 18 Q100 50 62 18Z" fill="${colour}" stroke="#8A8AA3"/><path d="M80 24 Q100 60 120 24" fill="none" stroke="#8A8AA3" stroke-width="2"/>${tx}`,
    mug: `<rect x="40" y="40" width="100" height="110" rx="10" fill="${colour}" stroke="#8A8AA3"/><path d="M140 62 h22 a16 16 0 0 1 0 50 h-22" fill="none" stroke="#8A8AA3" stroke-width="10"/>${tx.replace(/x="100"/g, 'x="90"')}`,
    tote: `<path d="M65 60 Q65 15 100 15 Q135 15 135 60" fill="none" stroke="#8A8AA3" stroke-width="6"/><rect x="45" y="60" width="110" height="115" rx="4" fill="${colour}" stroke="#8A8AA3"/>${tx.replace(/y="(\d+)"/g, (m, y) => `y="${+y + 20}"`)}`,
    cap: `<path d="M30 120 Q30 40 100 40 Q170 40 170 120Z" fill="${colour}" stroke="#8A8AA3"/><path d="M20 120 H150 Q190 120 190 135 H20Z" fill="${colour}" stroke="#8A8AA3"/>`,
    notebook: `<rect x="45" y="20" width="110" height="150" rx="6" fill="${colour}" stroke="#8A8AA3"/><rect x="45" y="20" width="14" height="150" fill="#00000022"/>${tx.replace(/x="100"/g, 'x="107"').replace(/y="(\d+)"/g, (m, y) => `y="${+y - 10}"`)}`
  };
  return `<svg viewBox="0 0 200 190" role="img" aria-label="${esc(prod(p) ? prod(p).name : p)} preview">${shapes[p] || shapes.tshirt}</svg>`;
}
const colourHex = n => (DB.colours.find(c => c.name === n) || { hex: '#1B1B2F' }).hex;

// ---------- shell ----------
function topbar(active) {
  const cust = S.role === 'customer';
  const tabs = cust
    ? [['Design Studio', '#/s02'], ['Find a Vendor', '#/s06'], ['My Orders', '#/s12'], ['My Account', '#/s14']]
    : [['New Orders', '#/s15'], ['In Progress', '#/s17'], ['Completed', '#/s18']];
  return `<header class="top"><button class="brand" data-go="${cust ? '#/s02' : '#/s15'}" aria-label="DesignDrop home">DesignDrop</button>
  <nav class="tabs" aria-label="Main">${tabs.map(([n, h]) => `<button class="tab" data-go="${h}" ${active === n ? 'aria-current="page"' : ''}>${t(n)}</button>`).join('')}</nav>
  <div class="right"><button class="link" data-act="help">${t('Help')}</button><button class="lang" data-act="lang" aria-label="Switch language">${S.lang === 'ur' ? 'English / اردو' : 'اردو / English'}</button>
  <span class="who" title="${esc(myName())}"><span class="av" aria-hidden="true">${esc(initials())}</span><span class="wn">${esc(firstName())}</span></span><button class="btn sec logout" data-act="logout" aria-label="Log out">${t('Log out')}</button></div></header>`;
}
const NOBACK = ['s02', 's15', 's11', 'welcome'];
const backBtn = () => { const n = (location.hash || '').split('/')[1]; return NOBACK.includes(n) ? '' : `<button class="back" data-act="back" aria-label="Go back">‹ Back</button>`; };
const shell = (active, body) => `${topbar(active)}<main class="page">${backBtn()}${body}</main>`;
const steps = (cur, names = ['Choose product', 'Template or upload', 'Check preview']) => `<div class="steps" aria-label="Progress">${names.map((n, i) => `<span class="${i < cur ? 'done' : i === cur ? 'on' : ''}"><span class="n">${i < cur ? '✓' : i + 1}</span>${n}</span>`).join('')}</div>`;
const stateBlock = (icon, title, body, btns, bad) => `<div class="card state ${bad ? 'err2' : ''}"><div class="ico ${bad ? 'e' : ''}" aria-hidden="true">${icon}</div><h2>${title}</h2><p class="muted" style="margin:0">${body}</p><div class="row wrap" style="justify-content:center">${btns || ''}</div></div>`;
const crumb = (...p) => `<div class="crumb">${p.join(' › ')}</div>`;
function toast(msg, bad) { const el = $('#toast'); el.textContent = msg; el.className = 'toast' + (bad ? ' err' : ''); el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 3500); }
function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const b = m.querySelector('button'); if (b) b.focus(); }
const closeModal = () => { $('#modal').hidden = true; $('#modal').innerHTML = ''; };
const go = h => { if (location.hash === h) render(); else location.hash = h; };
const online = () => navigator.onLine !== false;

// ---------- fake network: skeleton for a moment, optional failure ----------
function fetchy(key, failKey, cb) { // returns html for loading, then rerenders
  const st = S.loaded[key];
  if (st === 'ok') return null;
  if (st === 'err') return 'err';
  if (st === 'pending') return 'load';
  S.loaded[key] = 'pending';
  setTimeout(() => {
    const once = FAIL === failKey && !S.failedOnce[failKey]; if (once) S.failedOnce[failKey] = true;
    S.loaded[key] = (!online() || once) ? 'err' : 'ok';
    render();
  }, 900);
  return 'load';
}
const sessionOk = k => { if (S.loaded[k] === 'ok') return true; return false; };

// ---------- screens ----------
const R = {};
R.s01 = () => {
  const role = S.loginRole || 'customer';
  return `<div class="row authrow" style="min-height:100vh">
  <section class="col" style="background:linear-gradient(135deg,#3730A3,#0F766E);color:#fff;padding:64px 48px">
   <h1 style="color:#fff;font-size:40px;line-height:48px">Design it. Order it. Wear it.</h1>
   <p style="max-width:520px">Make a t-shirt or mug in minutes, choose a vendor you trust, and follow your order from the print shop to your door.</p>
   <ul style="line-height:2"><li>Pick a template or upload your own design</li><li>Compare vendors by price, rating and delivery days</li><li>Track every order and chat with your vendor</li></ul>
   <p class="small">★ 4.8 · Print House Lahore · Delivered in 3 days</p></section>
  <section class="col" style="display:grid;place-items:center;padding:32px"><div style="width:min(440px,100%)">
   <div style="text-align:end"><button class="lang" data-act="lang">${S.lang === 'ur' ? 'English / اردو' : 'اردو / English'}</button></div>
   <h2 style="margin-top:16px">${t('Welcome back')}</h2><p class="muted">Log in to continue your order or design.</p>
   <div class="row gap2 mt" role="radiogroup" aria-label="Account type">
     <button class="chip" role="radio" data-role="customer" aria-pressed="${role === 'customer'}" aria-checked="${role === 'customer'}">I am a customer</button>
     <button class="chip" role="radio" data-role="vendor" aria-pressed="${role === 'vendor'}" aria-checked="${role === 'vendor'}">I am a vendor</button></div>
   <form id="login" novalidate class="mt3">
    <div class="field"><label for="phone">${t('Mobile number')}</label><input id="phone" class="inp" inputmode="numeric" autocomplete="tel" placeholder="e.g. 03001234567" maxlength="11" aria-describedby="phone-e"><div class="err" id="phone-e" role="alert"></div></div>
    <div class="field"><label for="pw">${t('Password')}</label><div class="row" style="gap:8px"><input id="pw" class="inp" type="password" autocomplete="current-password" placeholder="Enter your password" aria-describedby="pw-e"><button type="button" class="chip" id="showpw" style="border-radius:8px">${t('Show')}</button></div><div class="err" id="pw-e" role="alert"></div></div>
    <div class="err" id="form-e" role="alert"></div>
    <button class="btn full" id="loginbtn" type="submit" disabled>${t('Log in')}</button>
   </form>
   <div class="row" style="justify-content:space-between;margin-top:8px"><button class="link" data-act="open-forgot">Forgot password?</button></div>
   <hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><p class="muted" style="margin:0">New to DesignDrop?</p><button class="btn sec full mt" data-go="#/signup">Create an account</button>
  </div></section></div>`;
};
R.s02 = () => {
  const o = mineOrders().find(x => x.status >= 1 && x.status < 5) || mineOrders()[0];
  const pct = o ? Math.round(o.status / 5 * 100) : 0;
  return shell('Design Studio', `
  <section class="card" style="background:linear-gradient(120deg,#3730A3,#0F766E);color:#fff;border:0;display:flex;justify-content:space-between;gap:24px;align-items:center;flex-wrap:wrap">
   <div><span class="badge" style="background:#fff">Welcome back, ${esc(firstName())}</span><h1 style="color:#fff;margin:8px 0">Design it. Order it. Wear it.</h1>
   <p style="margin:0 0 16px">Create a custom T-shirt, hoodie or mug in minutes, then get it printed by a vendor you trust.</p>
   <div class="row gap2 wrap"><button class="btn" style="background:#fff;color:var(--primary)" data-go="#/s03">${t('Start a design')}</button><button class="btn sec" style="background:transparent;color:#fff;border-color:#fff" data-go="#/s06">${t('Find a Vendor')}</button></div></div>
   <div style="width:220px">${art('tshirt', '#1B1B2F', 'TEAM\nSPIRIT')}</div></section>
  <div class="row mt3">
   <section class="card col">${o ? `<div class="row" style="justify-content:space-between;align-items:center"><div><div class="cap muted">Active order · ${o.id}</div><h2>${o.product} · ${o.qty} pieces</h2><div class="muted">${esc(o.vendorName)}</div></div><span class="badge ${o.status === 5 ? 'ok' : ''}">${DB.statusSteps[o.status]}</span></div>
     <div class="bar mt3" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Order progress"><i style="width:${pct}%"></i></div>
     <div class="row cap muted" style="justify-content:space-between;margin-top:4px">${['Placed', 'Accepted', 'In production', 'Shipped', 'Delivered'].map(x => `<span>${x}</span>`).join('')}</div>
     <p class="note mt">Estimated delivery: ${o.due}</p>
     <div class="row gap2 mt"><button class="btn" data-go="#/s13/${o.id}">${t('Track my order')}</button><button class="btn sec" data-act="chat-vendor" data-v="${o.vendor}">Chat with vendor</button></div>
     <div class="grid g3 mt3"><div class="card cap"><span class="muted">Vendor</span><br><b>${esc(o.vendorName)}</b></div><div class="card cap"><span class="muted">Quantity</span><br><b>${o.qty} pieces · Size ${o.size}</b></div><div class="card cap"><span class="muted">Total</span><br><b>${rs(o.total)}</b></div></div>`
      : stateBlock('i', 'No active orders', 'Start a design to place your first order.', `<button class="btn" data-go="#/s03">${t('Start a design')}</button>`)}</section>
   <section class="card col" style="max-width:480px"><h2>Start with a product</h2><p class="muted">Pick one, choose a template, preview it in 3D.</p>
    <div class="grid g2" style="grid-template-columns:repeat(4,1fr)">${['tshirt', 'hoodie', 'mug', 'cap'].map(p => `<button class="tile" data-pick="${p}" style="padding:8px;text-align:center"><div class="art" style="height:72px">${art(p, p === 'hoodie' ? '#0F766E' : p === 'cap' ? '#B42318' : p === 'mug' ? '#4338CA' : '#1B1B2F')}</div><span class="cap"><b>${prod(p).name}</b></span></button>`).join('')}</div>
    <hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><h3>Saved designs</h3>
    ${DB.saved.slice(0, 2).map(([n, s]) => `<div class="kv"><span><b>${n}</b><br><span class="cap muted">${s}</span></span><button class="link" data-act="open-saved">Open</button></div>`).join('')}</section></div>`);
};
R.s03 = () => shell('Design Studio', `${crumb('Design Studio', 'Choose product')}<h1>${t('What do you want to make?')}</h1><p class="muted">Pick a product. You choose a template or upload a design next.</p>${steps(0)}
  <div class="grid g3 mt3">${DB.products.map(p => `<button class="tile" data-pick="${p.id}"><div class="art">${art(p.id, p.id === 'mug' ? '#FFFFFF' : '#1B1B2F')}</div><b>${p.name}</b>${p.popular ? ' <span class="badge ok">Most popular</span>' : ''}<div class="cap muted">${p.info}</div><div class="cap"><b>From ${rs(p.from)}</b></div></button>`).join('')}</div>`);
R.s04 = () => {
  const d = S.design, list = DB.templates.filter(x => S.occ === 'All' || x.occ === S.occ);
  return shell('Design Studio', `${crumb('Design Studio', prod(d.product).name, 'Templates and upload')}<h1>${t('Pick a template')}</h1><p class="muted">Tap a template to preview it on your ${prod(d.product).name.toLowerCase()}, or upload your own design.</p>${steps(1)}
  <div class="row wrap gap2 mt" role="group" aria-label="Occasion">${DB.occasions.map(o => `<button class="chip" data-occ="${o}" aria-pressed="${S.occ === o}">${o}</button>`).join('')}</div>
  <div class="row mt3"><div class="col">${list.length ? `<div class="grid g3">${list.map(x => `<button class="tile" data-tpl="${x.id}"><div class="art">${art(d.product, '#1B1B2F', x.text)}</div><b>${x.name}</b><div class="cap muted">${prod(d.product).name} · ${x.uses} uses</div></button>`).join('')}</div>`
      : stateBlock('i', 'No templates for this occasion', 'Try another occasion or upload your own design.', '<button class="btn sec" data-occ="All">Show all templates</button>')}</div>
   <aside class="card" style="width:340px;flex:none"><h2>Upload your own design</h2><p class="muted cap">Use a clear PNG or JPG, up to 5 MB and at least 1200 px wide.</p>
    <div id="up-err" role="alert" class="banner" hidden></div>
    <input type="file" id="file" accept="image/png,image/jpeg" class="sr"><button class="btn full" data-act="choose">Choose file</button>
    <button class="link mt" data-act="blank">Start from a blank ${prod(d.product).name.toLowerCase()}</button></aside></div>`);
};
function preview() {
  const d = S.design, tpl = DB.templates.find(x => x.id === d.template), txt = d.file ? '' : tpl ? tpl.text : '';
  const img = d.file ? `<image href="${d.file}" x="62" y="62" width="76" height="60" preserveAspectRatio="xMidYMid meet"/>` : '';
  return art(d.product, colourHex(d.colour), txt, true).replace('</svg>', img + '</svg>');
}
R.s05 = () => {
  const d = S.design, st = fetchy('preview', 'preview');
  if (st === 'load') return shell('Design Studio', `${crumb('Design Studio', 'Check preview')}<div class="card state"><h2>Loading 3D preview…</h2><p class="muted" style="margin:0">Your design is being prepared. This usually takes a few seconds.</p><div class="bar" style="width:420px"><i style="width:55%"></i></div><button class="btn sec" data-go="#/s04">Cancel</button></div>`);
  if (st === 'err') return shell('Design Studio', stateBlock('!', 'Could not load the 3D preview', 'Your design is saved. Check your connection and try again, or go back and change the template.', `<button class="btn" data-act="retry" data-k="preview">Try again</button><button class="btn sec" data-go="#/s04">Go back</button>`, true));
  if (!d.template && !d.file && !d.blank) return shell('Design Studio', stateBlock('i', 'Nothing to preview yet', 'Pick a template or upload your own design and it will appear here.', `<button class="btn" data-go="#/s04">Browse templates</button>`));
  return shell('Design Studio', `${crumb('Design Studio', prod(d.product).name, 'Check preview')}<div class="row" style="justify-content:space-between;align-items:center"><h1>${t('Check your design')}</h1>${steps(2)}</div>
  <div class="card mt"><div class="stage" id="stage" aria-label="3D preview. Drag to rotate, scroll to zoom."><div class="obj" id="obj" style="height:300px">${preview().replace('<svg ', '<svg style="height:100%" ')}</div></div><p class="cap muted" style="text-align:center;margin:6px 0 0">Drag to rotate · scroll to zoom</p>
   <div class="toolbar"><button class="link" data-act="undo" ${d.hist.length ? '' : 'disabled'}>Undo</button><button class="link" data-act="redo" ${d.redo.length ? '' : 'disabled'}>Redo</button>
    <span><b>Colour: ${d.colour}</b></span><span class="row gap2" role="group" aria-label="Colour">${DB.colours.map(c => `<button class="swatch" data-col="${c.name}" style="background:${c.hex}" aria-label="${c.name}" aria-pressed="${d.colour === c.name}"></button>`).join('')}</span>
    ${d.product === 'tshirt' || d.product === 'hoodie' ? `<span><b>Size: ${d.size}</b></span><span class="row gap2" role="group" aria-label="Size">${DB.sizes.map(s => `<button class="chip" style="border-radius:8px" data-size="${s}" aria-pressed="${d.size === s}">${s}</button>`).join('')}</span>` : ''}</div></div>
  <div class="actionbar"><button class="btn sec" data-go="#/s04">Back to templates</button><span class="muted cap">${tpl() } · ${prod(d.product).name} · ${d.colour}${d.product === 'tshirt' || d.product === 'hoodie' ? ' · Size ' + d.size : ''}</span><button class="btn" data-act="approve">${t('Approve design')}</button></div>`);
};
const tpl = () => { const x = DB.templates.find(x => x.id === S.design.template); return S.design.file ? 'Your upload' : x ? x.name : 'Blank'; };
R.s06 = () => {
  const st = fetchy('vendors', 'vendors');
  const head = list => shell('Find a Vendor', `<div class="row" style="justify-content:space-between;align-items:center"><h1>Find a Vendor</h1><span class="note cap">Design attached: ${tpl()} ${prod(S.design.product).name} · ${S.design.colour} · Size ${S.design.size}</span></div>${list}`);
  const side = `<aside class="card" style="width:260px;flex:none;align-self:flex-start"><h2>Filters</h2>
    <div class="field mt"><label for="fp">Price</label><select id="fp" class="inp" data-f="fPrice">${[[500, 'Up to Rs. 500'], [1000, 'Up to Rs. 1,000'], [1500, 'Up to Rs. 1,500']].map(([v, l]) => `<option value="${v}" ${S.fPrice == v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label for="fr">Rating</label><select id="fr" class="inp" data-f="fRating">${[[4, '4 stars and above'], [4.5, '4.5 and above']].map(([v, l]) => `<option value="${v}" ${S.fRating == v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label for="fd">Distance</label><select id="fd" class="inp" data-f="fDist">${[[10, 'Within 10 km'], [100, 'Within 100 km'], [2000, 'Any distance']].map(([v, l]) => `<option value="${v}" ${S.fDist == v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label for="ft">Turnaround</label><select id="ft" class="inp" data-f="fDays">${[[3, 'Up to 3 days'], [5, 'Up to 5 days'], [7, 'Up to 7 days']].map(([v, l]) => `<option value="${v}" ${S.fDays == v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <button class="link" data-act="clear">Clear filters</button></aside>`;
  const bar = `<div class="row gap2"><div class="col"><label class="sr" for="q">Search</label><input id="q" class="inp" placeholder="Search by product, vendor name or city" value="${esc(S.q)}"></div><select class="inp" style="width:200px" data-f="sort" aria-label="Sort"><option value="rating" ${S.sort === 'rating' ? 'selected' : ''}>Sort: Best rated</option><option value="price" ${S.sort === 'price' ? 'selected' : ''}>Sort: Lowest price</option><option value="days" ${S.sort === 'days' ? 'selected' : ''}>Sort: Fastest</option></select></div>`;
  if (st === 'load') return head(`<div class="row mt3">${side}<div class="col">${bar}<p class="cap muted">Finding vendors for your ${prod(S.design.product).name}…</p>${'<div class="skel" style="margin-bottom:16px"></div>'.repeat(4)}</div></div>`);
  if (st === 'err') return head(`<div class="row mt3">${side}<div class="col">${bar}<p class="cap muted">We could not load vendors.</p>${stateBlock('!', 'Could not load vendors', 'No internet connection. Check your connection and try again. Your design is still attached.', `<button class="btn" data-act="retry" data-k="vendors">Try again</button><button class="btn sec" data-go="#/s05">Go back</button>`, true)}</div></div>`);
  const q = S.q.toLowerCase();
  let list = DB.vendors.filter(v => v.from <= S.fPrice + 1000 * 0 && v.rating >= S.fRating && v.km <= S.fDist && v.days <= S.fDays && (!q || (v.name + v.city + prod(S.design.product).name).toLowerCase().includes(q)));
  list.sort((a, b) => S.sort === 'price' ? a.from - b.from : S.sort === 'days' ? a.days - b.days : b.rating - a.rating);
  const rows = list.length ? list.map(v => `<div class="vrow"><div class="thumb">${art(v.thumb, '#1B1B2F')}</div><div><b>${v.name}</b><div class="cap muted">${v.city} · ${v.km} km</div></div><div><b>${v.rating}</b><div class="cap muted">${v.reviews} reviews</div></div><div><b>${v.days} days</b><div class="cap muted">turnaround</div></div><div><b>From ${rs(v.from)}</b><div class="cap muted">per item</div></div><button class="btn sec" data-go="#/s07/${v.id}">View profile</button></div>`).join('')
    : stateBlock('🔍', 'No vendors match your filters', `No vendor offers ${prod(S.design.product).name.toLowerCase()} printing within ${S.fDist} km for up to ${rs(S.fPrice)}. Try a wider distance or a higher price limit.`, '<button class="btn sec" data-act="clear">Clear filters</button>');
  return head(`<div class="row mt3">${side}<div class="col">${bar}<p class="cap muted">Click a vendor row to see past work and reviews. Showing ${list.length} of ${DB.vendors.length} vendors.</p>${rows}</div></div>`);
};
R.s07 = id => {
  const v = vend(id); if (!v) return R.s06();
  const d = S.design;
  return shell('Find a Vendor', `${crumb('Find a Vendor', v.name)}<div class="row">
  <div class="col"><div class="card"><div class="row gap2" style="align-items:center"><div class="ico">${v.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</div><div><span class="badge ok">Verified vendor</span> <span class="badge">Top rated in ${v.city}</span><h1 style="font-size:28px">${v.name}</h1><div class="muted cap">${v.city} · ★ ${v.rating} (${v.reviews} reviews) · ${v.open}</div></div></div>
   <div class="grid g3 mt3"><div class="card cap"><span class="muted">Delivery</span><br><b>${v.days} days</b></div><div class="card cap"><span class="muted">${prod(d.product).name} from</span><br><b>${rs(v.from)}</b></div><div class="card cap"><span class="muted">On-time orders</span><br><b>${v.ontime}%</b></div></div>
   <h3 class="mt3">About this vendor</h3><p>${v.about}</p><h3>Sample work</h3><div class="grid g3">${['tshirt', 'mug', 'hoodie'].map(p => `<div class="art">${art(p, '#4338CA')}</div>`).join('')}</div></div>
   <div class="card mt"><h3>Recent reviews</h3>${v.reviewsList.map(r => `<div class="kv"><span><b>${r[0]}</b> ${'★'.repeat(r[1])}${'☆'.repeat(5 - r[1])}<br>${r[2]}</span></div>`).join('')}</div></div>
  <aside class="card" style="width:340px;flex:none;align-self:flex-start"><h3>Your design</h3><div class="art">${preview()}</div><b>${prod(d.product).name}, ${d.colour}</b><div class="cap muted">Size ${d.size} · ${S.qty} pieces<br>Template: ${tpl()}</div>
   <div class="kv mt"><span>Estimated price</span><b>${rs(v.from * S.qty)}</b></div><p class="cap muted">Final price is agreed in the quote. Delivery by Sat, 12 Dec.</p>
   <button class="btn full" data-act="ask-quote" data-v="${v.id}">Chat and get a quote</button><button class="btn sec full mt" data-go="#/s06">Back to vendors</button></aside></div>`);
};
R.s08 = () => {
  const v = vend(S.vendor) || DB.vendors[0], q = S.quote;
  return shell(S.role === 'customer' ? 'Find a Vendor' : 'In Progress', `${crumb('Find a Vendor', v.name, 'Chat and quote')}<div class="row">
  <section class="card col"><div class="row gap2" style="align-items:center"><div class="ico">PH</div><div><b>${v.name}</b><div class="cap muted">Online · usually replies in 10 minutes</div></div>${q ? `<span class="badge warn" style="margin-inline-start:auto">${S.quoteAccepted ? 'Quote accepted' : 'Waiting for your reply'}</span>` : ''}</div>
   <div class="chat mt3" id="chat" aria-live="polite">${S.chat.map(m => `<div class="msg ${m.me ? 'me' : ''}">${esc(m.t)}</div>`).join('')}
    ${q ? `<div class="card" style="max-width:420px"><b>Quote Q-2041</b><div class="kv"><span>${S.qty} × ${prod(S.design.product).name} at ${rs(v.from)}</span><b>${rs(v.from * S.qty)}</b></div><div class="kv"><span>Delivery to Model Town, Lahore</span><b>${rs(150)}</b></div><div class="kv"><b>Total</b><b>${rs(v.from * S.qty + 150)}</b></div><p class="cap muted">Ready by Saturday, 12 December. Pay after you accept the quote.</p>
      ${S.quoteAccepted ? '<span class="badge ok">Accepted</span>' : '<div class="row gap2"><button class="btn" data-act="accept-quote">Accept quote</button><button class="btn sec" data-act="ask-changes">Ask for changes</button></div>'}</div>` : ''}</div>
   <form id="msgform" class="row gap2 mt3"><label class="sr" for="msg">Message</label><input id="msg" class="inp" placeholder="Write a message to ${esc(v.name)}" autocomplete="off"><button class="btn" type="submit">Send</button></form><div class="err" id="msg-e" role="alert">Type a message before sending.</div></section>
  <aside class="card" style="width:340px;flex:none;align-self:flex-start"><h3>Your design</h3><b>${prod(S.design.product).name}, ${S.design.colour}</b><div class="cap muted">Size ${S.design.size} · ${S.qty} pieces · ${tpl()} template</div><h3 class="mt3">Your order so far</h3>
   <ol class="tl">${['Design ready', 'Vendor chosen', 'Chat and agree on a quote', 'Pay and confirm'].map((s, i) => `<li class="${i < 2 + (S.quoteAccepted ? 1 : 0) ? 'done' : i === 2 + (S.quoteAccepted ? 1 : 0) ? 'cur' : ''}">${s}</li>`).join('')}</ol><p class="cap muted">You only pay after you accept the quote. You can ask for changes as many times as you need.</p></aside></div>`);
};
R.s09 = () => {
  if (!S.quoteAccepted) return R.s08();
  const v = vend(S.vendor), d = S.design, items = v.from * S.qty, tot = items + 150;
  return shell('Find a Vendor', `${crumb('Find a Vendor', v.name, 'Order summary')}<h1>Check your order</h1><p class="muted">Make sure everything is right before you pay.</p>${steps(0, ['Order summary', 'Payment', 'Confirmation'])}
  <div class="row mt3"><div class="col"><div class="card"><h3>Your items</h3><div class="row gap2" style="align-items:center"><div class="thumb" style="width:72px">${art(d.product, colourHex(d.colour))}</div><div class="col"><b>${prod(d.product).name}, ${d.colour}</b><div class="cap muted">Size ${d.size} · ${tpl()} template · ${rs(v.from)} each</div></div><div class="row gap2" style="align-items:center"><button class="chip" data-act="qty" data-d="-1" aria-label="Decrease quantity">−</button><b>${S.qty}</b><button class="chip" data-act="qty" data-d="1" aria-label="Increase quantity">+</button></div><b>${rs(items)}</b></div></div>
   <div class="card mt"><div class="row" style="justify-content:space-between"><div><b>${v.name}</b><div class="cap muted">★ ${v.rating} · Quote Q-2041 agreed</div></div><button class="link" data-go="#/s06">Change vendor</button></div></div>
   <div class="card mt"><div class="row" style="justify-content:space-between"><div><h3>Delivery</h3>${esc((S.me && S.me.address) || 'Add your delivery address in My Account')}<div class="cap muted">${esc(firstName())} · ${esc((S.me && S.me.phone) || '')}</div></div><button class="link" data-act="edit-addr">Edit</button></div><p class="note mt">Estimated delivery: Saturday, 12 December (3 days from today)</p></div></div>
  <aside class="card" style="width:340px;flex:none;align-self:flex-start"><h3>Order total</h3><div class="kv"><span>${S.qty} × ${prod(d.product).name}</span><span>${rs(items)}</span></div><div class="kv"><span>Delivery, Model Town</span><span>${rs(150)}</span></div><div class="kv"><b>Total</b><b style="font-size:20px">${rs(tot)}</b></div>
   <p class="cap muted">This is the price you agreed in quote Q-2041. You pay after you review it here.</p><button class="btn full" data-go="#/s10">Continue to payment</button><button class="btn sec full mt" data-go="#/s07/${v.id}">Back to vendor</button></aside></div>`);
};
const total = () => vend(S.vendor).from * S.qty + 150;
R.s10 = () => {
  const v = vend(S.vendor);
  return shell('Find a Vendor', `${crumb('Find a Vendor', v.name, 'Payment')}<div class="row" style="justify-content:space-between;align-items:center"><div><h1>How do you want to pay?</h1><p class="muted">You will not be charged until you confirm.</p></div>${steps(1, ['Order summary', 'Payment', 'Confirmation'])}</div>
  ${S.payErr ? `<div class="banner" role="alert" style="display:block"><b>⚠ Payment did not go through</b><p style="margin:4px 0 8px">Your account was not charged and no order was created. Check the wallet number and try again, or pay with cash on delivery instead.</p><div class="row gap2"><button class="btn" data-act="pay-retry">Try again</button><button class="btn sec" data-act="pay-cod">Pay with cash on delivery instead</button></div></div>` : ''}
  <div class="row mt"><div class="col card"><h3>Payment method</h3>
   <div role="radiogroup" aria-label="Payment method">
    <label class="card" style="display:block;margin-bottom:12px;font-weight:400"><input type="radio" name="pay" value="online" ${S.pay === 'online' ? 'checked' : ''}> <b>Pay online</b><div class="cap muted">Easypaisa, JazzCash or bank card. Payment is simulated in this project.</div></label>
    <div id="walletbox" ${S.pay === 'online' ? '' : 'hidden'}><div class="field"><label for="wallet">Wallet mobile number</label><input id="wallet" class="inp" inputmode="numeric" maxlength="11" value="${esc(S.wallet)}" placeholder="03001234567" aria-describedby="wallet-e"><div class="cap muted">Use the number linked to your Easypaisa or JazzCash account. (Demo: a number ending in 0000 fails.)</div><div class="err" id="wallet-e" role="alert"></div></div></div>
    <label class="card" style="display:block;font-weight:400"><input type="radio" name="pay" value="cod" ${S.pay === 'cod' ? 'checked' : ''}> <b>Cash on delivery</b><div class="cap muted">Pay ${rs(total())} to the rider when your order arrives.</div></label></div></div>
  <aside class="card" style="width:340px;flex:none;align-self:flex-start"><h3>Your order</h3><div class="cap">${S.qty} × ${prod(S.design.product).name}, ${S.design.colour}, ${S.design.size}<br>${v.name}</div><div class="kv mt"><span>Delivery by</span><b>Sat, 12 Dec</b></div><div class="kv"><b>Total</b><b style="font-size:20px">${rs(total())}</b></div><p class="cap muted">The vendor gets a WhatsApp alert as soon as you confirm.</p>
   <button class="btn full" id="confirm" ${S.pay === 'cod' || /^03\d{9}$/.test(S.wallet) ? '' : 'disabled'}>Confirm order</button><button class="btn sec full mt" data-go="#/s09">Back to order summary</button></aside></div>`);
};
R.s11 = () => {
  const o = S.orders.find(x => x.id === S.lastOrder) || S.orders[0];
  return shell('Find a Vendor', `<div class="card state" style="border:2px solid var(--success)"><div class="ico" style="background:var(--success)" aria-hidden="true">✓</div><h1>${t('Order placed!')}</h1><b>Order ${o.id} · ${esc(o.vendorName)}</b>
   <div style="width:min(420px,100%);text-align:start"><div class="kv"><span>Items</span><b>${o.qty} × ${o.product}, ${o.colour}, ${o.size}</b></div><div class="kv"><span>${o.pay}</span><b>${rs(o.total)}</b></div><div class="kv"><span>Delivery to</span><b>${esc(o.addr)}</b></div><div class="kv"><span>Delivery by</span><b>Saturday, 12 December</b></div></div>
   <p class="note">${esc(o.vendorName)} has been alerted on WhatsApp and will confirm shortly.</p><div class="row gap2"><button class="btn" data-go="#/s13/${o.id}">${t('Track my order')}</button><button class="btn sec" data-go="#/s02">Back to Home</button></div></div>`);
};
R.s12 = () => {
  const mine = mineOrders(), f = S.ofilter;
  const list = mine.filter(o => f === 'All' || (f === 'In progress' ? o.status < 5 : o.status === 5));
  const body = !mine.length ? stateBlock('i', 'No orders yet', 'When you place an order, you can follow it here.', `<button class="btn" data-go="#/s03">${t('Start a design')}</button>`)
    : list.map(o => `<div class="card mt row" style="align-items:center"><div class="thumb">${art((DB.products.find(p => p.name === o.product) || { id: 'tshirt' }).id, '#1B1B2F')}</div><div class="col"><b>${o.qty} × ${o.product}, ${o.colour}</b><div class="cap muted">${esc(o.vendorName)} · ${o.id}<br>Placed ${o.placed} · ${o.status === 5 ? 'Delivered' : 'Delivery by ' + o.due}</div></div><span class="badge ${o.status === 5 ? 'ok' : ''}">${DB.statusSteps[o.status]}</span><b>${rs(o.total)}</b>${o.status < 5 ? `<button class="btn" data-go="#/s13/${o.id}">Track order</button>` : `<button class="btn sec" data-act="reorder" data-id="${o.id}">Reorder</button>`}</div>`).join('') || stateBlock('i', 'No orders here', 'Try another filter.', '<button class="btn sec" data-ofilter="All">Show all</button>');
  return shell('My Orders', `<h1>My Orders</h1><p class="muted">${mine.length} orders. Tap an order to follow it.</p><div class="row gap2" role="group" aria-label="Filter">${['All', 'In progress', 'Delivered'].map(x => `<button class="chip" data-ofilter="${x}" aria-pressed="${f === x}">${x}</button>`).join('')}</div>${body}`);
};
R.s13 = id => {
  const o = S.orders.find(x => x.id === id && (x.owner === (S.me && S.me.phone))) || mineOrders()[0];
  if (!o) return shell('My Orders', stateBlock('i', 'No orders yet', 'When you place an order, you can follow it here.', `<button class="btn" data-go="#/s03">${t('Start a design')}</button>`));
  const st = fetchy('track_' + o.id, 'tracking');
  if (st === 'load') return shell('My Orders', `<div class="skel mt3"></div><div class="skel mt"></div>`);
  if (st === 'err') return shell('My Orders', stateBlock('!', 'We could not load your order status', `Order ${o.id} is safe. The tracking page could not reach the server. Check your internet connection and try again.`, `<button class="btn" data-act="retry" data-k="track_${o.id}">Try again</button><button class="btn sec" data-go="#/s12">Back to My Orders</button>`, true));
  const sub = ['Today, 10:42 AM', 'Today, 10:55 AM. Your design is locked.', 'Your items are being printed.', 'We will tell you when it is packed.', 'A rider brings it to your address.', 'Estimated ' + o.due];
  return shell('My Orders', `<div class="row" style="justify-content:space-between;align-items:center"><h1>Order ${o.id}</h1><span class="badge ${o.status === 5 ? 'ok' : ''}">${DB.statusSteps[o.status]}</span></div><p class="note">Estimated delivery: ${o.due}</p>
  <div class="row mt3"><section class="card col"><h2>Where is my order?</h2><ol class="tl mt">${DB.statusSteps.map((s, i) => `<li class="${i < o.status ? 'done' : i === o.status ? 'cur' : ''}"><b>${s}</b><div class="cap muted">${i <= o.status ? sub[i] : (i === 5 ? sub[5] : '')}</div></li>`).join('')}</ol></section>
  <aside class="card" style="width:340px;flex:none;align-self:flex-start"><h3>Order summary</h3><div class="cap">${o.qty} × ${o.product}, ${o.colour}, ${o.size}<br>${o.design} template</div><div class="kv mt"><span>${o.pay}</span><b>${rs(o.total)}</b></div><div class="kv"><span>Deliver to</span><b style="text-align:end">${esc(o.addr)}</b></div>
   <hr style="border:0;border-top:1px solid var(--line)"><b>${esc(o.vendorName)}</b><div class="cap muted">★ ${(vend(o.vendor) || {}).rating || 4.8}</div><button class="btn full mt" data-act="chat-vendor" data-v="${o.vendor}">Chat with vendor</button><button class="link" data-act="help">Need help with this order?</button></aside></div>`);
};
R.s14 = () => {
  const u = Object.assign({ city: '', address: '' }, S.me || {});
  return shell('My Account', `${S.saveErr ? `<div class="banner" role="alert"><span>⚠ Your changes were not saved. Check your connection and try again.</span><button class="btn" data-act="retry-save">Try again</button></div>` : ''}<h1>My Account</h1><p class="muted">Your profile, saved designs and orders.</p>
  <div class="row mt"><div style="width:340px;flex:none"><section class="card"><div class="row gap2" style="align-items:center"><div class="ico">${esc(initials())}</div><div><h3>${esc(u.name)}</h3><div class="cap muted">Customer account</div></div></div>
   <div class="kv mt"><span class="muted">Mobile</span><b>${esc(u.phone || '')}</b></div><div class="kv"><span class="muted">City</span><b>${esc(u.city || '-')}</b></div><div class="kv"><span class="muted">Address</span><b style="text-align:end">${esc(u.address || 'Not added yet')}</b></div><button class="btn sec full mt" data-act="edit-profile">Edit profile</button></section>
   <section class="card mt"><h3>Settings</h3><div class="kv"><span>Language</span><button class="lang" data-act="lang">${S.lang === 'ur' ? 'اردو / English' : 'English / اردو'}</button></div><div class="kv"><span>WhatsApp order alerts</span><button class="chip" style="border-radius:8px" data-act="alerts" aria-pressed="${S.alerts !== false}">${S.alerts !== false ? 'On' : 'Off'}</button></div>
   <div style="text-align:center"><button class="link" data-act="help">Help and support</button><br><button class="link" data-act="logout">${t('Log out')}</button></div></section></div>
  <div class="col"><section class="card"><div class="row" style="justify-content:space-between"><h3>Saved designs</h3><span class="cap muted">3 designs</span></div><div class="grid g3 mt">${DB.saved.map((s, i) => `<button class="tile" data-act="open-saved"><div class="art">${art(['tshirt', 'mug', 'tote'][i], ['#1B1B2F', '#4338CA', '#B54708'][i], '')}</div><b>${s[0]}</b><div class="cap muted">${s[1]}</div></button>`).join('')}</div></section>
   <div class="row mt"><section class="card col"><h3>Order again</h3><p>4 × Mug, White<br><span class="cap muted">Rangreza Prints · Delivered 28 Nov</span></p><button class="btn sec full" data-act="reorder" data-id="DD-10455">Reorder</button></section>
   <section class="card col"><h3>Returns and refunds</h3><p class="muted">Something wrong with a delivered order? Tell us within 7 days and we will sort it out with the vendor.</p><button class="btn sec full" data-act="report">Report a problem</button></section></div></div></div>`);
};
// ----- vendor -----
const vOrders = () => S.orders.filter(o => o.vendor === ((S.me && S.me.vendorId) || 'v1'));
R.s15 = () => {
  const st = fetchy('vorders', 'orders');
  const shellV = b => shell('New Orders', b);
  if (st === 'load') return shellV(`<h1>New orders</h1><p class="muted">Checking for new orders…</p>${'<div class="skel mt"></div>'.repeat(3)}`);
  if (st === 'err') return shellV(`<h1>New orders</h1><p class="muted">We could not check for new orders.</p>${stateBlock('!', 'Could not load orders', 'No internet connection. Check your connection and try again. Your orders are safe and any new ones will show up here.', `<button class="btn" data-act="retry" data-k="vorders">Try again</button><button class="btn sec" data-go="#/s17">Open In Progress</button>`, true)}`);
  const list = vOrders().filter(o => o.status === 0 && !o.rejected), done = vOrders().filter(o => o.status === 5).length;
  return shellV(`<h1>New orders</h1><p class="muted">${list.length ? list.length + ' orders are waiting for you. Newest first.' : 'You have no new orders to review.'}</p><div class="row gap2"><span class="badge">New ${list.length}</span><span class="badge">In progress ${vOrders().filter(o => o.status > 0 && o.status < 5).length}</span><span class="badge ok">${done + 11} Completed this week</span></div>
  ${list.length ? list.map(o => `<button class="tile mt" data-go="#/s16/${o.id}"><div class="row" style="align-items:center"><div class="col"><b>${o.qty} × ${o.product}</b><div class="cap muted">${esc(o.customer)} · ${o.id}<br>${o.colour} · Size ${o.size}</div></div><div class="col cap"><b>Deadline: ${o.due}</b><br>Posted ${o.placed}</div><b>${rs(o.total)}</b><span class="link">Open ›</span></div></button>`).join('')
    : stateBlock('i', 'No new orders right now', 'New orders show up here, and you get a WhatsApp alert.', '<button class="btn" data-go="#/s17">Open In Progress</button>')}`);
};
R.s16 = id => {
  const o = S.orders.find(x => x.id === id); if (!o) return R.s15();
  return shell('New Orders', `<div class="row" style="justify-content:space-between;align-items:center"><h1>Order ${o.id}</h1><span class="badge warn">New</span></div><p class="muted">Posted ${o.placed} by ${esc(o.customer)}</p>
  <div class="row mt"><div class="col"><div class="card"><h3>Design file</h3><div class="row gap2" style="align-items:center"><div class="thumb">${art('tshirt', '#1B1B2F')}</div><div class="col"><b>${o.design.replace(/ /g, '-')}-front.png</b><div class="cap muted">2.1 MB · 3000 × 3000 px · Print-ready</div></div><button class="btn sec" data-act="dl">Download design file</button></div></div>
   <div class="card mt"><h3>Order details</h3>${[['Product', o.product + ', cotton'], ['Colour', o.colour], ['Size', o.size], ['Quantity', o.qty + ' pieces'], ['Print area', 'Front chest, 25 × 25 cm'], ['Customer', o.customer], ['Deliver to', o.addr], ['Customer deadline', o.due], ['Payment', o.pay + ', ' + rs(o.total)]].map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><b style="text-align:end">${esc(v)}</b></div>`).join('')}</div></div>
  <aside class="card" style="width:340px;flex:none;align-self:flex-start"><h3>Your decision</h3><div class="field"><label for="cdate">Completion date</label><input id="cdate" class="inp" value="${o.due}"><div class="cap muted">Pre-filled from the customer’s deadline.</div><div class="err" id="cdate-e" role="alert">Enter a completion date.</div></div><p class="cap muted">Accepting locks the design. Any later change needs the customer’s approval again.</p>
   <button class="btn full" data-act="accept" data-id="${o.id}">${t('Accept order')}</button><button class="btn sec full mt" data-act="chat-cust">Message customer</button><button class="btn danger full mt" data-act="reject" data-id="${o.id}">Reject order</button></aside></div>`);
};
R.s17 = () => {
  const list = vOrders().filter(o => o.status > 0 && o.status < 5);
  return shell('In Progress', `<h1>In progress</h1><p class="muted">${list.length} accepted orders. Customers see every status change on their tracking screen.</p>
  ${list.length ? list.map(o => `<div class="card mt row" style="align-items:center"><div class="col"><b>${o.qty} × ${o.product}</b><div class="cap muted">${esc(o.customer)} · ${o.id}</div></div><div class="cap">Due ${o.due}</div><span class="badge">${DB.statusSteps[o.status]}</span><button class="btn sec" data-act="status" data-id="${o.id}">Update status</button></div>`).join('') : stateBlock('i', 'Nothing in progress', 'Accepted orders appear here.', '<button class="btn" data-go="#/s15">Open New Orders</button>')}`);
};
R.s18 = () => { const list = vOrders().filter(o => o.status === 5); return shell('Completed', `<h1>Completed</h1>${list.length ? list.map(o => `<div class="card mt row"><div class="col"><b>${o.qty} × ${o.product}</b><div class="cap muted">${esc(o.customer)} · ${o.id}</div></div><span class="badge ok">Delivered</span></div>`).join('') : stateBlock('i', 'No completed orders yet', 'Delivered orders appear here.', '')}`); };
// ----- app-wide -----
R.welcome = () => shell('Design Studio', stateBlock('✓', 'Welcome to DesignDrop', 'Three steps: 1. Pick a product. 2. Choose a template or upload your design and check it in 3D. 3. Pick a vendor near you and place the order.', `<button class="btn" data-act="start">Get started</button><button class="btn sec" data-act="skip">Skip for now</button>`));
R.session = () => `<div style="min-height:100vh;display:grid;place-items:center">${stateBlock('i', 'Your session has ended', 'For your safety we signed you out after 30 minutes of no activity. Log in again to continue.', `<button class="btn" data-go="#/s01">Log in</button>`)}</div>`;
R.error = () => `<div style="min-height:100vh;display:grid;place-items:center">${stateBlock('!', 'Something went wrong on our side', 'Your order is safe and nothing was charged twice. Please try again in a few minutes.', `<button class="btn" data-go="#/s02">Try again</button><button class="btn sec" data-go="#/s02">Back to Home</button>`, true)}</div>`;
R.s01.public = R.session.public = R.error.public = true;

// ---------- router ----------
function render() {
  try {
    const [, name, arg] = (location.hash || '#/s01').split('/');
    let fn = R[name] || R.s01;
    if (S.role && !R[name]) fn = R[homeHash().slice(2)];
    const pub = ['s01', 'session', 'error', 'signup', 'forgot'].includes(name);
    trackNav();
    if (!pub && !S.role) { go('#/s01'); return; }
    if (S.role === 'vendor' && ['s02', 's03', 's04', 's05', 's06', 's07', 's09', 's10', 's11', 's12', 's13', 's14'].includes(name)) fn = R.s15;
    if (S.role === 'customer' && ['s15', 's16', 's17', 's18'].includes(name)) fn = R.s02;
    if (pub && S.role && ['s01', 'signup', 'forgot'].includes(name)) { go(S.role === 'vendor' ? '#/s15' : '#/s02'); return; }
    document.body.dir = S.lang === 'ur' ? 'rtl' : 'ltr';
    $('#app').innerHTML = fn(decodeURIComponent(arg || ''));
    document.title = 'DesignDrop';
    afterRender(name);
    $('#app').querySelector('h1,h2') && $('#app').querySelector('h1,h2').setAttribute('tabindex', '-1');
    save();
  } catch (e) { console.error(e); $('#app').innerHTML = R.error(); }
}
function afterRender(name) {
  if (name === 's01' || !name) bindLogin();
  if (name === 'signup') bindSignup();
  if (name === 'forgot') bindForgot();
  if (name === 's05') bindStage();
  if (name === 's06') { const q = $('#q'); if (q) q.oninput = () => { S.q = q.value; clearTimeout(afterRender.t); afterRender.t = setTimeout(() => { const pos = q.selectionStart; render(); const n = $('#q'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 250); }; }
  if (name === 's08') { const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight; bindMsg(); }
  if (name === 's10') bindPay();
}
window.addEventListener('hashchange', () => { closeModal(); render(); window.scrollTo(0, 0); });
window.addEventListener('online', () => { $('#offline').hidden = true; });
window.addEventListener('offline', () => { $('#offline').hidden = false; });
['click', 'keydown'].forEach(ev => document.addEventListener(ev, () => { S.lastActive = Date.now(); }, { passive: true }));
setInterval(() => { if (S.role && Date.now() - S.lastActive > 30 * 60 * 1000) { S.role = null; S.me = null; save(); go('#/session'); } }, 30000);

// ---------- login form (errors update in place so focus is never lost) ----------
function bindLogin() {
  const f = $('#login'); if (!f) return;
  const ph = $('#phone'), pw = $('#pw'), btn = $('#loginbtn');
  const vPh = () => /^03\d{9}$/.test(ph.value), vPw = () => pw.value.length >= 8;
  const show = (inp, errId, ok, msg) => { const e = $('#' + errId); inp.classList.toggle('bad', !ok); e.textContent = ok ? '' : msg; e.classList.toggle('on', !ok); inp.setAttribute('aria-invalid', String(!ok)); };
  const sync = () => { btn.disabled = !(vPh() && vPw()); };
  ph.addEventListener('input', () => { ph.value = ph.value.replace(/\D/g, ''); sync(); if (ph.classList.contains('bad') && vPh()) show(ph, 'phone-e', true); });
  pw.addEventListener('input', () => { sync(); if (pw.classList.contains('bad') && vPw()) show(pw, 'pw-e', true); });
  ph.addEventListener('blur', () => { if (ph.value) show(ph, 'phone-e', vPh(), 'Enter an 11-digit mobile number, e.g. 03001234567.'); });
  pw.addEventListener('blur', () => { if (pw.value) show(pw, 'pw-e', vPw(), 'Password must have at least 8 characters.'); });
  $('#showpw').onclick = e => { const sh = pw.type === 'password'; pw.type = sh ? 'text' : 'password'; e.target.textContent = sh ? t('Hide') : t('Show'); };
  f.addEventListener('submit', ev => {
    ev.preventDefault();
    show(ph, 'phone-e', vPh(), 'Enter an 11-digit mobile number, e.g. 03001234567.'); show(pw, 'pw-e', vPw(), 'Password must have at least 8 characters.');
    if (!(vPh() && vPw())) return;
    const fe = $('#form-e'); fe.classList.remove('on');
    if (!online()) { fe.textContent = 'No internet connection. Check your connection and try again.'; fe.classList.add('on'); return; }
    btn.classList.add('loading'); btn.disabled = true; btn.textContent = 'Logging in…';
    setTimeout(() => {
      const role = S.loginRole || 'customer', u = findAcc(ph.value, role);
      btn.classList.remove('loading'); btn.textContent = t('Log in'); btn.disabled = false;
      if (S.attempts <= 0) { fe.textContent = 'Too many wrong attempts. This account is locked for 15 minutes.'; fe.classList.add('on'); return; }
      if (!u) { fe.textContent = 'No account with this number. Check the number or create an account.'; fe.classList.add('on'); return; }
      if (pw.value !== pwOf(u)) { S.attempts--; save(); fe.textContent = S.attempts > 0 ? `Wrong password. ${S.attempts} attempts left.` : 'Too many wrong attempts. This account is locked for 15 minutes.'; fe.classList.add('on'); pw.focus(); return; }
      S.attempts = 3; S.me = Object.assign({}, u, { role }); delete S.me.password; S.role = role; S.loaded = {}; S.lastActive = Date.now(); save();
      go(role === 'vendor' ? '#/s15' : (S.onboarded ? '#/s02' : '#/welcome'));
    }, 800);
  });
}
// ---------- 3D-style stage ----------
function bindStage() {
  const st = $('#stage'), ob = $('#obj'); if (!st) return; let ry = 0, rx = 0, z = 1, dn = false, sx = 0, sy = 0;
  const ap = () => ob.style.transform = `rotateY(${ry}deg) rotateX(${rx}deg) scale(${z})`;
  st.onpointerdown = e => { dn = true; sx = e.clientX; sy = e.clientY; st.setPointerCapture(e.pointerId); st.style.cursor = 'grabbing'; };
  st.onpointermove = e => { if (!dn) return; ry += (e.clientX - sx) * .6; rx = Math.max(-30, Math.min(30, rx - (e.clientY - sy) * .3)); sx = e.clientX; sy = e.clientY; ap(); };
  st.onpointerup = () => { dn = false; st.style.cursor = 'grab'; };
  st.onwheel = e => { e.preventDefault(); z = Math.max(.6, Math.min(1.6, z - e.deltaY * .001)); ap(); };
}
function bindMsg() {
  const f = $('#msgform'); if (!f) return;
  f.onsubmit = e => { e.preventDefault(); const i = $('#msg'), v = i.value.trim(); $('#msg-e').classList.toggle('on', !v); if (!v) { i.classList.add('bad'); return; }
    S.chat.push({ me: true, t: v }); save();
    if (S.role === 'customer' && S.quote) setTimeout(() => { S.chat.push({ me: false, t: 'Thanks. We have noted this and will reply within 10 minutes.' }); save(); if (location.hash.startsWith('#/s08')) render(); }, 900);
    render(); };
}
function bindPay() {
  const w = $('#wallet'), c = $('#confirm');
  document.querySelectorAll('input[name=pay]').forEach(r => r.onchange = () => { S.pay = r.value; $('#walletbox').hidden = S.pay !== 'online'; c.disabled = !(S.pay === 'cod' || /^03\d{9}$/.test(S.wallet)); save(); });
  if (w) { w.oninput = () => { w.value = w.value.replace(/\D/g, ''); S.wallet = w.value; c.disabled = !(S.pay === 'cod' || /^03\d{9}$/.test(S.wallet)); if (w.classList.contains('bad') && /^03\d{9}$/.test(w.value)) { w.classList.remove('bad'); $('#wallet-e').classList.remove('on'); } };
    w.onblur = () => { if (w.value && !/^03\d{9}$/.test(w.value)) { w.classList.add('bad'); const e = $('#wallet-e'); e.textContent = 'Enter an 11-digit wallet number starting with 03.'; e.classList.add('on'); } }; }
  c.onclick = () => modal(`<h2>Place this order?</h2><p class="muted" style="margin:0">${S.qty} × ${prod(S.design.product).name} from ${esc(vend(S.vendor).name)}. You will ${S.pay === 'cod' ? 'pay ' + rs(total()) + ' to the rider on delivery' : 'pay ' + rs(total()) + ' now'}. You can cancel for free within 10 minutes.</p><div class="row gap2"><button class="btn" data-act="place">Yes, place order</button><button class="btn sec" data-act="closem">Go back</button></div>`);
}
function placeOrder() {
  closeModal();
  if (S.pay === 'online' && (!online() || S.wallet.endsWith('0000'))) { S.payErr = true; save(); render(); return; }
  S.payErr = false;
  const d = S.design, v = vend(S.vendor), id = 'DD-' + (10483 + S.orders.filter(o => o.mine && o.id > 'DD-10482').length);
  S.orders.unshift({ id, customer: myName(), owner: S.me.phone, mine: true, product: prod(d.product).name, colour: d.colour, size: d.size, qty: S.qty, vendor: v.id, vendorName: v.name, total: total(), status: 0, due: 'Sat, 12 Dec', placed: 'Today', pay: S.pay === 'cod' ? 'Cash on delivery' : 'Paid online', design: tpl(), addr: S.me.address || 'Lahore' });
  S.lastOrder = id; S.quote = null; S.quoteAccepted = false; S.chat = []; save(); go('#/s11');
}
// ---------- upload validation ----------
function bindFile() {
  const fi = $('#file'); if (!fi || fi.dataset.b) return; fi.dataset.b = 1;
  fi.onchange = () => {
    const f = fi.files[0], box = $('#up-err'); if (!f) return; box.hidden = true;
    const bad = m => { box.hidden = false; box.innerHTML = `<span>⚠ <b>This file is too big</b><br>${m}</span>`; };
    if (!/^image\/(png|jpeg)$/.test(f.type)) { box.hidden = false; box.innerHTML = `<span>⚠ <b>Wrong file type</b><br>${esc(f.name)} is not a PNG or JPG. Choose a PNG or JPG file.</span>`; return; }
    if (f.size > 5 * 1024 * 1024) { bad(`${esc(f.name)} is ${(f.size / 1048576).toFixed(1)} MB. Choose a PNG or JPG smaller than 5 MB.`); toast('File too large. The limit is 5 MB.', true); return; }
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { if (im.width < 1200) { box.hidden = false; box.innerHTML = `<span>⚠ <b>Image is too small</b><br>${esc(f.name)} is ${im.width} px wide. Choose an image at least 1200 px wide.</span>`; return; }
      const r = new FileReader(); r.onload = () => { S.design.file = r.result.length < 1.5e6 ? r.result : url; S.design.template = null; S.design.hist = []; S.design.redo = []; S.loaded.preview = undefined; save(); go('#/s05'); }; r.readAsDataURL(f); };
    im.onerror = () => { box.hidden = false; box.innerHTML = '<span>⚠ <b>We could not read this file</b><br>Choose another PNG or JPG.</span>'; };
    im.src = url;
  };
}
// ---------- sign-up and forgot password ----------
const authFrame = inner => `<div class="row authrow" style="min-height:100vh">
  <section class="col authleft"><button class="brand light" data-go="#/s01" aria-label="DesignDrop login">DesignDrop</button>
   <h1 style="color:#fff;font-size:40px;line-height:48px;margin-top:48px">Design it. Order it. Wear it.</h1>
   <p style="max-width:520px">Make a T-shirt or mug in minutes, choose a vendor you trust, and follow your order from the print shop to your door.</p>
   <ul style="line-height:2"><li>Pick a template or upload your own design</li><li>Compare vendors by price, rating and delivery days</li><li>Track every order and chat with your vendor</li></ul></section>
  <section class="col" style="display:grid;place-items:center;padding:32px"><div style="width:min(440px,100%)">${inner}</div></section></div>`;
const fieldHtml = (id, label, ph, extra = '', type = 'text') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" class="inp" type="${type}" placeholder="${ph}" ${extra}><div class="err" id="${id}-e" role="alert"></div></div>`;
const setErr = (id, ok, msg) => { const i = $('#' + id), e = $('#' + id + '-e'); if (!i || !e) return ok; i.classList.toggle('bad', !ok); e.textContent = ok ? '' : msg; e.classList.toggle('on', !ok); i.setAttribute('aria-invalid', String(!ok)); return ok; };
const PW_RULE = 'Use at least 8 characters with a letter and a number.';
const pwGood = v => v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v);
R.signup = () => authFrame(`<button class="back" data-go="#/s01">‹ Back to log in</button>
  <h2>Create your account</h2><p class="muted">It takes less than a minute.</p>
  <div class="row gap2 mt" role="radiogroup" aria-label="Account type"><button type="button" class="chip" id="r-customer" role="radio" aria-pressed="true">I am a customer</button><button type="button" class="chip" id="r-vendor" role="radio" aria-pressed="false">I am a vendor</button></div>
  <form id="signup" novalidate class="mt3">
   ${fieldHtml('su-name', 'Full name', 'e.g. Mahnoor Khan', 'autocomplete="name" maxlength="40"')}
   ${fieldHtml('su-phone', 'Mobile number', 'e.g. 03001234567', 'inputmode="numeric" maxlength="11" autocomplete="tel"')}
   <div id="cust-fields">${fieldHtml('su-city', 'City', 'e.g. Lahore', 'maxlength="30"')}${fieldHtml('su-addr', 'Delivery address', 'House, street, area', 'maxlength="90"')}</div>
   <div id="vend-fields" hidden>${fieldHtml('su-shop', 'Shop name', 'e.g. Print House Lahore', 'maxlength="40"')}</div>
   ${fieldHtml('su-pw', 'Password', 'At least 8 characters', 'autocomplete="new-password"', 'password')}
   ${fieldHtml('su-pw2', 'Confirm password', 'Type the password again', 'autocomplete="new-password"', 'password')}
   <div class="err" id="su-form-e" role="alert"></div>
   <button class="btn full" type="submit" id="su-btn">Create account</button></form>
  <p class="muted cap" style="text-align:center;margin-top:16px">Already have an account? <button class="link" data-go="#/s01">Log in</button></p>`);
function bindSignup() {
  const f = $('#signup'); if (!f) return; let role = 'customer';
  const pick = r => { role = r; $('#r-customer').setAttribute('aria-pressed', r === 'customer'); $('#r-vendor').setAttribute('aria-pressed', r === 'vendor'); $('#cust-fields').hidden = r !== 'customer'; $('#vend-fields').hidden = r !== 'vendor'; };
  $('#r-customer').onclick = () => pick('customer'); $('#r-vendor').onclick = () => pick('vendor');
  $('#su-phone').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); });
  const checks = () => {
    const n = $('#su-name').value.trim(), ph = $('#su-phone').value, pw = $('#su-pw').value, pw2 = $('#su-pw2').value;
    let ok = true;
    ok = setErr('su-name', n.length >= 2, 'Enter your full name.') && ok;
    ok = setErr('su-phone', /^03\d{9}$/.test(ph), 'Enter an 11-digit mobile number, e.g. 03001234567.') && ok;
    if (role === 'customer') { ok = setErr('su-city', $('#su-city').value.trim().length >= 2, 'Enter your city.') && ok; ok = setErr('su-addr', $('#su-addr').value.trim().length >= 6, 'Enter the address where we should deliver.') && ok; }
    else ok = setErr('su-shop', $('#su-shop').value.trim().length >= 2, 'Enter your shop name.') && ok;
    ok = setErr('su-pw', pwGood(pw), PW_RULE) && ok;
    ok = setErr('su-pw2', pw2 === pw && pw2.length > 0, 'The two passwords do not match.') && ok;
    return ok;
  };
  f.addEventListener('submit', e => {
    e.preventDefault(); const fe = $('#su-form-e'); fe.classList.remove('on');
    if (!checks()) return;
    if (!online()) { fe.textContent = 'No internet connection. Check your connection and try again.'; fe.classList.add('on'); return; }
    const ph = $('#su-phone').value;
    if (findAcc(ph, role)) { setErr('su-phone', false, 'This number already has an account. Log in or reset your password.'); return; }
    const acc = { role, name: $('#su-name').value.trim(), phone: ph, password: $('#su-pw').value };
    if (role === 'customer') { acc.city = $('#su-city').value.trim(); acc.address = $('#su-addr').value.trim(); }
    else { acc.shop = $('#su-shop').value.trim(); acc.vendorId = 'new_' + ph; }
    S.accounts.push(acc); S.me = Object.assign({}, acc); delete S.me.password; S.role = role; S.loginRole = role; S.attempts = 3; S.loaded = {}; S.lastActive = Date.now(); save();
    toast('Account created. Welcome, ' + acc.name.split(' ')[0] + '!'); go(role === 'vendor' ? '#/s15' : '#/welcome');
  });
}
const DEMO_CODE = '482913';
R.forgot = () => {
  const fp = S.fp || { step: 1 }; let inner;
  if (fp.step === 1) inner = `<h2>Forgot your password?</h2><p class="muted">Enter the mobile number you signed up with. We will send a 6-digit code.</p><form id="fp1" novalidate class="mt3">${fieldHtml('fp-phone', 'Mobile number', 'e.g. 03001234567', 'inputmode="numeric" maxlength="11"')}<div class="err" id="fp-form-e" role="alert"></div><button class="btn full" type="submit">Send code</button></form>`;
  else if (fp.step === 2) inner = `<h2>Enter the code</h2><p class="muted">We sent a 6-digit code to ${esc(fp.phone)}.</p><div class="note">Demo app: no SMS is sent. Your code is <b>${DEMO_CODE}</b>.</div><form id="fp2" novalidate class="mt3">${fieldHtml('fp-code', '6-digit code', 'e.g. 482913', 'inputmode="numeric" maxlength="6"')}<div class="err" id="fp-form-e" role="alert"></div><button class="btn full" type="submit">Verify code</button></form><button class="link mt" data-act="fp-back">Use a different number</button>`;
  else if (fp.step === 3) inner = `<h2>Choose a new password</h2><p class="muted">${PW_RULE}</p><form id="fp3" novalidate class="mt3">${fieldHtml('fp-pw', 'New password', 'At least 8 characters', 'autocomplete="new-password"', 'password')}${fieldHtml('fp-pw2', 'Confirm new password', 'Type it again', 'autocomplete="new-password"', 'password')}<button class="btn full" type="submit">Save new password</button></form>`;
  else inner = stateBlock('✓', 'Password changed', 'You can now log in with your new password.', `<button class="btn" data-act="fp-done">Go to log in</button>`);
  return authFrame((fp.step < 4 ? '<button class="back" data-go="#/s01">‹ Back to log in</button>' : '') + inner);
};
function bindForgot() {
  const fp = S.fp || (S.fp = { step: 1 });
  const f1 = $('#fp1'), f2 = $('#fp2'), f3 = $('#fp3');
  if (f1) { $('#fp-phone').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); });
    f1.addEventListener('submit', e => { e.preventDefault(); const ph = $('#fp-phone').value;
      if (!setErr('fp-phone', /^03\d{9}$/.test(ph), 'Enter an 11-digit mobile number, e.g. 03001234567.')) return;
      if (!online()) { const fe = $('#fp-form-e'); fe.textContent = 'No internet connection. Check your connection and try again.'; fe.classList.add('on'); return; }
      const u = findAcc(ph); if (!u) { setErr('fp-phone', false, 'No account with this number. Check the number or create an account.'); return; }
      S.fp = { step: 2, phone: ph, role: u.role, tries: 3 }; save(); render(); }); }
  if (f2) { $('#fp-code').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); });
    f2.addEventListener('submit', e => { e.preventDefault(); const c = $('#fp-code').value;
      if (c.length !== 6) { setErr('fp-code', false, 'Enter the 6-digit code.'); return; }
      if (c !== DEMO_CODE) { fp.tries--; save(); if (fp.tries <= 0) { S.fp = { step: 1 }; save(); toast('Too many wrong codes. Start again.', true); render(); return; } setErr('fp-code', false, `That code is not right. ${fp.tries} ${fp.tries === 1 ? 'try' : 'tries'} left.`); return; }
      S.fp = { step: 3, phone: fp.phone, role: fp.role }; save(); render(); }); }
  if (f3) f3.addEventListener('submit', e => { e.preventDefault(); const a = $('#fp-pw').value, b = $('#fp-pw2').value; let ok = setErr('fp-pw', pwGood(a), PW_RULE); ok = setErr('fp-pw2', b === a && b.length > 0, 'The two passwords do not match.') && ok; if (!ok) return;
    S.pwOver[fp.phone + fp.role] = a; const acc = S.accounts.find(x => x.phone === fp.phone && x.role === fp.role); if (acc) acc.password = a; S.attempts = 3; S.fp = { step: 4 }; save(); render(); });
}

// ---------- global actions ----------
const snap = () => { const d = S.design; d.hist.push({ colour: d.colour, size: d.size }); if (d.hist.length > 10) d.hist.shift(); d.redo = []; };
const A = {
  lang: () => { S.lang = S.lang === 'ur' ? 'en' : 'ur'; render(); },
  help: () => modal('<h2>Help</h2><p class="muted">Need help? Message support on WhatsApp at 0300 0000000 (demo number) or open your order and tap “Chat with vendor”.</p><button class="btn" data-act="closem">Close</button>'),
  closem: closeModal,
  'open-forgot': () => { S.fp = { step: 1 }; go('#/forgot'); },
  'fp-back': () => { S.fp = { step: 1 }; render(); },
  'fp-done': () => { S.fp = { step: 1 }; go('#/s01'); },
  back: () => { NAV.pop(); let prev = NAV.pop(); while (prev && ['#/s01', '#/session', '#/welcome', '#/s11', '#/signup', '#/forgot'].includes(prev)) prev = NAV.pop(); go(prev || homeHash()); },
  logout: () => { closeModal(); S.role = null; S.me = null; S.loaded = {}; S.vendor = null; S.quote = null; S.quoteAccepted = false; S.chat = []; NAV.length = 0; save(); toast('You are logged out.'); go('#/s01'); },
  start: () => { S.onboarded = true; go('#/s03'); }, skip: () => { S.onboarded = true; go('#/s02'); },
  retry: el => { delete S.loaded[el.dataset.k]; render(); },
  'chat-vendor': el => { S.vendor = el.dataset.v; go('#/s08'); },
  'chat-cust': () => toast('Customer chat opens here. Chat is available on the customer side in this version.'),
  'open-saved': () => toast('Saved designs open in the studio in a later version.'),
  choose: () => $('#file').click(),
  blank: () => { S.design.template = null; S.design.file = null; S.design.blank = true; S.loaded.preview = undefined; save(); go('#/s05'); },
  undo: () => { const d = S.design, h = d.hist.pop(); if (!h) return; d.redo.push({ colour: d.colour, size: d.size }); Object.assign(d, h); render(); },
  redo: () => { const d = S.design, h = d.redo.pop(); if (!h) return; d.hist.push({ colour: d.colour, size: d.size }); Object.assign(d, h); render(); },
  approve: () => { S.vendor = null; S.quote = null; S.quoteAccepted = false; S.chat = []; delete S.loaded.vendors; toast('Design approved. Now choose a vendor.'); go('#/s06'); },
  clear: () => { S.q = ''; S.fPrice = 1500; S.fRating = 4; S.fDist = 2000; S.fDays = 5; render(); },
  'ask-quote': el => { S.vendor = el.dataset.v; S.chat = S.chat.length ? S.chat : [{ me: true, t: `Hi, I need ${S.qty} ${prod(S.design.product).name}s printed with this design, size ${S.design.size}, and I need them by Saturday. Is that possible?` }]; if (!S.quote) setTimeout(() => { if (location.hash.startsWith('#/s08') && !S.quote) { S.chat.push({ me: false, t: `Yes, we can. Your design prints cleanly on this fabric. Here is our quote for ${S.qty} pieces, ready by Saturday, 12 December.` }); S.quote = true; save(); render(); } }, 1000); go('#/s08'); },
  'accept-quote': () => { S.quoteAccepted = true; toast('Quote accepted.'); go('#/s09'); },
  'ask-changes': () => { S.chat.push({ me: true, t: 'Could you do it for a little less if I order more pieces?' }); render(); },
  qty: el => { S.qty = Math.max(1, Math.min(100, S.qty + +el.dataset.d)); render(); },
  'edit-addr': () => toast('Address editing is not built in this version.'),
  place: placeOrder,
  'pay-retry': () => { S.payErr = false; render(); },
  'pay-cod': () => { S.pay = 'cod'; S.payErr = false; placeOrder(); },
  reorder: el => { const o = S.orders.find(x => x.id === el.dataset.id); const p = DB.products.find(x => x.name === o.product); S.design = Object.assign(fresh().design, { product: p ? p.id : 'tshirt', colour: o.colour === 'White' ? 'White' : 'Midnight' }); S.loaded = {}; go('#/s04'); },
  alerts: () => { S.alerts = S.alerts === false; render(); },
  'edit-profile': () => modal('<h2>Edit profile</h2><div class="field"><label for="pn">Name</label><input id="pn" class="inp" value="${esc(myName())}"></div><div class="row gap2"><button class="btn" data-act="saveprof">Save</button><button class="btn sec" data-act="closem">Cancel</button></div>'),
  saveprof: () => { const nv = ($('#pn') || {}).value; closeModal(); if (!online() || FAIL === 'save') { S.saveErr = true; save(); render(); return; } if (nv && nv.trim() && S.me) { S.me.name = nv.trim(); const a = S.accounts.find(x => x.phone === S.me.phone && x.role === S.me.role); if (a) a.name = S.me.name; save(); } toast('Profile saved.'); render(); },
  'retry-save': () => { S.saveErr = false; if (FAIL === 'save') { toast('Still could not save. Check your connection.', true); S.saveErr = true; } render(); },
  report: () => toast('Returns form is not built in this version.'),
  dl: () => toast('Design file download is simulated in this version.'),
  accept: el => { const d = $('#cdate'); if (!d.value.trim()) { d.classList.add('bad'); $('#cdate-e').classList.add('on'); return; }
    const o = S.orders.find(x => x.id === el.dataset.id); o.status = 2; o.due = d.value.trim(); save(); toast('Order accepted. Design is locked.'); go('#/s17'); },
  reject: el => modal(`<h2>Reject this order?</h2><p class="muted" style="margin:0">Tell the customer why. The customer will be notified and this cannot be undone.</p><div class="field"><label for="why">Reason for rejecting</label><textarea id="why" class="inp" placeholder="We cannot print this design size before the deadline."></textarea><div class="err" id="why-e" role="alert">Write a short reason for the customer.</div></div><div class="row gap2"><button class="btn danger" data-act="doreject" data-id="${el.dataset.id}">Reject order</button><button class="btn sec" data-act="closem">Cancel</button></div>`),
  doreject: el => { const w = $('#why'); if (!w.value.trim()) { w.classList.add('bad'); $('#why-e').classList.add('on'); w.focus(); return; } const o = S.orders.find(x => x.id === el.dataset.id); o.rejected = true; closeModal(); save(); toast('Order rejected. The customer has been notified.'); go('#/s15'); },
  status: el => { const o = S.orders.find(x => x.id === el.dataset.id); const opts = [2, 3, 4, 5], names = ['You are printing the order now.', 'Printed and packed, waiting for pickup.', 'Handed to the rider.', 'The customer has received it.'];
    modal(`<h2>${o.id} · ${o.qty} × ${o.product} for ${esc(o.customer)}</h2><div role="radiogroup" aria-label="Status">${opts.map((s, i) => `<label class="card" style="display:block;font-weight:400;margin-bottom:8px"><input type="radio" name="st" value="${s}" ${s === o.status ? 'checked' : ''}> <b>${DB.statusSteps[s]}</b>${s === o.status ? ' <span class="badge">Current</span>' : ''}<div class="cap muted">${names[i]}</div></label>`).join('')}</div><p class="cap muted">The customer sees the new status on Order Tracking within seconds.</p><div class="row gap2"><button class="btn sec" data-act="closem">Cancel</button><button class="btn" data-act="savestatus" data-id="${o.id}">Save status</button></div>`); },
  savestatus: el => { const r = document.querySelector('input[name=st]:checked'); const o = S.orders.find(x => x.id === el.dataset.id); if (r) o.status = +r.value; closeModal(); save(); toast('Status updated.'); render(); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act],[data-go],[data-pick],[data-tpl],[data-occ],[data-col],[data-size],[data-role],[data-ofilter]'); if (!el) return;
  const d = el.dataset;
  if (d.go) return go(d.go);
  if (d.act) return A[d.act] && A[d.act](el);
  if (d.pick) { S.design = Object.assign(fresh().design, { product: d.pick, colour: d.pick === 'mug' ? 'White' : 'Midnight' }); S.loaded.preview = undefined; return go('#/s04'); }
  if (d.tpl) { Object.assign(S.design, { template: d.tpl, file: null, blank: false, hist: [], redo: [] }); S.loaded.preview = undefined; return go('#/s05'); }
  if (d.occ) { S.occ = d.occ; return render(); }
  if (d.col) { snap(); S.design.colour = d.col; return render(); }
  if (d.size) { snap(); S.design.size = d.size; return render(); }
  if (d.role) { S.loginRole = d.role; return render(); }
  if (d.ofilter) { S.ofilter = d.ofilter; return render(); }
});
document.addEventListener('change', e => { const f = e.target.dataset && e.target.dataset.f; if (f) { S[f] = isNaN(e.target.value) ? e.target.value : +e.target.value; render(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
const _r = render; render = function () { _r(); bindFile(); };
if (!online()) $('#offline').hidden = false;
render();
