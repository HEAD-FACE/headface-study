// หน้าตั้งค่า (settings.html, js/study-settings-page.js) และการเลือกธีม/กรอบ/Badge (js/study-cosmetics.js)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createCosmetics, lockedText, normalizeCosmetics, sameLists, tileNote, wornOf } from '../js/study-cosmetics.js';
import { appUrl, planText, SECTIONS, sectionFromUrl, wornText } from '../js/study-settings-page.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const page = read('settings.html');
const HEADER_PAGES = ['index.html', 'subject.html', 'progress.html', 'course.html', 'videos.html', 'settings.html'];

const item = (kind, key, how, more = {}) => ({ id: `${kind}_${key}`, kind, type: 'css', key, name: key, how, locked: how ? null : more.plan_id ? 'PLAN' : 'NOT_OWNED', ...more });
const LISTS = {
    themes: [item('theme', 'ocean', 'free'), item('theme', 'gold', null, { plan_id: 'max' }), item('theme', 'xmas', 'owned')],
    frames: [item('frame', 'line', 'free'), item('frame', 'plan_plus', null, { plan_id: 'plus' }), item('frame', 'wreath', 'owned')],
    badges: [item('badge', 'bell', 'owned'), item('badge', 'star', null)]
};
const answer = (equipped = {}) => ({ success: true, ready: true, themes_ready: true, ...LISTS, equipped: { theme_id: null, frame_id: null, badge_id: null, ...equipped }, default_frame_id: 'frame_line' });

/** เซิร์ฟเวอร์จำลอง: จำสิ่งที่ใส่ และปฏิเสธคำขอที่ `refuse(body)` บอก */
function fakeServer({ refuse = () => '' } = {}) {
    const worn = {}; const puts = [];
    const fetcher = async (endpoint, options) => {
        await new Promise((r) => setTimeout(r, 1));
        const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
        if (options.method === 'GET') { assert.equal(endpoint, '/api/cosmetics'); return reply(answer(worn)); }
        assert.equal(endpoint, '/api/cosmetics/equip'); assert.equal(options.method, 'PUT');
        const body = JSON.parse(options.body); puts.push(body);
        const no = refuse(body);
        if (no) return reply({ success: false, message: no }, 409);
        Object.assign(worn, body);
        return reply(answer(worn));
    };
    return { fetcher, puts, worn };
}

