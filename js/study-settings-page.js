/**
 * js/study-settings-page.js — หน้าตั้งค่าของ Study (settings.html) แทนหน้าต่างตั้งค่าเดิม
 * โครงเดียวกับ js/settings-page.js ของเว็บหลัก: มือถือ = รายการหมวด แตะเข้าไปทีละหมวด · คอมพิวเตอร์ (1024px ขึ้นไป) = รายการซ้าย เนื้อหาขวา
 *   โหมดสว่าง/มืด ........ js/theme.js (ปุ่ม [data-hf-theme-choice])
 *   ธีม กรอบรูป Badge .... js/study-cosmetics.js
 *   แพลน ................. js/study-identity.js
 *   ติดตั้งแอป ............ js/pwa.js ([data-hf-install])
 *   การแจ้งเตือน LINE การชำระเงิน โควตา LYNX: อยู่ที่เว็บหลักที่เดียว หน้านี้เป็นลิงก์ (js/env.js)
 * ระหว่างรอเซิร์ฟเวอร์เป็นโครงเปล่าเท่านั้น
 */
import { getAppBaseUrl } from './env.js';
import { createCosmetics, tileNote, wornOf } from './study-cosmetics.js';
import { applyIdentity, avatarSrcOf, currentIdentity, identityOnce, normalizeArt, paintRing, planTierOf, refreshIdentity, ringTierOf, showLook, SKIN_KEYS } from './study-identity.js';

export const SECTIONS = ['appearance', 'look', 'plan', 'install', 'account'];
export const DESKTOP = '(min-width: 1024px)';
const PLAN_CHIP = { plus: 'PLUS', max: 'MAX' };
const PLAN_NAME = { free: 'FREE', plus: 'HEADFACE+', max: 'HEADFACE MAX' };
const TABS = {
    frame: { list: 'frames', none: 'ไม่ใช้กรอบ', empty: '' },
    badge: { list: 'badges', none: 'ไม่ใช้ Badge', empty: 'ยังไม่มี Badge ได้จากร้านค้าด้วยแต้ม หรือเป็นรางวัลจากกิจกรรม' }
};
const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const LOCK = '<path d="M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2z"/><path d="M8 11v-4a4 4 0 1 1 8 0v4"/>';
const BAN = '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M5.7 5.7l12.6 12.6"/>';

function el(tag, className = '', ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
    return node;
}

