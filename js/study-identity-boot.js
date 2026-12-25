// เริ่มโหลดตัวตนบนแถบหัว (รูป + วงแหวน/กรอบ + badge) ทุกหน้าที่มีปุ่มโปรไฟล์ — ตัวจริงอยู่ที่ js/study-identity.js
import { initIdentity } from './study-identity.js';

/** หิมะที่ตอบสนองของธีมคริสต์มาส (js/snow.js): โหลดเฉพาะตอนใส่ธีมนั้น ธีมอื่นไม่เสียอะไรเลย */
export function watchThemeSnow(html = document.documentElement, load = () => import('./snow.js')) {
    const start = () => load().then((m) => m.startThemeSnow()).catch(() => { /* โหลดไม่ได้: หิมะตัวสำรองใน css/skins.css ยังตกอยู่ */ });
    if (html.getAttribute('data-hf-skin') === 'xmas') { start(); return; }
    const watcher = new MutationObserver(() => {
        if (html.getAttribute('data-hf-skin') !== 'xmas') return;
        watcher.disconnect();
        start();
    });
    watcher.observe(html, { attributes: true, attributeFilter: ['data-hf-skin'] });
}

if (typeof document !== 'undefined' && document.getElementById('profileBtn')) {
    initIdentity();
    watchThemeSnow();
}