describe('หน้า settings.html', () => {
    test('เป็นหน้า Barba (namespace settings) ไม่มีแท็บล่างที่ถูกเลือก และมีหมวดครบทั้งรายการและเนื้อหา', () => {
        assert.match(page, /data-barba="container" data-barba-namespace="settings"/);
        assert.doesNotMatch(page.match(/<nav id="bottom-navbar"[\s\S]*?<\/nav>/)[0], /aria-current/);
        for (const name of SECTIONS) {
            assert.match(page, new RegExp(`class="st-item" data-st-link="${name}"`), name);
            assert.match(page, new RegExp(`data-st-pane="${name}"`), name);
            assert.ok(read('css/settings.css').includes(`.st-wrap[data-st-open="${name}"] [data-st-pane="${name}"]`), `css ต้องเปิดหมวด ${name}`);
        }
        for (const c of ['system', 'light', 'dark']) assert.match(page, new RegExp(`role="radio" aria-checked="false" data-hf-theme-choice="${c}"`));
    });

    test('ข้อมูลผู้ใช้ แพลน และรายการของ ว่างไว้เป็นโครงเปล่าระหว่างโหลด (ไม่มีข้อมูลตัวอย่าง)', () => {
        const main = page.slice(page.indexOf('id="settingsRoot"'), page.indexOf('</main>'));
        for (const m of main.matchAll(/<(\w+)[^>]*data-st-(?:user|plan|worn)[^>]*>([^<]*)</g)) { assert.equal(m[2], '', m[0]); assert.match(m[0], /ld-e|st-me-name/); }
        assert.match(main, /data-st-tiles="theme"[^>]*aria-busy="true"><\/div>/);
        assert.match(main, /data-st-tiles="look"[^>]*aria-busy="true"><\/div>/);
    });

    test('ลิงก์ไปเว็บหลักไม่ hard-code โดเมน: ปลายทางมาจาก js/env.js', () => {
        const main = page.slice(page.indexOf('id="settingsRoot"'), page.indexOf('</main>'));
        assert.doesNotMatch(main, /https?:\/\/[a-z0-9.-]*headface\.app/i);
        for (const f of ['js/study-settings-page.js', 'js/study-cosmetics.js']) assert.doesNotMatch(read(f), /https?:\/\/[a-z0-9.-]*headface\.app/i, f);
        assert.deepEqual([...main.matchAll(/data-st-app="([^"]+)"/g)].map((m) => m[1]), ['notifications.html', 'settings.html', 'plans', 'settings.html#plan', 'payments.html', 'profile.html']);
        assert.equal(appUrl('plans', 'https://x.test'), 'https://x.test/plans');
        assert.equal(appUrl('/settings.html#plan', 'https://x.test'), 'https://x.test/settings.html#plan');
    });

    test('ปุ่มฟันเฟืองทุกหน้าเป็นลิงก์มาหน้านี้ โหลด settings.css ไว้แล้ว (Barba ไม่สลับ <head>) และหน้าต่างเดิมถูกถอด', () => {
        for (const f of HEADER_PAGES) {
            const html = read(f);
            assert.match(html, /<a href="settings\.html" class="icon-btn"[^>]*aria-label="การตั้งค่า"[^>]*data-settings-link/, f);
            assert.match(html, /href="css\/settings\.css"/, f);
            assert.doesNotMatch(html, /study-settings\.js|data-settings-open/, f);
        }
        assert.equal(fs.existsSync(path.join(root, 'js/study-settings.js')), false);
        const main = read('js/main.js');
        assert.match(main, /'settings': 96/);
        assert.match(main, /href\.includes\('settings\.html'\)\) return 'settings'/);
        assert.match(main, /'settings': \{ title: 'การตั้งค่า', badge: '' \}/);
        assert.match(main, /__settingsCtl\.dispose\(\)/);
    });

    test('ชื่อคลาสของหน้านี้ไม่ชนกับ CSS ของหน้าอื่น (ทุกไฟล์ถูกโหลดพร้อมกันทุกหน้า)', () => {
        const names = new Set([...read('css/settings.css').matchAll(/\.((?:st|lk|sk)-[a-z0-9-]+)/g)].map((m) => m[1]));
        for (const f of ['style', 'course', 'delight', 'flow', 'formats', 'fx', 'identity', 'loading', 'ranking', 'tutor', 'videos']) {
            const other = new Set([...read(`css/${f}.css`).matchAll(/\.([a-z][a-z0-9-]+)/g)].map((m) => m[1]));
            assert.deepEqual([...names].filter((n) => other.has(n)), [], f);
        }
    });

    test('ธีมมืด: สีเขียวที่ใส่เองใน dark-manual ต้องยอมให้ธีมสีเปลี่ยนได้ (:where = น้ำหนักเท่ากฎของ skins.css ซึ่งมาทีหลัง)', () => {
        const manual = read('scripts/dark-manual.css');
        for (const sel of ['.st-seg button[aria-checked="true"]', '.lk-tab.is-on', '.fbar-e', 'body.flow .btn.btn-line:not([disabled])']) {
            assert.ok(manual.includes(`:where(html[data-theme="dark"]) ${sel}`), sel);
            assert.ok(read('css/skins.css').includes(`:where(html[data-hf-skin][data-theme="dark"]) ${sel}`), sel);
        }
    });

    test('ติดตั้งแอป: ซ่อนไว้จนกว่ารู้ว่าไม่ได้เปิดจากแอป และ js/pwa.js มีขั้นตอนของ iOS', () => {
        assert.equal([...page.matchAll(/data-hf-install-section hidden/g)].length, 2);
        assert.match(page, /data-hf-install-steps hidden/);
        const pwa = read('js/pwa.js');
        for (const re of [/beforeinstallprompt/, /\[data-hf-install\]/, /display-mode: standalone/, /เพิ่มลงในหน้าจอโฮม/, /window\.HFInstall = \{ mode: mode, install: install, refresh: refresh \}/]) assert.match(pwa, re);
    });
});

