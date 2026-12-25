/**
 * js/study-cosmetics.js — ธีมของแอป กรอบรูป และ Badge ที่นักเรียนใส่ได้ และที่ใส่อยู่ (หน้าตั้งค่า: js/study-settings-page.js)
 *
 * กติกาเดียวกับ js/cosmetics-store.js ของเว็บหลัก: แตะแล้วเห็นผลทันที (รูปทุกรูปบนหน้า สีของทั้งแอป) บันทึกตามหลังทีละรายการตามลำดับที่แตะ
 * บันทึกไม่สำเร็จ = กลับไปเป็นของที่เซิร์ฟเวอร์มี พร้อมข้อความสั้น ๆ
 * เซิร์ฟเวอร์เป็นคนตัดสินว่าใส่อะไรได้ (GET /api/cosmetics) และตรวจซ้ำทุกครั้งที่บันทึก (PUT /api/cosmetics/equip)
 * ใช้บัญชีเดียวกับเว็บหลัก: เปลี่ยนที่นี่ = เปลี่ยนที่ HEADFACE และ LYNX ด้วย
 */
export const FIELD = { frame: 'frame_id', badge: 'badge_id', theme: 'theme_id' };
const LIST = { frame: 'frames', badge: 'badges', theme: 'themes' };
const PLAN_NAME = { plus: 'PLUS', max: 'MAX' };

/** คำตอบของเซิร์ฟเวอร์ → รูปแบบที่หน้าใช้ (null = ระบบยังไม่พร้อม หรือคำตอบผิดรูป) */
export function normalizeCosmetics(data) {
    if (!data || data.success === false || data.ready === false || !Array.isArray(data.frames) || !Array.isArray(data.badges)) return null;
    return {
        frames: data.frames,
        badges: data.badges,
        themes: Array.isArray(data.themes) ? data.themes : [],
        themes_ready: Boolean(data.themes_ready),
        equipped: { frame_id: null, badge_id: null, theme_id: null, ...data.equipped },
        default_frame_id: data.default_frame_id || null
    };
}

/** ทำไมยังใส่ไม่ได้ */
export function lockedText(item) {
    if (item.locked === 'PLAN' && item.kind === 'theme') return `เฉพาะสมาชิก ${PLAN_NAME[item.plan_id] || 'แพลน'}`;
    if (item.locked === 'PLAN') return `ใช้ได้กับแพลน ${PLAN_NAME[item.plan_id] || 'ที่กำหนด'}`;
    return 'ยังไม่มี · ได้จากร้านค้าหรือกิจกรรม';
}

/** ข้อความใต้ชื่อของแต่ละชิ้น */
export function tileNote(item, { selected, defaultId = null }) {
    if (selected) return 'ใช้อยู่';
    if (!item.how) return lockedText(item);
    if (item.how === 'plan' && item.kind === 'theme') return `สิทธิ์สมาชิก ${PLAN_NAME[item.plan_id] || ''}`.trim();
    if (item.how === 'plan') return `ฟรีตามแพลน ${PLAN_NAME[item.plan_id] || ''}`.trim();
    if (item.id === defaultId) return 'ค่าเริ่มต้น';
    return item.how === 'owned' ? 'ของคุณ' : 'ทุกคนใช้ได้';
}

/** ชิ้นที่ใส่อยู่ของชนิดหนึ่ง (หรือ null) */
export function wornOf(data, kind) {
    const id = data?.equipped?.[FIELD[kind]] || null;
    return id ? data[LIST[kind]].find((item) => item.id === id) || null : null;
}

/** true = สองคำตอบมีของเหมือนกันในสถานะเดียวกัน (ไม่ต้องสร้างแผ่นใหม่ เปลี่ยนแค่ตัวที่เลือก) */
export function sameLists(a, b) {
    if (!a || !b) return false;
    const sign = (d) => ['frames', 'badges', 'themes'].map((k) => d[k].map((i) => `${i.id}:${i.how || ''}:${i.locked || ''}:${i.name}`).join(',')).join('|') + `|${d.themes_ready}|${d.default_frame_id}`;
    return sign(a) === sign(b);
}

/**
 * @param {object} deps fetcher(endpoint, options) = apiFetch · show({ frame?|badge?|theme? }) = วาดทันที · saved() = เรียกหลังบันทึกครบทุกอันที่แตะ
 */
export function createCosmetics({ fetcher, show = () => {}, saved = () => {} }) {
    let shown = null;     // ที่หน้าแสดงตอนนี้ (นำหน้าเซิร์ฟเวอร์ระหว่างบันทึก)
    let confirmed = null; // ที่เซิร์ฟเวอร์บอกล่าสุด
    let asking = null;
    let saves = Promise.resolve();
    let waiting = 0;
    let failure = '';
    const listeners = new Set();
    const tell = (event) => { for (const fn of [...listeners]) { try { fn(shown, event); } catch (err) { console.error('[cosmetics]', err); } } };

    async function ask(endpoint, options) {
        try {
            const res = await fetcher(endpoint, options);
            const body = await res.json().catch(() => null);
            return res.ok ? { data: normalizeCosmetics(body) } : { data: null, message: typeof body?.message === 'string' ? body.message : '' };
        } catch (_) { return { data: null, message: '' }; }
    }

    return {
        now: () => shown,

        /** fn(data, { reason: 'loaded' | 'worn' | 'saved', message? }) — คืนฟังก์ชันเลิกฟัง */
        onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

        /** ถามเซิร์ฟเวอร์ (ทีละคำขอ); คืนข้อมูลที่หน้ามี หรือ null ถ้ายังไม่เคยได้ */
        load() {
            asking ||= ask('/api/cosmetics', { method: 'GET' }).then(({ data }) => {
                asking = null;
                if (!data) return shown;
                confirmed = data;
                if (waiting === 0) { shown = data; tell({ reason: 'loaded' }); } // ระหว่างบันทึก คำตอบของการบันทึกใหม่กว่า
                return shown;
            });
            return asking;
        },

        /** ใส่ `item` (null = ไม่ใส่) — คืน '' เมื่อกำลังบันทึก หรือเหตุผลที่ใส่ไม่ได้ */
        wear(kind, item) {
            const field = FIELD[kind];
            if (!field || !shown) return '';
            if (item && !item.how) return lockedText(item);
            const id = item ? item.id : null;
            if ((shown.equipped[field] || null) === id) return '';
            shown = { ...shown, equipped: { ...shown.equipped, [field]: id } };
            show({ [kind]: item });
            tell({ reason: 'worn', kind });
            waiting += 1;
            saves = saves.then(async () => {
                const { data, message } = await ask('/api/cosmetics/equip', { method: 'PUT', body: JSON.stringify({ [field]: id }) });
                if (data) confirmed = data; else failure = message || 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง';
                waiting -= 1;
                if (waiting > 0) return;
                const says = failure;
                failure = '';
                shown = confirmed;
                if (says) show({ frame: wornOf(shown, 'frame'), badge: wornOf(shown, 'badge'), theme: wornOf(shown, 'theme') }); // กลับไปเป็นของจริง
                tell({ reason: 'saved', message: says });
                saved({ failed: Boolean(says) });
            });
            return '';
        },

        /** รอจนบันทึกครบ (เทสต์) */
        settled: () => saves
    };
}
