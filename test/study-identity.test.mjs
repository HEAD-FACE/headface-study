// ทดสอบตัวตนบนแถบหัว (js/study-identity.js): แพลน → วงแหวน/ป้าย, รูปจริงจากเซิร์ฟเวอร์, ไม่มีรูปสมมติ
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const I = await import('../js/study-identity.js');

const SERVER = (plan = 'plus', url = 'https://api.example.test/api/avatar/preset/p03.svg?v=1') => ({ success: true, plan: { id: plan, display_name: plan.toUpperCase() }, avatar: { kind: 'preset', url } });

function fakeRoot() {
    const mk = () => { const attrs = {}; const ls = {}; return { dataset: {}, hidden: true, textContent: '', classList: { remove(c) { this.removed = (this.removed || []).concat(c); } }, getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; }, addEventListener: (t, f) => { ls[t] = f; }, ls }; };
    const ring = mk(), img = mk(), chip = mk();
    return { ring, img, chip, root: { querySelectorAll: (sel) => ({ '[data-hf-ring]': [ring], 'img[data-hf-avatar]': [img], '[data-hf-plan-chip]': [chip] }[sel] || []) } };
}

describe('แพลน', () => {
    test('รู้จักเฉพาะ free/plus/max (อย่างอื่น = free ไม่มีวงแหวน)', () => {
        assert.equal(I.planTierOf({ plan: { id: 'PLUS' } }), 'plus');
        assert.equal(I.planTierOf({ plan: { id: 'max' } }), 'max');
        assert.equal(I.planTierOf({ plan: { id: 'gold' } }), 'free');
        assert.equal(I.planTierOf(null), 'free');
        assert.equal(I.planLabelOf({ plan: { id: 'max' } }), 'MAX');
        assert.equal(I.planLabelOf({ plan: { id: 'free' } }), '');
    });
});