describe('ข้อความของหน้า', () => {
    test('settings.html#ชื่อหมวด เปิดหมวดนั้น ชื่อที่ไม่รู้จัก = รายการ', () => {
        assert.equal(sectionFromUrl('https://x.test/settings.html#look'), 'look');
        assert.equal(sectionFromUrl('settings.html#constructor'), '');
        assert.equal(sectionFromUrl('settings.html'), '');
    });
    test('แพลน: ชื่อเต็มและวันหมดอายุแบบ พ.ศ.', () => {
        assert.deepEqual(planText({ plan: { id: 'free' } }), { name: 'FREE', until: 'ใช้งานได้ฟรี ไม่มีวันหมดอายุ' });
        assert.deepEqual(planText({ plan: { id: 'plus', expires_at: new Date(2027, 0, 15, 12).getTime() } }), { name: 'HEADFACE+', until: 'ใช้ได้ถึง 15 ม.ค. 2570' });
        assert.deepEqual(planText({ plan: { id: 'max', expires_at: null } }), { name: 'HEADFACE MAX', until: '' });
    });
    test('ใต้แต่ละแผ่นบอกว่าใช้ได้เพราะอะไร หรือทำไมยังใส่ไม่ได้ (ข้อความเดียวกับเว็บหลัก)', () => {
        const [ocean, gold, xmas] = LISTS.themes;
        assert.equal(tileNote(ocean, { selected: true }), 'ใช้อยู่');
        assert.equal(tileNote(ocean, { selected: false }), 'ทุกคนใช้ได้');
        assert.equal(tileNote(xmas, { selected: false }), 'ของคุณ');
        assert.equal(tileNote(gold, { selected: false }), 'เฉพาะสมาชิก MAX');
        assert.equal(tileNote(LISTS.frames[0], { selected: false, defaultId: 'frame_line' }), 'ค่าเริ่มต้น');
        assert.equal(lockedText(LISTS.frames[1]), 'ใช้ได้กับแพลน PLUS');
        assert.equal(lockedText(LISTS.badges[1]), 'ยังไม่มี · ได้จากร้านค้าหรือกิจกรรม');
        assert.equal(wornText(normalizeCosmetics(answer({ frame_id: 'frame_wreath' }))), 'กรอบ: wreath · Badge: ไม่ใช้');
    });
});

