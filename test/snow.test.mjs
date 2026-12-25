// หิมะของธีมคริสต์มาสบน Study: js/snow.js (ตอบสนองต่อเมาส์/นิ้ว), js/study-identity-boot.js (โหลดเฉพาะตอนใส่ธีม), css/skins.css (ตัวสำรอง)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const S = await import('../js/snow.js');
const { watchThemeSnow } = await import('../js/study-identity-boot.js');
const css = read('css/skins.css');

describe('js/snow.js', () => {
    test('ตัววาดตรงกับของเว็บหลักทุกตัวอักษร (ถ้ามี repo headface อยู่ข้าง ๆ)', (t) => {
        const main = path.join(root, '..', 'headface', 'js', 'snow.js');
        if (!fs.existsSync(main)) { t.skip('ไม่มี repo headface'); return; }
        const core = (text, end) => text.slice(text.indexOf('const CALM'), text.indexOf(end)).trimEnd();
        const theirs = core(fs.readFileSync(main, 'utf8').replace(/\r\n/g, '\n'), '// ----- the theme');
        assert.ok(theirs.length > 5000);
        assert.equal(core(read('js/snow.js'), '// ───────────── ธีมคริสต์มาส'), theirs);
    });

    test('หิมะพอประมาณ: จำนวนเกล็ดตามขนาดจอ และไม่เกินเพดาน', () => {
        const page = { density: 40, min: 9, max: 30 };
        assert.equal(S.flakesFor(390, 844, page), 13);
        assert.equal(S.flakesFor(1440, 900, page), 30);
        assert.equal(S.flakesFor(390, 96, { density: 90, min: 7, max: 30 }), 7);
    });

    test('ตอบสนอง: เกล็ดที่อยู่ใกล้มือถูกผลักออก แตะแล้วฟุ้ง เกล็ดที่ไกลไม่ขยับตาม', () => {
        const f = { ...S.makeFlake(300, 300, { random: () => 0.5 }), x: 150, y: 150, vx: 0, vy: 0 };
        S.moveFlake(f, 0.05, 0, { x: 140, y: 150 });
        assert.ok(f.vx > 5, `หลบไปทางขวา (${f.vx})`);
        const near = { x: 160, y: 150, vx: 0, vy: 0 };
        const far = { x: 900, y: 150, vx: 0, vy: 0 };
        S.puff([near, far], 150, 150);
        assert.ok(near.vx > 100);
        assert.equal(far.vx, 0);
    });

    test('พักเมื่อมีหน้าต่างเปิดทับ และไม่รับการแตะเอง', () => {
        const js = read('js/snow.js');
        assert.match(js, /pointer-events:none/);
        for (const sel of ['#star-info-modal[aria-hidden="false"]', '#profileScrim:not(.hidden)']) assert.ok(js.includes(sel), sel);
        assert.match(read('js/main.js'), /setAttribute\('aria-hidden', 'false'\)/);
        assert.match(read('index.html'), /id="profileScrim" class="scrim hidden"/);
    });
});

describe('โหลดเฉพาะตอนใส่ธีมคริสต์มาส', () => {
    const setup = (skin) => {
        let current = skin;
        let told = null;
        const calls = [];
        globalThis.MutationObserver = class { constructor(fn) { told = fn; } observe() {} disconnect() { told = null; } };
        const html = { getAttribute: () => current };
        watchThemeSnow(html, async () => ({ startThemeSnow: () => calls.push('start') }));
        return { calls, wear: async (key) => { current = key; if (told) told(); await new Promise((r) => setTimeout(r)); }, settle: () => new Promise((r) => setTimeout(r)) };
    };

    test('ใส่อยู่แล้วตอนเปิดหน้า = เริ่มเลย; ธีมอื่น = ไม่โหลด', async () => {
        const on = setup('xmas'); await on.settle();
        assert.deepEqual(on.calls, ['start']);
        const off = setup('ocean'); await off.settle();
        assert.deepEqual(off.calls, []);
    });

    test('เปลี่ยนมาใส่ทีหลัง (หน้าตั้งค่า) = เริ่มครั้งเดียว', async () => {
        const s = setup(null);
        await s.wear('newyear');
        assert.deepEqual(s.calls, []);
        await s.wear('xmas'); await s.wear('ocean'); await s.wear('xmas');
        assert.deepEqual(s.calls, ['start']);
    });
});

describe('ตัวสำรองใน css/skins.css', () => {
    test('อยู่หลังเนื้อหา ไม่รับการแตะ และเก็บเมื่อหิมะตัวจริงตก', () => {
        assert.match(css, /html\[data-hf-skin="xmas"\] body:not\(\.sh-page\)::before \{[^}]*position: fixed;[^}]*z-index: -1; pointer-events: none;/);
        assert.match(css, /\[data-hf-snow="live"\] body:not\(\.sh-page\)::before,/);
        assert.match(css, /html\[data-hf-skin="xmas"\]\[data-theme\] \[data-barba="wrapper"\]/, 'พื้นของ wrapper โปร่งใส ไม่งั้นบังหิมะ');
    });

    test('หน้าทำข้อ/สอบ/AI Tutor/ดูคลิป: หิมะนิ่ง และไม่โหลดหิมะที่ขยับ', () => {
        assert.match(css, /html\[data-hf-skin="xmas"\] body\.flow::before \{ animation: none;/);
        for (const page of ['lesson.html', 'mock-exam.html', 'tutor.html', 'watch.html', 'shorts.html']) assert.doesNotMatch(read(page), /study-identity-boot/, page);
    });
});
