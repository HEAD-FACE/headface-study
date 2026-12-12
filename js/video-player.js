/**
 * js/video-player.js — เครื่องเล่นคลิปสอน: เลือกตามที่เก็บคลิปที่ Backend ส่งมาใน POST /videos/:id/play (`source`)
 *
 *   source.type 'b2'      → คลิปใน Backblaze B2 (bucket ส่วนตัว): เล่นด้วย <video> ของเบราว์เซอร์จากลิงก์ที่ Worker ลงลายเซ็นให้
 *                           (หมดอายุภายในไม่กี่ชั่วโมง) ไฟล์เป็น MP4 H.264/AAC แบบ faststart เล่นได้ทุกเบราว์เซอร์/มือถือ ไม่มีโฆษณา
 *                           ไม่มีอะไรของบริษัทอื่นทับ จึงใช้ EXP / โควตารายวัน / หน้า Shorts ได้ตามกติกาของเราเอง
 *   source.type 'youtube' → YouTube IFrame Player (js/yt-player.js) แบบเดิม
 *
 * ทั้งสองแบบมีคำสั่งชุดเดียวกัน (แบบของ YouTube): getCurrentTime / getDuration / getPlayerState / playVideo / pauseVideo /
 * mute / unMute / seekTo / destroy และแจ้งสถานะผ่าน onState ด้วยรหัสเดียวกัน (PLAYER_STATE = YT_STATE)
 * หน้า Shorts / คลิปยาว และตัวรายงานความคืบหน้า (js/video-tracker.js) จึงไม่ต้องรู้ว่าคลิปอยู่ที่ไหน
 */
import { createPlayer as createYouTubePlayer, youtubeErrorText, YT_STATE } from './yt-player.js';

export const PLAYER_STATE = YT_STATE;

/** ข้อความภาษาไทยของ MediaError.code (1 ยกเลิก, 2 เครือข่าย, 3 ถอดรหัส, 4 เปิดไฟล์ไม่ได้ เช่น ลิงก์หมดอายุ) */
export function html5ErrorText(code) {
    switch (Number(code)) {
        case 2: return 'การเชื่อมต่อขาดระหว่างเล่น ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่';
        case 3: return 'เครื่องนี้เล่นไฟล์คลิปนี้ไม่ได้';
        case 4: return 'เปิดไฟล์คลิปไม่ได้ (ลิงก์อาจหมดอายุ) ลองใหม่อีกครั้ง';
        default: return 'เล่นคลิปนี้ไม่ได้ในตอนนี้';
    }
}

/** ข้อความผิดพลาดตามชนิดที่เก็บคลิป */
export const playerErrorText = (source, code) => (source && source.type === 'b2' ? html5ErrorText(code) : youtubeErrorText(code));

const HTTPS_RE = /^https:\/\/[^\s"'<>\\]+$/i;

/**
 * เครื่องเล่น <video> แทนที่ element `el` (คง id/class เดิม เพื่อให้ CSS ของหน้าใช้ได้เหมือน iframe ของ YouTube)
 * คืน Promise ของตัวเครื่องเล่นเมื่ออ่านข้อมูลคลิปได้ (loadedmetadata)
 * @param {HTMLElement} el
 * @param {{ url: string, poster?: string, start?: number, autoplay?: boolean, mute?: boolean, controls?: boolean,
 *           onState?: (state: number) => void, onError?: (code: number) => void }} options
 */
export function createHtml5Player(el, { url, poster = '', start = 0, autoplay = false, mute = false, controls = true, onState, onError } = {}, { doc = document } = {}) {
    if (!HTTPS_RE.test(String(url || ''))) return Promise.reject(new Error('BAD_VIDEO_URL'));
    const v = doc.createElement('video');
    if (el.id) v.id = el.id;
    v.className = `${el.className || ''} vp-video`.trim();
    v.setAttribute('playsinline', '');
    v.playsInline = true;
    v.preload = 'metadata';
    v.controls = !!controls;
    v.setAttribute('controlslist', 'nodownload'); // ความเร็วสูงสุดของเบราว์เซอร์ = 2 เท่า เท่ากับที่ Backend ให้เครดิต
    v.disablePictureInPicture = true;
    v.muted = !!mute;
    if (mute) v.setAttribute('muted', '');
    if (poster && HTTPS_RE.test(poster)) v.poster = poster;

    let state = YT_STATE.UNSTARTED;
    const set = (s) => {
        if (state === s) return;
        state = s;
        if (typeof onState === 'function') onState(s);
    };
    v.addEventListener('playing', () => set(YT_STATE.PLAYING));
    v.addEventListener('pause', () => { if (!v.ended) set(YT_STATE.PAUSED); });
    v.addEventListener('ended', () => set(YT_STATE.ENDED));
    v.addEventListener('waiting', () => { if (state === YT_STATE.PLAYING) set(YT_STATE.BUFFERING); });

    const tryPlay = () => {
        try {
            const p = v.play();
            // เล่นเองถูกบล็อก (มือถือ/ไม่มีการแตะ): คงหยุดไว้ ผู้ใช้กดปุ่มเล่นของเครื่องเล่น หรือแตะจอใน Shorts
            if (p && typeof p.catch === 'function') p.catch(() => { if (state === YT_STATE.UNSTARTED) set(YT_STATE.PAUSED); });
        } catch (_) { /* */ }
    };

    const player = {
        element: v,
        getCurrentTime: () => Number(v.currentTime) || 0,
        getDuration: () => (Number.isFinite(v.duration) ? v.duration : 0),
        getPlayerState: () => state,
        playVideo: tryPlay,
        pauseVideo: () => { try { v.pause(); } catch (_) { /* */ } },
        mute: () => { v.muted = true; },
        unMute: () => { v.muted = false; v.removeAttribute('muted'); },
        seekTo: (sec) => { v.currentTime = Math.max(0, Number(sec) || 0); },
        destroy: () => {
            try { v.pause(); } catch (_) { /* */ }
            v.removeAttribute('src');
            try { v.load(); } catch (_) { /* */ }
            v.remove();
        }
    };

    return new Promise((resolve, reject) => {
        let settled = false;
        v.addEventListener('error', () => {
            const code = v.error ? v.error.code : 0;
            if (typeof onError === 'function') onError(code);
            if (!settled) { settled = true; reject(new Error(`VIDEO_ERROR_${code}`)); }
        });
        v.addEventListener('loadedmetadata', () => {
            const s = Math.max(0, Math.floor(Number(start) || 0));
            if (s > 0 && (!Number.isFinite(v.duration) || s < v.duration - 1)) {
                try { v.currentTime = s; } catch (_) { /* */ }
            }
            if (!settled) { settled = true; resolve(player); }
            if (autoplay) tryPlay();
        }, { once: true });
        v.src = url;
        el.replaceWith(v);
    });
}

/**
 * สร้างเครื่องเล่นตามที่เก็บคลิป
 * @param {HTMLElement} el
 * @param {{ source: { type: 'b2', url: string, posterUrl?: string } | { type: 'youtube', id: string }, start?: number, autoplay?: boolean,
 *           mute?: boolean, controls?: boolean, onState?: Function, onError?: Function }} options
 */
export function createPlayer(el, { source, ...opts } = {}, env = {}) {
    if (source && source.type === 'b2') return createHtml5Player(el, { ...opts, url: source.url, poster: source.posterUrl || '' }, env);
    return createYouTubePlayer(el, { ...opts, videoId: source && source.id }, env);
}
