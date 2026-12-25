// HEADFACE STUDY - ตัวตนบนแถบหัว: รูปโปรไฟล์จริง + วงแหวนตามแพลน + ป้ายแพลน (ทำให้เหมือนปุ่มโปรไฟล์ของเว็บหลัก)
// ข้อมูลมาจากเซิร์ฟเวอร์ที่เดียวกับเว็บหลัก: GET /api/profile/identity (แพลน + รูปที่ผู้ใช้เลือก) ไม่เก็บสำเนาไว้ในเครื่อง
// ระหว่างรอ: รูปเป็น skeleton (ห้ามใส่รูปสมมติ) — ถ้าโหลดไม่ได้ จึงใช้ภาพเงาคนกลาง ๆ ที่ไม่ใช่ใบหน้าของใคร
//
// รูปแบบใน HTML:
//   <span class="hf-ring-host" data-hf-ring data-ring-surface="on-color"><img data-hf-avatar class="skl" ...></span>
//   <span data-hf-plan-chip hidden class="hf-plan-tag"></span>
//
// ธีมรางวัล: คำตอบเดียวกันบอกด้วยว่านักเรียนใส่ธีมอะไร (theme.key) → window.HFTheme.setSkin (js/theme.js) วาดทั้งหน้าและจำไว้ในคุกกี้
// ให้การเปิดหน้าครั้งถัดไปได้สีที่ถูกตั้งแต่ก่อนวาด เซิร์ฟเวอร์เป็นผู้ตัดสินว่าใส่ธีมไหนได้ (ธีมของ PLUS/MAX หมดไปพร้อมแพลน)

const PLAN_TIERS = ['free', 'plus', 'max'];
const PLAN_LABELS = { plus: 'PLUS', max: 'MAX' };
// ธีมที่ css/skins.css รู้จัก และแพลนที่ธีมของแพลนต้องมี (ตรงกับ SKIN_KEYS / SKIN_PLANS ใน js/profile-avatar.js ของเว็บหลัก)
export const SKIN_KEYS = ['ocean', 'aurora', 'gold', 'neon', 'xmas', 'northpole', 'newyear'];
export const SKIN_PLANS = { aurora: 'plus', gold: 'max' };
// กรอบและ Badge ของนักเรียน (ชื่อเดียวกับ FRAME_KEYS / BADGE_KEYS ใน js/profile-avatar.js ของเว็บหลัก) ภาพเป็นสำเนาใน assets/badges และ assets/frames
export const BADGE_KEYS = ['ontime', 'streak', 'bookworm', 'star', 'paw', 'crown', 'snowflake', 'bell', 'reindeer', 'teamsanta', 'newyear'];
export const FRAME_KEYS = ['line', 'mint', 'dusk', 'dots', 'wreath', 'plan_plus', 'plan_max'];
const FRAME_ART = { wreath: '/assets/frames/wreath.svg' };
const BADGE_SESSION_KEY = 'study_plan_badge';
const BADGE_START_DELAY_MS = 700;
const BADGE_LIFETIME_MS = 3800;

/** ภาพเงาคนกลาง ๆ (ใช้เมื่อโหลดรูปจริงไม่ได้เท่านั้น) */
export const NEUTRAL_AVATAR = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#E2E8F0"/><circle cx="32" cy="25" r="11" fill="#94A3B8"/><path d="M10 58c2-13 11-19 22-19s20 6 22 19z" fill="#94A3B8"/></svg>',
);

/** "free" | "plus" | "max" (อะไรที่ไม่รู้จัก = free: ไม่มีวงแหวน) */
export function planTierOf(identity) {
    const id = String(identity?.plan?.id || '').toLowerCase();
    return PLAN_TIERS.includes(id) ? id : 'free';
}

/** "PLUS" | "MAX" | "" */
export function planLabelOf(identity) {
    return PLAN_LABELS[planTierOf(identity)] || '';
}