function icon(paths, size) {
    const box = el('span', 'lk-ic');
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`; // ค่าคงที่ในไฟล์นี้เท่านั้น
    return box;
}

/** หมวดที่ต้องเปิดจากที่อยู่ของหน้า (settings.html#look) — '' = รายการ */
export function sectionFromUrl(url) {
    const name = String(url || '').split('#')[1] || '';
    return SECTIONS.includes(name) ? name : '';
}

/** ที่อยู่ของหน้าในเว็บหลัก (data-st-app="payments.html") */
export function appUrl(path, base = getAppBaseUrl()) {
    return `${base}/${String(path || '').replace(/^\/+/, '')}`;
}

/** ข้อความของแพลนที่ใช้อยู่ { name, until } */
export function planText(identity) {
    const tier = planTierOf(identity);
    if (tier === 'free') return { name: PLAN_NAME.free, until: 'ใช้งานได้ฟรี ไม่มีวันหมดอายุ' };
    const ends = Number(identity?.plan?.expires_at);
    const d = ends > 0 ? new Date(ends) : null;
    return { name: PLAN_NAME[tier], until: d ? `ใช้ได้ถึง ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear() + 543}` : '' };
}

/** บรรทัดใต้ "ตัวอย่างของคุณ" */
export function wornText(data) {
    return `กรอบ: ${wornOf(data, 'frame')?.name || 'ไม่ใช้'} · Badge: ${wornOf(data, 'badge')?.name || 'ไม่ใช้'}`;
}

/** แอปจำลองเล็ก ๆ ในสีของธีม (วาดโดย css/skins.css จาก [data-hf-skin-preview]) */
export function themePreview(theme) {
    const box = el('span', 'sk-preview', el('span', 'sk-band'), el('span', 'sk-card', el('span', 'sk-line a'), el('span', 'sk-line b'), el('span', 'sk-line c'), el('span', 'sk-btn')));
    box.setAttribute('data-hf-skin-preview', theme && SKIN_KEYS.includes(theme.key) ? theme.key : 'none');
    box.setAttribute('aria-hidden', 'true');
    return box;
}

/** รูปของนักเรียนพร้อมกรอบ/Badge ที่ให้ดู วาดด้วยโค้ดเดียวกับรูปจริงบนแถบหัว */
export function avatarPreview({ frame = null, badge = null, size = 52 } = {}) {
    const img = el('img', 'lk-photo');
    img.src = avatarSrcOf(currentIdentity());
    img.alt = '';
    const host = el('span', 'hf-ring-host', img);
    host.style.width = host.style.height = `${size}px`;
    host.style.setProperty('--hf-ring-offset', `${Math.max(2, Math.round(size / 18))}px`);
    const f = normalizeArt(frame, 'frame');
    paintRing(host, { tier: ringTierOf({ frame: f }), frame: f, badge: normalizeArt(badge, 'badge') });
    return host;
}

/**
 * เริ่มหน้า (js/main.js เรียกทั้งตอนเปิดตรงและตอน Barba สลับเข้ามา) — คืน { dispose, open }
 * @param {Element} root   <main data-barba-namespace="settings">
 * @param {object}  options url ของหน้า · fetcher (เทสต์ส่งตัวจำลองมาได้)
 */
export async function initSettingsPage(root, { url = window.location.href, fetcher } = {}) {
    const box = root.querySelector('#settingsRoot');
    if (!box) return { dispose() {}, open() {} };
    const api = fetcher || (await import('./api-client.js')).apiFetch;
    const q = (sel) => box.querySelector(sel);
    const all = (sel) => [...box.querySelectorAll(sel)];
    const quit = new AbortController(); // ออกจากหน้า = ถอดทุกตัวฟัง
    const on = (target, type, fn) => target.addEventListener(type, fn, { signal: quit.signal });
    const mq = window.matchMedia(DESKTOP);

    // ---- รายการ / หมวดที่เปิด ----
    const usable = (name) => SECTIONS.includes(name) && Boolean(q(`.st-nav .st-item[data-st-link="${name}"]:not([hidden])`));
    /** แถวธีมเลื่อนข้างบนมือถือ: เริ่มที่ธีมที่ใส่อยู่ ไม่ใช่แผ่นแรกเสมอ */
    function showWornTheme() {
        const strip = q('[data-st-tiles="theme"]');
        const worn = strip.querySelector('.is-selected');
        if (worn) strip.scrollLeft = worn.offsetLeft - strip.offsetLeft - (strip.clientWidth - worn.offsetWidth) / 2;
    }
    function open(name, { focus = false } = {}) {
        const next = usable(name) ? name : mq.matches ? 'appearance' : '';
        const before = box.dataset.stOpen;
        box.dataset.stOpen = next;
        all('.st-nav [data-st-link]').forEach((link) => {
            if (link.dataset.stLink === next) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
        });
        if (!mq.matches && before !== next) window.scrollTo(0, 0);
        showWornTheme();
        if (!focus) return;
        const target = next ? q(`[data-st-pane="${next}"] .st-title`) : q(`.st-nav .st-item[data-st-link="${before}"]`);
        if (next && target) target.setAttribute('tabindex', '-1');
        target?.focus({ preventScroll: true });
    }
    all('[data-st-link]').forEach((link) => on(link, 'click', () => open(link.dataset.stLink, { focus: true })));
    on(q('[data-st-up]'), 'click', () => open('', { focus: true }));
    on(mq, 'change', () => open(box.dataset.stOpen));
    on(window, 'hashchange', () => { const name = sectionFromUrl(window.location.href); if (name) open(name); });

    // ---- ลิงก์ไปเว็บหลัก โหมดสี ติดตั้งแอป ออกจากระบบ ----
    all('[data-st-app]').forEach((link) => { link.href = appUrl(link.dataset.stApp); });
    window.HFTheme?.refreshControls(box);
    window.HFInstall?.refresh(); // ซ่อนหมวดนี้เมื่อเปิดจากแอปที่ติดตั้งแล้ว
    if (!window.HFInstall || window.HFInstall.mode() !== 'installed') all('[data-hf-install-section]').forEach((node) => { node.hidden = false; });
    all('[data-st-logout]').forEach((button) => on(button, 'click', () => {
        all('[data-st-logout]').forEach((b) => { b.disabled = true; });
        (button.querySelector('span') || button).textContent = 'กำลังออกจากระบบ…';
        window.StudyAuth?.logout();
    }));
    open(sectionFromUrl(url));

    // ---- บัญชีและแพลน ----
    const fill = (sel, text) => all(sel).forEach((node) => { node.textContent = text; });
    function fillUser(user) {
        const id = user?.student_id ? String(user.student_id) : '-';
        fill('[data-st-user="name"]', `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'นักเรียน');
        fill('[data-st-user="id-line"]', `เลขประจำตัว ${id}`);
        fill('[data-st-user="id"]', id);
        fill('[data-st-user="number"]', user?.number != null && user.number !== '' ? String(user.number) : '-');
    }
    function fillIdentity(identity) {
        const plan = planText(identity);
        fill('[data-st-plan="name"]', plan.name);
        fill('[data-st-plan="until"]', plan.until || ' ');
    }
    on(document, 'study:identity', (event) => fillIdentity(event.detail));
    window.StudyAuth?.requireAuth(false).then((user) => { if (user && !quit.signal.aborted) fillUser(user); }).catch(() => {});
    const identity = identityOnce(api).then((known) => {
        if (quit.signal.aborted) return;
        applyIdentity(known || { plan: { id: 'free' } }, root); // ไม่ได้คำตอบ: รูปเงากลาง ๆ ไม่ค้างเป็นโครงเปล่า
        if (known) { fillIdentity(known); return; }
        fill('[data-st-plan="name"]', '-');
        fill('[data-st-plan="until"]', 'โหลดข้อมูลแพลนไม่สำเร็จ ลองเปิดหน้านี้ใหม่');
    });

    // ---- ธีม กรอบรูป Badge ----
    const themeList = q('[data-st-tiles="theme"]');
    const lookList = q('[data-st-tiles="look"]');
    const hero = q('[data-st-hero]');
    const says = (kind, text) => { q(`[data-st-says="${kind === 'theme' ? 'theme' : 'look'}"]`).textContent = text; };
    let tab = 'frame';
    let lastKind = 'theme';
    let tiles = { theme: new Map(), look: new Map() }; // id ('' = ไม่ใส่) → { button, note, item }

    const store = createCosmetics({
        fetcher: api,
        show: showLook,
        saved: ({ failed }) => {
            if (!failed) window.HFTheme?.markLook?.(); // เว็บหลักรู้ว่าของที่จำไว้เก่าแล้ว
            refreshIdentity(api);
        }
    });

    const waiting = (count, theme) => Array.from({ length: count }, () => el('span', `lk-tile is-wait${theme ? ' sk-tile' : ''}`, el('span', `lk-preview skl${theme ? ' is-theme' : ''}`), el('span', 'lk-name skl', ' '), el('span', 'lk-note', ' ')));

    function tile(kind, item, noneName, map) {
        const locked = Boolean(item && !item.how);
        const preview = kind === 'theme' ? themePreview(item) : item ? avatarPreview({ [kind]: item }) : el('span', 'lk-none', icon(BAN, 22));
        const wrap = el('span', `lk-preview${kind === 'theme' ? ' is-theme' : ''}`, preview);
        if (locked) wrap.append(el('span', 'lk-lock', icon(LOCK, 13)));
        if (kind === 'theme' && item && PLAN_CHIP[item.plan_id]) wrap.append(el('span', `lk-plan is-${item.plan_id}`, PLAN_CHIP[item.plan_id]));
        const note = el('span', 'lk-note');
        const button = el('button', `lk-tile${kind === 'theme' ? ' sk-tile' : ''}${locked ? ' is-locked' : ''}`, wrap, el('span', 'lk-name', item ? item.name : noneName), note);
        button.type = 'button';
        if (kind === 'theme') button.setAttribute('role', 'radio');
        button.addEventListener('click', () => { lastKind = kind; says(kind, store.wear(kind, item)); }); // '' = กำลังบันทึก
        map.set(item ? item.id : '', { button, note, item });
        return button;
    }

    function mark(map, wornId, attribute, defaultId, noneNote) {
        for (const [id, t] of map) {
            const selected = id === (wornId || '');
            t.button.classList.toggle('is-selected', selected);
            t.button.setAttribute(attribute, String(selected));
            const text = t.item ? tileNote(t.item, { selected, defaultId }) : selected ? 'ใช้อยู่' : noneNote;
            if (t.note.textContent !== text) t.note.textContent = text;
        }
    }

    /** ตัวที่เลือกอยู่ โดยไม่สร้างแผ่นใหม่ */
    function sync(data) {
        mark(tiles.theme, data.equipped.theme_id, 'aria-checked', null, 'สีเขียวของ Study');
        mark(tiles.look, data.equipped[`${tab}_id`], 'aria-pressed', data.default_frame_id, '');
        const frame = wornOf(data, 'frame');
        const badge = wornOf(data, 'badge');
        const sign = `${frame?.id || ''}|${badge?.id || ''}|${avatarSrcOf(currentIdentity())}`;
        if (hero.dataset.sign !== sign) { hero.dataset.sign = sign; hero.replaceChildren(avatarPreview({ frame, badge, size: 84 })); }
        fill('[data-st-worn]', wornText(data));
    }

    function drawThemes(data) {
        q('[data-st-themes]').hidden = !data.themes_ready;
        tiles.theme = new Map();
        themeList.replaceChildren(tile('theme', null, 'ธีมปกติ', tiles.theme), ...data.themes.map((t) => tile('theme', t, '', tiles.theme)));
        themeList.removeAttribute('aria-busy');
    }

    function drawLook(data) {
        const { list, none, empty } = TABS[tab];
        tiles.look = new Map();
        lookList.replaceChildren(tile(tab, null, none, tiles.look), ...data[list].map((item) => tile(tab, item, '', tiles.look)));
        if (!data[list].length && empty) lookList.append(el('p', 'lk-empty', empty));
        lookList.removeAttribute('aria-busy');
    }

    function draw(data) { drawThemes(data); drawLook(data); sync(data); showWornTheme(); }

    all('[data-st-tab]').forEach((button) => on(button, 'click', () => {
        if (button.dataset.stTab === tab) return;
        tab = button.dataset.stTab;
        all('[data-st-tab]').forEach((b) => { b.classList.toggle('is-on', b === button); b.setAttribute('aria-selected', String(b === button)); });
        lookList.setAttribute('aria-labelledby', button.id);
        says('look', '');
        const data = store.now();
        if (data) { drawLook(data); sync(data); }
    }));

    store.onChange((data, event) => {
        if (quit.signal.aborted) return;
        if (event.reason === 'worn') { sync(data); return; }
        if (event.reason === 'saved') { sync(data); if (event.message) says(lastKind, event.message); return; }
        draw(data);
    });

    async function loadLook() {
        themeList.replaceChildren(...waiting(4, true));
        lookList.replaceChildren(...waiting(6, false));
        for (const list of [themeList, lookList]) list.setAttribute('aria-busy', 'true');
        await identity; // รูปในตัวอย่างคือรูปจริงของนักเรียน
        const data = await store.load();
        if (data || quit.signal.aborted) return;
        for (const list of [themeList, lookList]) { // ไม่ได้คำตอบ: บอกและให้ลองใหม่
            const again = el('button', 'st-again', 'ลองใหม่');
            again.type = 'button';
            again.addEventListener('click', () => { loadLook(); });
            list.replaceChildren(el('p', 'lk-empty', 'โหลดรายการไม่สำเร็จ ', again));
            list.removeAttribute('aria-busy');
        }
        hero.replaceChildren(avatarPreview({ size: 84 }));
        fill('[data-st-worn]', '-');
    }
    const loading = loadLook();

    return { open, store, loading, dispose() { quit.abort(); } };
}