describe('createCosmetics', () => {
    const make = async (options) => {
        const server = fakeServer(options); const shows = []; const saves = []; const events = [];
        const store = createCosmetics({ fetcher: server.fetcher, show: (c) => shows.push(c), saved: (r) => saves.push(r) });
        store.onChange((data, e) => events.push([e.reason, data.equipped.theme_id, e.message || '']));
        await store.load();
        return { ...server, store, shows, saves, events };
    };

    test('คำตอบที่ระบบยังไม่พร้อมหรือผิดรูป = ไม่มีข้อมูล', () => {
        for (const bad of [null, {}, { ...answer(), ready: false }, { ...answer(), success: false }, { ...answer(), frames: 'x' }]) assert.equal(normalizeCosmetics(bad), null);
        assert.equal(normalizeCosmetics({ ...answer(), themes: undefined, themes_ready: false }).themes.length, 0);
        assert.ok(sameLists(normalizeCosmetics(answer()), normalizeCosmetics(answer({ theme_id: 'theme_xmas' }))));
    });

    test('แตะแล้วเห็นทันทีก่อนเซิร์ฟเวอร์ตอบ แล้วบันทึกตามหลัง', async () => {
        const t = await make();
        assert.equal(t.store.wear('theme', LISTS.themes[2]), '');
        assert.deepEqual(t.shows, [{ theme: LISTS.themes[2] }]);
        assert.equal(wornOf(t.store.now(), 'theme').key, 'xmas');
        assert.equal(t.puts.length, 0);
        await t.store.settled();
        assert.deepEqual(t.puts, [{ theme_id: 'theme_xmas' }]);
        assert.deepEqual(t.saves, [{ failed: false }]);
        assert.deepEqual(t.events.map((e) => e[0]), ['loaded', 'worn', 'saved']);
    });

    test('แตะรัว ๆ: บันทึกทีละอันตามลำดับ จบที่อันสุดท้าย และแจ้งครั้งเดียว', async () => {
        const t = await make();
        t.store.wear('theme', LISTS.themes[0]); t.store.wear('theme', LISTS.themes[2]); t.store.wear('badge', LISTS.badges[0]); t.store.wear('theme', null);
        await t.store.settled();
        assert.deepEqual(t.puts, [{ theme_id: 'theme_ocean' }, { theme_id: 'theme_xmas' }, { badge_id: 'badge_bell' }, { theme_id: null }]);
        assert.deepEqual(t.store.now().equipped, { theme_id: null, frame_id: null, badge_id: 'badge_bell' });
        assert.equal(t.saves.length, 1);
    });

    test('ของที่ล็อกอยู่และของที่ใส่อยู่แล้ว: ไม่ส่งอะไรไปเซิร์ฟเวอร์', async () => {
        const t = await make();
        assert.equal(t.store.wear('theme', LISTS.themes[1]), 'เฉพาะสมาชิก MAX');
        assert.equal(t.store.wear('theme', null), '');
        await t.store.settled();
        assert.deepEqual([t.puts, t.shows], [[], []]);
    });

    test('เซิร์ฟเวอร์ไม่ให้: กลับไปเป็นของที่ใส่จริงพร้อมเหตุผล', async () => {
        const t = await make({ refuse: (b) => (b.theme_id === 'theme_xmas' ? 'ของชิ้นนี้หมดอายุแล้ว' : '') });
        t.store.wear('theme', LISTS.themes[0]); await t.store.settled();
        t.store.wear('theme', LISTS.themes[2]); await t.store.settled();
        assert.equal(t.store.now().equipped.theme_id, 'theme_ocean');
        assert.equal(t.shows.at(-1).theme.key, 'ocean');
        assert.deepEqual(t.events.at(-1), ['saved', 'theme_ocean', 'ของชิ้นนี้หมดอายุแล้ว']);
        assert.deepEqual(t.saves.at(-1), { failed: true });
    });

    test('ต่อเซิร์ฟเวอร์ไม่ได้: load คืน null และ wear ไม่ทำอะไร', async () => {
        const store = createCosmetics({ fetcher: async () => { throw new Error('offline'); } });
        assert.equal(await store.load(), null);
        assert.equal(store.wear('theme', LISTS.themes[0]), '');
        assert.equal(store.now(), null);
    });
});

describe('บอกเว็บหลักว่าเพิ่งเปลี่ยน (คุกกี้ hf_look)', () => {
    const markOn = (hostname, protocol = 'https:') => {
        const jar = [];
        const html = { attrs: {}, getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
        const document = { documentElement: html, readyState: 'loading', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], get cookie() { return ''; }, set cookie(v) { jar.push(v); } };
        const window = { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
        vm.runInNewContext(read('js/theme.js'), { window, document, location: { hostname, protocol }, localStorage: { getItem: () => null }, Date, console });
        window.HFTheme.markLook();
        return jar.at(-1);
    };
    test('โดเมนแม่เดียวกัน อายุสั้น ชื่อแยก production / preview และมีแค่เวลา', () => {
        assert.match(markOn('study.headface.app'), /^hf_look=\d{13}; Path=\/; Domain=\.headface\.app; SameSite=Lax; Secure; Max-Age=600$/);
        assert.match(markOn('beta-study.headface.app'), /^hf_look_beta=\d{13}; Path=\/; Domain=\.headface\.app; SameSite=Lax; Secure; Max-Age=600$/);
        assert.match(markOn('localhost', 'http:'), /^hf_look_beta=\d{13}; Path=\/; SameSite=Lax; Max-Age=600$/);
    });
});