describe('normalizeIdentity', () => {
    test('รับคำตอบที่ถูกต้อง', () => {
        const id = I.normalizeIdentity(SERVER());
        assert.equal(id.plan.id, 'plus');
        assert.match(id.avatar.url, /^https:\/\//);
    });
    test('ปฏิเสธรูปที่ไม่ใช่ https (กัน javascript:/data:/http ภายนอก) และข้อมูลไม่ครบ', () => {
        assert.equal(I.normalizeIdentity(SERVER('free', 'javascript:alert(1)')), null);
        assert.equal(I.normalizeIdentity(SERVER('free', 'http://evil.example/a.svg')), null);
        assert.equal(I.normalizeIdentity(SERVER('free', 'data:image/svg+xml,<svg/>')), null);
        assert.equal(I.normalizeIdentity({ plan: {} }), null);
        assert.equal(I.normalizeIdentity(null), null);
    });
    test('อนุญาต http เฉพาะ localhost (เครื่องนักพัฒนา)', () => {
        assert.ok(I.normalizeIdentity(SERVER('free', 'http://localhost:8787/api/avatar/preset/p01.svg')));
    });
});

describe('applyIdentity', () => {
    test('PLUS: ตั้งวงแหวน แสดงป้าย ใส่รูปจริง', () => {
        const { ring, img, chip, root } = fakeRoot();
        I.applyIdentity(I.normalizeIdentity(SERVER('plus')), root);
        assert.equal(ring.dataset.plan, 'plus');
        assert.equal(chip.hidden, false);
        assert.equal(chip.textContent, 'PLUS');
        assert.equal(img.getAttribute('src'), 'https://api.example.test/api/avatar/preset/p03.svg?v=1');
    });
    test('FREE: ไม่มีป้าย (วงแหวน data-plan=free ไม่มีสไตล์)', () => {
        const { ring, chip, root } = fakeRoot();
        I.applyIdentity(I.normalizeIdentity(SERVER('free')), root);
        assert.equal(ring.dataset.plan, 'free');
        assert.equal(chip.hidden, true);
        assert.equal(chip.textContent, '');
    });
    test('รูปที่โหลดไม่ได้ → ภาพเงากลาง ๆ และเลิกเป็น skeleton', () => {
        const { img, root } = fakeRoot();
        I.applyIdentity(I.normalizeIdentity(SERVER()), root);
        img.ls.error();
        assert.equal(img.getAttribute('src'), I.NEUTRAL_AVATAR);
        assert.ok(img.classList.removed.includes('skl'));
    });
});

describe('กรอบและ Badge (เหมือนเว็บหลัก)', () => {
    const later = Date.now() + 86400000;
    const withArt = (plan, frame, badge, extra = {}) => ({ ...SERVER(plan), theme: null, frame, badge, ...extra });
    const css = (kind, key) => ({ id: `x-${key}`, kind, type: 'css', key, name: key, url: null });

    /** วงแหวนจำลองที่ใส่/ถอด <img> ได้ */
    function ringHost() {
        const kids = [];
        const host = {
            dataset: {}, kids,
            querySelector: (sel) => kids.find((k) => `img.${k.className}` === sel) || null,
            append: (img) => { kids.push(img); img.remove = () => { kids.splice(kids.indexOf(img), 1); }; }
        };
        return { host, root: { querySelectorAll: (sel) => (sel === '[data-hf-ring]' ? [host] : []) } };
    }
    globalThis.document ??= { createElement: () => { const a = {}; return { className: '', setAttribute: (k, v) => { a[k] = v; }, getAttribute: (k) => a[k] ?? null, addEventListener() {}, remove() {} }; } };

    test('Badge และกรอบที่รู้จัก → ภาพในเว็บ Study เอง และมีไฟล์จริงครบทุกชื่อ', () => {
        const id = I.normalizeIdentity(withArt('free', css('frame', 'wreath'), css('badge', 'snowflake')));
        assert.deepEqual(id.badge, { key: 'snowflake', url: '/assets/badges/snowflake.svg' });
        assert.deepEqual(id.frame, { key: 'wreath', url: '/assets/frames/wreath.svg' });
        for (const key of I.BADGE_KEYS) assert.ok(existsSync(new URL(`../assets/badges/${key}.svg`, import.meta.url)), key);
        assert.ok(existsSync(new URL('../assets/frames/wreath.svg', import.meta.url)));
        const style = readFileSync(new URL('../css/identity.css', import.meta.url), 'utf8');
        for (const key of I.FRAME_KEYS.filter((k) => !k.startsWith('plan_') && k !== 'wreath')) assert.ok(style.includes(`[data-hf-frame="${key}"]`), `${key}: มีสไตล์`);
    });

    test('ชื่อกรอบ/Badge/ธีม ตรงกับเว็บหลัก (ถ้ามี repo headface อยู่ข้าง ๆ)', (t) => {
        const main = new URL('../../headface/js/profile-avatar.js', import.meta.url);
        if (!existsSync(main)) { t.skip('ไม่มี repo headface'); return; }
        const js = readFileSync(main, 'utf8');
        const list = (name) => [...new RegExp(`export const ${name} = \\[([^\\]]*)\\]`).exec(js)[1].matchAll(/"(\w+)"/g)].map((m) => m[1]);
        assert.deepEqual([...I.BADGE_KEYS].sort(), list('BADGE_KEYS').sort());
        assert.deepEqual([...I.FRAME_KEYS].sort(), list('FRAME_KEYS').sort());
        assert.deepEqual([...I.SKIN_KEYS].sort(), list('SKIN_KEYS').sort());
    });

    test('ภาพที่แอดมินอัปโหลด: https เท่านั้น; ชื่อที่ไม่รู้จักหรือผิดชนิด = ไม่ใส่', () => {
        const art = (url, type = 'image') => ({ id: 'a', kind: 'badge', type, key: null, name: 'a', url });
        assert.deepEqual(I.normalizeArt(art('https://api.example.test/api/cosmetics/asset/a?v=1'), 'badge'), { url: 'https://api.example.test/api/cosmetics/asset/a?v=1' });
        for (const bad of ['javascript:alert(1)', 'http://evil.example/a.svg', 'data:image/svg+xml,<svg/>', 'https://x/"><img>', '', null]) assert.equal(I.normalizeArt(art(bad), 'badge'), null, String(bad));
        assert.equal(I.normalizeArt(css('badge', 'lava'), 'badge'), null);
        assert.equal(I.normalizeArt(css('badge', '../../x'), 'badge'), null);
        assert.equal(I.normalizeArt(css('frame', 'line'), 'badge'), null);
        assert.equal(I.normalizeArt(null, 'frame'), null);
    });

    test('วงแหวนตามกรอบที่ใส่: กรอบแพลน = วงแหวนแพลน, กรอบอื่น/ไม่ใส่ = ไม่มีวงแหวน, เซิร์ฟเวอร์รุ่นเก่า = ตามแพลน', () => {
        const tier = (plan, frame) => I.ringTierOf(I.normalizeIdentity(withArt(plan, frame, null)));
        assert.equal(tier('max', css('frame', 'plan_max')), 'max');
        assert.equal(tier('max', css('frame', 'plan_plus')), 'plus');
        assert.equal(tier('max', css('frame', 'wreath')), 'free');
        assert.equal(tier('max', null), 'free');
        assert.equal(I.ringTierOf(I.normalizeIdentity(SERVER('max'))), 'max');
    });

    test('วาดลงวงแหวน เปลี่ยนอันใหม่แทนที่อันเก่า และถอดออกหมด', () => {
        const { host, root } = ringHost();
        I.applyIdentity(I.normalizeIdentity(withArt('plus', css('frame', 'wreath'), css('badge', 'bell'))), root);
        assert.equal(host.dataset.hfFrame, 'wreath');
        assert.equal(host.dataset.plan, 'free');
        assert.deepEqual(host.kids.map((k) => [k.className, k.getAttribute('src')]), [['hf-frame-art', '/assets/frames/wreath.svg'], ['hf-badge-art', '/assets/badges/bell.svg']]);
        I.applyIdentity(I.normalizeIdentity(withArt('plus', css('frame', 'plan_plus'), css('badge', 'crown'))), root);
        assert.equal(host.dataset.hfFrame, undefined);
        assert.equal(host.dataset.plan, 'plus');
        assert.deepEqual(host.kids.map((k) => k.getAttribute('src')), ['/assets/badges/crown.svg']);
        I.applyIdentity(I.normalizeIdentity(withArt('plus', null, null)), root);
        assert.equal(host.kids.length, 0);
    });

    test('ธีม Limited: คุกกี้จำถึงเวลาที่ของหมดอายุ (usable_until) ไม่ค้างหลังจากนั้น', () => {
        const calls = [];
        const id = I.normalizeIdentity(withArt('free', null, null, { theme: { key: 'xmas', kind: 'theme', usable_until: later } }));
        I.applySkin(id, { setSkin: (key, ends) => { calls.push([key, ends]); return key; } });
        assert.deepEqual(calls, [['xmas', later]]);
    });
});

describe('fetchIdentity', () => {
    test('เรียก /api/profile/identity และคืนค่าที่ผ่านตรวจ', async () => {
        let called = '';
        const id = await I.fetchIdentity(async (u) => { called = u; return { ok: true, json: async () => SERVER('max') }; });
        assert.equal(called, '/api/profile/identity');
        assert.equal(id.plan.id, 'max');
    });
    test('ผิดพลาด/ไม่ ok/โยน error = null (ไม่โยนต่อ)', async () => {
        assert.equal(await I.fetchIdentity(async () => ({ ok: false })), null);
        assert.equal(await I.fetchIdentity(async () => { throw new Error('net'); }), null);
    });
});

describe('หน้าเว็บ', () => {
    const pages = ['index', 'subject', 'progress', 'course'];
    for (const p of pages) {
        test(`${p}.html มีวงแหวน รูปจริง (ไม่ฝังรูปสมมติ) ป้ายแพลน และโหลดสคริปต์`, () => {
            const h = readFileSync(new URL(`../${p}.html`, import.meta.url), 'utf8');
            assert.match(h, /<span class="hf-ring-host" data-hf-ring[^>]*><img id="headerAvatar" data-hf-avatar class="skl"/);
            assert.match(h, /data-hf-plan-chip/);
            assert.match(h, /css\/identity\.css/);
            assert.match(h, /js\/study-identity-boot\.js/);
            assert.doesNotMatch(h, /dicebear/i);
        });
    }
    test('main.js ไม่ใช้รูปสุ่ม DiceBear แล้ว', () => {
        assert.doesNotMatch(readFileSync(new URL('../js/main.js', import.meta.url), 'utf8'), /dicebear/i);
    });
});

describe('เปลี่ยนธีม/กรอบ/Badge จากหน้าตั้งค่า', () => {
    const settle = () => new Promise((r) => setTimeout(r, 0));
    test('showLook เห็นทันที คำตอบที่ขอไว้ก่อนแตะไม่ทับของใหม่ และ refreshIdentity หลังบันทึกใช้ของเซิร์ฟเวอร์', async () => {
        const calls = [];
        const keep = { document: globalThis.document, CustomEvent: globalThis.CustomEvent, window: globalThis.window };
        globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init.detail; } };
        globalThis.document = { visibilityState: 'hidden', querySelector: () => null, querySelectorAll: () => [], dispatchEvent: (e) => calls.push(e.detail) };
        globalThis.window = { HFTheme: { setSkin: (key) => { calls.skin = key; return key; } } };
        try {
            const reply = (theme) => ({ ok: true, json: async () => ({ ...SERVER('free'), theme: theme ? { key: theme } : null, frame: null, badge: null }) });
            assert.equal(I.showLook({ theme: { key: 'xmas' } }), null, 'ยังไม่รู้ตัวตน: ไม่มีอะไรให้วาดทับ');
            const first = I.initIdentity({ fetcher: async () => reply('') });
            assert.equal(await I.initIdentity({ fetcher: async () => assert.fail('ขอซ้ำ') }), null);
            assert.equal((await I.identityOnce(async () => assert.fail('ขอซ้ำ'))).plan.id, 'free');
            await first;
            let release; const slow = I.refreshIdentity(() => new Promise((r) => { release = () => r(reply('')); }));
            I.showLook({ theme: { key: 'neon' }, badge: { kind: 'badge', type: 'css', key: 'bell' } });
            assert.equal(calls.skin, 'neon');
            assert.equal(I.currentIdentity().badge.key, 'bell');
            release(); await slow; await settle();
            assert.equal(I.currentIdentity().theme.key, 'neon', 'คำตอบเก่าต้องไม่ทับสิ่งที่เพิ่งแตะ');
            await I.refreshIdentity(async () => reply('ocean'));
            assert.equal(I.currentIdentity().theme.key, 'ocean');
            assert.equal(calls.at(-1).theme.key, 'ocean');
        } finally { Object.assign(globalThis, keep); if (!keep.document) delete globalThis.document; if (!keep.window) delete globalThis.window; }
    });
});