/** กรอบ/Badge จากเซิร์ฟเวอร์ → { key?, url? } หรือ null ถ้าไม่ใส่ ไม่รู้จัก หรือวาดอย่างปลอดภัยไม่ได้ */
export function normalizeArt(art, kind) {
    if (!art || typeof art !== 'object' || art.kind !== kind) return null;
    if (art.type === 'css') {
        if (kind === 'badge') return BADGE_KEYS.includes(art.key) ? { key: art.key, url: `/assets/badges/${art.key}.svg` } : null;
        return FRAME_KEYS.includes(art.key) ? { key: art.key, ...(FRAME_ART[art.key] ? { url: FRAME_ART[art.key] } : {}) } : null;
    }
    // ภาพที่แอดมินอัปโหลด: เสิร์ฟจาก API ใช้ในแท็ก <img> เท่านั้น
    return (art.type === 'image' || art.type === 'svg') && /^https:\/\/[^\s"'<>]+$/i.test(art.url || '') ? { url: art.url } : null;
}

/** สีวงแหวน: ตามกรอบที่ใส่ ("free" = ไม่มีวงแหวนแพลน); เซิร์ฟเวอร์รุ่นเก่าที่ไม่บอกกรอบ → ตามแพลนเหมือนเดิม */
export function ringTierOf(identity) {
    if (!identity || identity.frame === undefined) return planTierOf(identity);
    return { plan_plus: 'plus', plan_max: 'max' }[identity.frame?.key] || 'free';
}

/** ธีมจากเซิร์ฟเวอร์ → { key, usable_until? } หรือ null ถ้าไม่ใส่/ไม่รู้จัก (usable_until = ของ Limited: หลังเวลานี้ไม่มีใครใส่ได้) */
export function normalizeTheme(theme) {
    const key = theme && typeof theme === 'object' ? String(theme.key || '') : '';
    const until = Number(theme?.usable_until);
    return SKIN_KEYS.includes(key) ? { key, ...(until > 0 ? { usable_until: until } : {}) } : null;
}

/** เก็บเฉพาะสิ่งที่หน้าต้องใช้ — รูปต้องเป็น https (หรือ http บน localhost) เท่านั้น */
export function normalizeIdentity(data) {
    if (!data || typeof data !== 'object' || !data.plan || !data.avatar) return null;
    const url = data.avatar.url;
    if (typeof url !== 'string' || !/^https:\/\//i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/i.test(url)) return null;
    const identity = {
        plan: { id: String(data.plan.id || 'free'), display_name: String(data.plan.display_name || '') },
        avatar: { url },
    };
    // เซิร์ฟเวอร์รุ่นที่รู้จักธีมส่ง theme มาเสมอ (null = ไม่ใส่); รุ่นเก่าไม่มีฟิลด์นี้ → ไม่แตะธีมของหน้า
    if (data.theme !== undefined) {
        identity.theme = normalizeTheme(data.theme);
        const ends = Number(data.plan.expires_at);
        identity.plan.expires_at = Number.isFinite(ends) && ends > 0 ? ends : null;
    }
    if (data.frame !== undefined) identity.frame = normalizeArt(data.frame, 'frame');
    if (data.badge !== undefined) identity.badge = normalizeArt(data.badge, 'badge');
    return identity;
}

/** ธีมที่ต้องวาดตอนนี้ ("" = หน้าตาปกติ): ธีมของ PLUS/MAX ต้องมีแพลนถึงและยังไม่หมดอายุ */
export function skinOf(identity, now = Date.now()) {
    const key = identity?.theme?.key || '';
    if (!SKIN_KEYS.includes(key)) return '';
    const need = SKIN_PLANS[key];
    if (!need) return key;
    if (PLAN_TIERS.indexOf(planTierOf(identity)) < PLAN_TIERS.indexOf(need)) return '';
    const ends = Number(identity.plan?.expires_at);
    return ends > 0 && now >= ends ? '' : key;
}

/** วาดธีมรางวัลทั้งหน้าและจำไว้ (js/theme.js) — ไม่ทำอะไรถ้าเซิร์ฟเวอร์ไม่ได้บอกเรื่องธีม */
export function applySkin(identity, theme = typeof window !== 'undefined' ? window.HFTheme : null) {
    if (!identity || identity.theme === undefined || !theme || typeof theme.setSkin !== 'function') return null;
    const key = skinOf(identity);
    return theme.setSkin(key, key ? (SKIN_PLANS[key] ? identity.plan?.expires_at : identity.theme?.usable_until) || 0 : 0);
}

export function avatarSrcOf(identity) {
    return identity?.avatar?.url || NEUTRAL_AVATAR;
}

/** วาดตัวตนลงหน้า: รูป วงแหวน ป้ายแพลน */
export function applyIdentity(identity, root = typeof document !== 'undefined' ? document : null) {
    if (!root || !identity) return;
    const tier = planTierOf(identity);
    const src = avatarSrcOf(identity);
    const ring = ringTierOf(identity);
    root.querySelectorAll('[data-hf-ring]').forEach((host) => paintRing(host, { tier: ring, frame: identity.frame, badge: identity.badge }));
    root.querySelectorAll('img[data-hf-avatar]').forEach((img) => setAvatar(img, src));
    const label = PLAN_LABELS[tier] || '';
    root.querySelectorAll('[data-hf-plan-chip]').forEach((chip) => {
        chip.hidden = !label;
        chip.dataset.plan = tier;
        if (chip.textContent !== label) chip.textContent = label;
    });
}

/** วาดวงแหวน กรอบ และ badge ลงกล่องรูปหนึ่งกล่อง (รูปบนหัว และตัวอย่างในหน้าตั้งค่า ใช้โค้ดเดียวกัน จึงเห็นตรงกับที่จะได้ใส่จริง) */
export function paintRing(host, { tier = 'free', frame = null, badge = null } = {}) {
    if (host.dataset.plan !== tier) host.dataset.plan = tier;
    const key = frame?.key || '';
    if (key && !key.startsWith('plan_')) host.dataset.hfFrame = key; else delete host.dataset.hfFrame;
    syncArt(host, 'hf-frame-art', frame);
    syncArt(host, 'hf-badge-art', badge);
}

/** ภาพกรอบ/Badge วางทับรูปโปรไฟล์ (ไม่มีภาพ = เอาออก) */
function syncArt(host, className, art) {
    const old = host.querySelector?.(`img.${className}`) || null;
    if (!art?.url) { old?.remove(); return; }
    if (typeof host.append !== 'function') return;
    const img = old || document.createElement('img');
    if (!old) {
        img.className = className;
        img.alt = '';
        img.decoding = 'async';
        img.setAttribute('aria-hidden', 'true');
        img.addEventListener('error', () => img.remove());
        host.append(img);
    }
    if (img.getAttribute('src') !== art.url) img.setAttribute('src', art.url);
}

const bound = new WeakSet();
function setAvatar(img, src) {
    if (!bound.has(img)) {
        bound.add(img);
        // รูปที่โหลดไม่ได้ (ออฟไลน์ ลิงก์หมดอายุ) → ภาพเงากลาง ๆ หนึ่งครั้ง
        img.addEventListener('error', () => {
            if (img.getAttribute('src') !== NEUTRAL_AVATAR) img.setAttribute('src', NEUTRAL_AVATAR);
            img.classList.remove('skl');
        });
        img.addEventListener('load', () => img.classList.remove('skl'));
    }
    if (img.getAttribute('src') !== src) img.setAttribute('src', src);
}

/** ขอตัวตนจากเซิร์ฟเวอร์ (ไม่โยน error: ถ้าไม่ได้ก็คืน null) */
export async function fetchIdentity(fetcher) {
    try {
        const res = await fetcher('/api/profile/identity', { method: 'GET' });
        if (!res || !res.ok) return null;
        return normalizeIdentity(await res.json());
    } catch (_) {
        return null;
    }
}

/** ป้ายแพลนเลื่อนลงจากใต้รูปครั้งหนึ่งต่อเซสชัน (PLUS/MAX เท่านั้น) */
export function showPlanBadge(identity, doc = typeof document !== 'undefined' ? document : null) {
    const tier = planTierOf(identity);
    const label = PLAN_LABELS[tier];
    if (!label || !doc || doc.visibilityState === 'hidden') return false;
    try { if (sessionStorage.getItem(BADGE_SESSION_KEY) === tier) return false; } catch (_) { /* ไม่มี sessionStorage: แสดงได้ */ }
    const host = doc.querySelector('#profileBtn [data-hf-ring]');
    if (!host) return false;
    const badge = doc.createElement('span');
    badge.className = 'hf-plan-badge';
    badge.dataset.plan = tier;
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = label;
    host.appendChild(badge);
    try { sessionStorage.setItem(BADGE_SESSION_KEY, tier); } catch (_) { /* ignore */ }
    let removed = false;
    const remove = () => { if (!removed) { removed = true; badge.remove?.(); } };
    badge.addEventListener('animationend', remove);
    setTimeout(remove, BADGE_LIFETIME_MS + 700);
    return true;
}

let started = false;
let inflight = null; // คำขอแรกของหน้า ระหว่างรอคำตอบ
let current = null; // ตัวตนล่าสุดที่หน้านี้รู้
let changes = 0;    // จำนวนครั้งที่ผู้ใช้เพิ่งเปลี่ยนเอง: คำตอบที่ขอไว้ก่อนหน้านั้นเก่ากว่า ห้ามทับ

/** ตัวตนที่หน้านี้รู้ตอนนี้ (null = ยังไม่ได้คำตอบ) */
export const currentIdentity = () => current;

function adopt(identity, root) {
    current = identity;
    applyIdentity(identity, root);
    try { applySkin(identity); } catch (_) { /* ธีมเป็นเพียงสี: หน้าใช้งานได้ตามปกติ */ }
    try { document.dispatchEvent(new CustomEvent('study:identity', { detail: identity })); } catch (_) { /* ไม่มี DOM (เทสต์) */ }
}

/** ใส่กรอบ/badge/ธีมที่เพิ่งเลือกให้เห็นทันที ก่อนเซิร์ฟเวอร์ตอบ — `change` = { frame?, badge?, theme? } (ของจากเซิร์ฟเวอร์ หรือ null = ถอด) */
export function showLook(change = {}) {
    if (!current) return null;
    changes += 1;
    const next = { ...current };
    if ('frame' in change) next.frame = normalizeArt(change.frame, 'frame');
    if ('badge' in change) next.badge = normalizeArt(change.badge, 'badge');
    if ('theme' in change) next.theme = normalizeTheme(change.theme);
    adopt(next);
    return next;
}

/** ถามเซิร์ฟเวอร์อีกครั้งว่าใส่อะไรอยู่ (หลังบันทึก) */
export async function refreshIdentity(fetcher) {
    const at = changes;
    const identity = await fetchIdentity(fetcher);
    if (identity && at === changes) adopt(identity);
    return current;
}

/** ตัวตนของนักเรียน: ที่รู้แล้ว หรือคำขอที่กำลังเดินอยู่ หรือถามใหม่ (null = ไม่ได้คำตอบ) */
export async function identityOnce(fetcher) {
    if (!current && inflight) await inflight;
    return current || refreshIdentity(fetcher);
}

/** เรียกครั้งเดียวต่อหน้า: โหลดตัวตนแล้ววาด (แถบหัวอยู่นอก Barba จึงไม่ต้องโหลดซ้ำเมื่อเปลี่ยนหน้า) */
export function initIdentity(options) {
    if (started) return Promise.resolve(null);
    started = true;
    inflight = firstIdentity(options).finally(() => { inflight = null; });
    return inflight;
}

async function firstIdentity({ fetcher, root } = {}) {
    let useFetcher = fetcher;
    if (!useFetcher) {
        const mod = await import('./api-client.js');
        useFetcher = mod.apiFetch;
    }
    const at = changes;
    const identity = await fetchIdentity(useFetcher);
    if (!identity) {
        // โหลดไม่ได้: ไม่ทิ้งให้เป็น skeleton ค้าง
        (root || document).querySelectorAll('img[data-hf-avatar]').forEach((img) => setAvatar(img, NEUTRAL_AVATAR));
        started = false;
        return null;
    }
    if (at === changes) adopt(identity, root);
    setTimeout(() => { try { showPlanBadge(identity); } catch (_) { /* เพียงลูกเล่น */ } }, BADGE_START_DELAY_MS);
    return identity;
}

if (typeof window !== 'undefined') window.StudyIdentity = { applyIdentity, initIdentity, planTierOf };
