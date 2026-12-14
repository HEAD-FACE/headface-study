# HEADFACE Study — คลิปสอน (Shorts + คลิปยาว)

เอกสารนี้อธิบายระบบคลิปสอนทั้งหมด: วิธีเพิ่มคลิปผ่าน **Admin API** (ยังไม่มีหน้าจอ Admin — ทำเฉพาะ API + เอกสารตามที่ตกลง),
API ฝั่งผู้เรียน กฎโควตา/ดูจบ/EXP และหน้าเว็บที่เกี่ยวข้อง

| | |
|---|---|
| Backend | `src/study/videoService.js`, `src/study/b2Media.js` (ลิงก์มีลายเซ็นของ B2), เส้นทางใน `src/study/routes.js`, migration `0049_study_videos.sql`, เทสต์ `test/study-videos-test.js`, สคริปต์แปลง+อัปโหลด `scripts/study-video/publish.mjs` |
| Frontend | `videos.html` + `js/study-videos.js` (หน้ารวม), `shorts.html` + `js/study-shorts.js` (ฟีด Shorts), `watch.html` + `js/study-watch.js` (คลิปยาว), `js/video-player.js` (เลือกเครื่องเล่นตามที่เก็บคลิป), `js/yt-player.js`, `js/video-tracker.js`, `css/videos.css`, เทสต์ `test/study-videos.test.mjs` |
| สถานะ | **Preview**: migration 0049 + Worker ขึ้นแล้ว (2026-11-27), หน้าเว็บอยู่บน `test` · รองรับ Backblaze B2 แล้วในโค้ด (2026-12-12) รอเจ้าของสร้าง bucket + ใส่ key (ข้อ 1.2) · **Production: ยังไม่ขึ้น** |

---

## 1. ที่เก็บคลิป

**การตัดสินใจ (เจ้าของระบบ, 2026-12-12): เก็บคลิปที่ Backblaze B2** (Cloudflare Stream เกินงบตอนนี้) — คลิปบน YouTube ยังเล่นได้ แต่ไม่ควรใช้กับระบบ EXP/โควตา (ข้อ 1.3)

### 1.1 Backblaze B2 ทำงานอย่างไร

- bucket เป็น **Private**: ไม่มีใครเปิดไฟล์ได้ถ้าไม่มีลิงก์ที่ Worker ลงลายเซ็นให้ (AWS SigV4 presigned URL ผ่าน S3-compatible API ของ B2 — [เอกสาร B2](https://www.backblaze.com/docs/cloud-storage-s3-compatible-api))
- โครงไฟล์ใน bucket: `video/<ref>.mp4` (คลิป) และ `poster/<ref>.jpg` (ภาพปก) — `<ref>` เช่น `sci/chem-reaction-1` คือค่าที่ใส่ในช่อง `b2` ของคลิป
- ลิงก์คลิปได้จาก `POST /videos/:id/play` เท่านั้น (หลังตรวจโควตา) อายุ 3 ชั่วโมง + 2 เท่าของความยาวคลิป · ลิงก์ภาพปกอยู่ในการ์ด อายุ 3 วัน (ลงลายเซ็นรายวัน → ที่อยู่เดิมทั้งวัน เบราว์เซอร์เก็บแคชได้)
- Worker ลงลายเซ็นเอง ไม่เรียก API ของ Backblaze → ไม่เพิ่มเวลารอ ไม่เสียค่า API
- เครื่องเล่นเป็น `<video>` ของเบราว์เซอร์ (`js/video-player.js`): MP4 H.264/AAC แบบ faststart เล่นได้ทุกเบราว์เซอร์/iOS/Android เลื่อนตำแหน่งได้ด้วย HTTP range ไม่มีอะไรของบริษัทอื่นทับ → EXP / โควตา / หน้า Shorts ใช้ได้ตามกติกาของเรา
- **ส่งจาก B2 ตรง ไม่ผ่าน Cloudflare CDN** โดยตั้งใจ: เงื่อนไขของ Cloudflare ให้ปิด/จำกัดการใช้ CDN ที่ส่งวิดีโอโดยไม่ได้ซื้อบริการที่เสียเงิน ([Service-Specific Terms](https://www.cloudflare.com/service-specific-terms-application-services/)) — เสี่ยงทั้งโดเมน headface.app
- ค่าใช้จ่าย ([หน้าราคา B2](https://www.backblaze.com/cloud-storage/pricing), ตรวจ 2026-12-12): พื้นที่ $6.95/TB/เดือน · ส่งข้อมูลฟรีไม่เกิน 3 เท่าของพื้นที่เฉลี่ยต่อเดือน เกินคิด $0.01/GB (≈ $10/TB) · คลิป 720p ประมาณ 10–15 MB ต่อนาทีที่ดู
- ข้อจำกัด: B2 ไม่มีศูนย์ข้อมูลในเอเชีย (ไฟล์มาจาก US/EU) เริ่มเล่นช้ากว่า CDN เล็กน้อย · ไม่มีการปรับความชัดตามความเร็วเน็ต (ไฟล์เดียว 720p) · เปิดลิงก์ที่ได้จาก `/play` ดูนอกแอปได้จนลิงก์หมดอายุ

### 1.2 ตั้งค่าครั้งแรก (เจ้าของระบบ)

1. Backblaze → **Buckets → Create a Bucket**: ชื่อเช่น `headface-study-videos`, **Files in Bucket: Private**, Default Encryption ตามสะดวก, Object Lock ปิด — จดค่า **Endpoint** (เช่น `s3.us-west-004.backblazeb2.com`)
2. **Application Keys → Add a New Application Key** สองอัน (จำกัดเฉพาะ bucket นี้):
   - `study-worker-read` — Type of Access: **Read Only** → ให้ Worker (ใส่เป็น secret ด้านล่าง)
   - `study-upload` — **Read and Write** → ใช้บนเครื่องที่อัปโหลด (ไฟล์ `.env.b2`) ไม่ต้องให้ Worker
   - หน้าเว็บของ Backblaze แสดง applicationKey **ครั้งเดียว** ให้จดไว้
3. Worker (Backend, โฟลเดอร์ `headface-backend`):
   - ใส่ `B2_S3_ENDPOINT` และ `B2_BUCKET` ใน `vars` ของ `wrangler.jsonc` (ไม่ใช่ความลับ; Preview ใน `previews.vars`)
   - ความลับ: `npx wrangler preview secret put B2_KEY_ID --name test` และ `npx wrangler preview secret put B2_APP_KEY --name test` (Production: `npx wrangler secret put …` เมื่อเจ้าของสั่ง)
   - ยังไม่ตั้ง = คลิปบน B2 ไม่มีภาพปก และกดเล่นได้ `503 VIDEO_STORAGE_NOT_READY` (ไม่นับโควตา)

### 1.3 เพิ่มคลิป: แปลงไฟล์ + อัปโหลด

ในโฟลเดอร์ `headface-backend` บนเครื่องที่มีไฟล์คลิปและ **ffmpeg** (macOS: `brew install ffmpeg`, Windows: `winget install ffmpeg`):

```bash
# ไฟล์ .env.b2 (อยู่ใน .gitignore ห้าม commit)
B2_S3_ENDPOINT=s3.us-west-004.backblazeb2.com
B2_BUCKET=headface-study-videos
B2_KEY_ID=<keyID ของ study-upload>
B2_APP_KEY=<applicationKey ของ study-upload>
```

```bash
node scripts/study-video/publish.mjs ~/Videos/chem-1.mov --kind long --ref sci/chem-reaction-1
```

สคริปต์จะ: อ่านความยาว/ขนาด → แปลงเป็น MP4 H.264 High + AAC 96k, ด้านสั้นไม่เกิน 720 (แนวนอน 1280×720, Shorts แนวตั้ง 720×1280), CRF 23 จำกัด 2.5 Mbps, faststart → ทำภาพปก (เฟรมที่ 10% ของคลิป ไม่เกินวินาทีที่ 5) → อัปโหลด `video/<ref>.mp4` + `poster/<ref>.jpg` → พิมพ์ `{ kind, b2, durationSec }` ให้ใส่ใน Admin API (ข้อ 3)
- `--dry-run` แปลงอย่างเดียว ไม่อัปโหลด (เก็บไฟล์ไว้ที่ `video-out/`) · `--keep <โฟลเดอร์>` เก็บไฟล์ที่แปลงแล้วด้วย · `--crf 26` ไฟล์เล็กลง · `--height 480` ประหยัดเน็ต
- Shorts ยาวได้ไม่เกิน 180 วินาที (สคริปต์ตรวจให้) · ไฟล์ต่อชิ้นไม่เกิน 5 GB (คลิป 6 ชั่วโมงที่ 720p ประมาณ 3–4 GB)
- อัปโหลดชื่อ (`--ref`) เดิมซ้ำ = แทนไฟล์เดิม (แก้คลิปได้โดยไม่ต้องแก้ข้อมูลในระบบ — อย่าลืมแก้ `durationSec` ถ้าความยาวเปลี่ยน)

### 1.4 YouTube (แบบเดิม — ไม่แนะนำแล้ว)

ตรวจนโยบายฉบับจริงแล้ว (2026-11-25) ขัดกับระบบ 3 เรื่อง: ห้ามให้รางวัลแก่การดูคลิป ([Developer Policies](https://developers.google.com/youtube/terms/developer-policies) *Playback Integrity*) → EXP ขัด · ห้ามกั้นการดูด้วยเงื่อนไขอื่นนอกจากกดเล่น → โควตารายวันน่าจะขัด · ห้ามวางสิ่งใดทับตัวเล่น ([Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality)) → หน้า Shorts ขัด
ระบบยังเล่นคลิป YouTube ได้ (ช่อง `youtube`) แต่คลิปใหม่ให้ใช้ `b2` และย้ายคลิปเดิมได้ด้วย `PUT … { "b2": "<ref>" }` (สถานะคงเดิม)

---

## 2. ภาพรวม

- คลิปมี 2 ชนิด: **`short`** (ไม่เกิน 180 วินาที, ฟีดเต็มจอปัดขึ้นลง) และ **`long`** (ไม่เกิน 6 ชั่วโมง, หน้าดูพร้อมรายละเอียด)
- คลิป 1 คลิปเป็นของ **1 วิชา** (`subjectId`) ผูกกับบทเรียนได้ (`lessonNo`) — ปุ่ม "ไปเรียนบทที่ n" จะลิงก์ไป `lesson.html?s=<วิชา>&l=<n>`
- สถานะเหมือนเนื้อหาอื่น: `draft → in_review → published` (ผู้เรียนเห็นเฉพาะ `published`) และ `archived` แทนการลบ
- ทางเข้าของผู้เรียน: แท็บ **"คลิป"** ที่แถบล่าง (ช่องที่ 4) และการ์ด **"คลิปสอนวิชานี้"** ในหน้ารายวิชา (แสดงเมื่อวิชานั้นมีคลิปที่เผยแพร่แล้ว)

---

## 3. Admin API (เพิ่ม/แก้/เผยแพร่คลิป)

- **สิทธิ์**: ผู้ดูแล (`role = admin`) ที่ล็อกอินด้วย cookie เซสชัน คำขอที่ไม่ใช่ GET ต้องมีหัว `X-CSRF-Token` (ค่าจากคุกกี้ `hf_csrf` บน Production / **`hf_csrf_beta` บน Preview**) และส่ง `credentials: 'include'` — เหมือน [study-admin-api.md](study-admin-api.md)
- **แต่ละสภาพแวดล้อมแยกกันทั้งหมด** (บัญชี เซสชัน ข้อมูล): Preview = ล็อกอินที่ `beta.headface.app` แล้วเรียกจาก `beta-admin.headface.app` (API อนุญาตเฉพาะ origin นี้) · Production = `admin.headface.app` — ล็อกอิน Production ไว้ใช้กับ Preview ไม่ได้
- **วิชาต้องมีอยู่แล้ว** (เริ่มวิชาแล้ว) ไม่อย่างนั้นได้ 404 — ดู `POST /admin/subjects/:id/start` ใน study-admin-api.md
- ฐาน URL: `https://<api>/api/study/admin`

| วิธี | เส้นทาง | ทำอะไร |
|---|---|---|
| GET | `/subjects/:subjectId/videos?kind=short\|long&includeArchived=1` | รายการคลิปของวิชา (ไม่รวม archived ถ้าไม่ขอ) + จำนวนแยกสถานะ |
| POST | `/subjects/:subjectId/videos` | สร้างคลิปใหม่ — **เป็นฉบับร่าง (`draft`) เสมอ** ตอบ 201 |
| GET | `/subjects/:subjectId/videos/:id` | คลิปเดียว + สถิติ `{ viewers, finished }` |
| PUT | `/subjects/:subjectId/videos/:id` | แก้เฉพาะช่องที่ส่งมา — **สถานะไม่เปลี่ยน** (คลิปที่เผยแพร่แล้วยังเผยแพร่อยู่) |
| POST | `/subjects/:subjectId/videos/:id/status` body `{ "to": "in_review" }` | เปลี่ยนสถานะ |
| DELETE | `/subjects/:subjectId/videos/:id` | = เปลี่ยนเป็น `archived` (ไม่ลบจริง ข้อมูลการดู/EXP ที่จ่ายไปแล้วยังอยู่) |

### 3.1 ช่องข้อมูล

| ช่อง | ต้องมีตอนสร้าง | กติกา |
|---|---|---|
| `id` | ไม่ | a-z 0-9 และ `-` ยาว 2–60 ตัว ไม่ใส่ = สร้างให้ `<subjectId>-v-xxxxxxxx` · ซ้ำ = 409 `ALREADY_EXISTS` · แก้ภายหลังไม่ได้ |
| `kind` | ✔ | `"short"` หรือ `"long"` |
| `title` | ✔ | 1–200 ตัวอักษร |
| `b2` | ✔ (หรือ `youtube`) | ชื่อคลิปใน Backblaze ตามที่สคริปต์อัปโหลดพิมพ์ให้ เช่น `sci/chem-reaction-1` (a-z 0-9 - _ คั่นด้วย / ไม่เกิน 4 ชั้น; ใส่ `video/….mp4` มาก็ได้ Backend ตัดให้) — ใส่ได้อย่างใดอย่างหนึ่งกับ `youtube` |
| `youtube` | ✔ (หรือ `b2`) | ลิงก์ YouTube แบบไหนก็ได้ (`watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`, `/live/`, youtube-nocookie) หรือรหัสคลิป 11 ตัว — Backend แยกรหัสให้เอง |
| `durationSec` | ✔ | ความยาวคลิปเป็นวินาที (จำนวนเต็ม) Shorts 1–180, คลิปยาว 1–21600 · **ต้องตรงกับความยาวจริง** เพราะใช้ตัดสิน "ดูจบ" (Backend ไม่ได้ถาม YouTube) |
| `exp` | ไม่ (0) | EXP ที่ได้เมื่อดูจบครั้งแรก 0–1000 (0 = ไม่มีรางวัล) |
| `lessonNo` | ไม่ | เลขบท 1–9999 หรือ `null` |
| `topic` | ไม่ | หัวข้อสั้น ๆ ไม่เกิน 80 ตัว |
| `description` | ไม่ | ไม่เกิน 2000 ตัว (ขึ้นบรรทัดใหม่ได้) |
| `sortNo` | ไม่ (0) | ลำดับในหน้าวิชา (น้อยมาก่อน) 0–100000 · หน้ารวมทุกวิชาเรียงคลิปใหม่สุดก่อน |
| `thumbnailUrl` | ไม่ | รูปปกของเอง (`https://` เท่านั้น ≤ 500 ตัว) ไม่ใส่ = คลิป B2 ใช้ `poster/<ref>.jpg` ที่สคริปต์ทำให้ / คลิป YouTube ใช้รูปของ YouTube |

ช่องผิด → **422 `IMPORT_INVALID`** พร้อม `errors: [{ path, code, message }]` (ข้อความภาษาไทย แสดงใต้ช่องได้เลย) รหัส: `INVALID_ID`, `INVALID_KIND`, `INVALID_TITLE`, `INVALID_B2`, `INVALID_SOURCE` (ใส่ทั้ง b2 และ youtube), `INVALID_YOUTUBE`, `INVALID_DURATION`, `INVALID_EXP`, `INVALID_LESSON_NO`, `INVALID_TOPIC`, `INVALID_DESCRIPTION`, `INVALID_SORT_NO`, `INVALID_URL`

### 3.2 ขั้นสถานะ

```
draft ──► in_review ──► published
  ▲  ◄──────┘  ▲            │
  │            └─(กลับ draft)┘
  └──── archived ◄── (ทุกสถานะ)
```

`draft → in_review | archived` · `in_review → draft | published | archived` · `published → draft | archived` · `archived → draft`
ขั้นที่ไม่อนุญาต → 409 `INVALID_TRANSITION` (`details: { from, to }`) · ข้อมูลคลิปไม่ครบตอนเผยแพร่ → 409 `PUBLISH_BLOCKED`

### 3.3 ตัวอย่าง (เปิด DevTools ของหน้า `beta-admin.headface.app` ที่ล็อกอินแล้ว)

```js
const API = 'https://test.beta-api.headface.app/api/study/admin'; // Preview (Production: https://api.headface.app/...)
const CSRF_COOKIE = 'hf_csrf_beta';                               // Preview (Production: 'hf_csrf')
const csrf = decodeURIComponent((document.cookie.match(new RegExp('(?:^|; )' + CSRF_COOKIE + '=([^;]+)')) || [])[1] || '');
const call = (method, path, body) => fetch(API + path, {
  method, credentials: 'include',
  headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
  body: body ? JSON.stringify(body) : undefined
}).then((r) => r.json());

// คำตอบเป็น { success: true, ...ข้อมูล } (ไม่มีชั้น data) ล้มเหลว = { success: false, error, message, errors? }
// 1) สร้างคลิปยาว (เข้าเป็นฉบับร่าง) → { success, saved, created, video }
const created = await call('POST', '/subjects/sci/videos', {
  kind: 'long',
  title: 'ปฏิกิริยาเคมีในชีวิตประจำวัน',
  b2: 'sci/chem-reaction-1', // จากสคริปต์อัปโหลด (ข้อ 1.3)
  durationSec: 754,          // 12:34 — ใช้ค่าที่สคริปต์พิมพ์ให้
  exp: 20,
  lessonNo: 1,
  topic: 'ปฏิกิริยาเคมี',
  description: 'สรุปบทที่ 1 ใน 12 นาที'
});
// 2) ส่งตรวจ แล้วเผยแพร่
await call('POST', `/subjects/sci/videos/${created.video.id}/status`, { to: 'in_review' });
await call('POST', `/subjects/sci/videos/${created.video.id}/status`, { to: 'published' });

// Shorts: แบบเดียวกัน kind 'short' และ durationSec ≤ 180
await call('POST', '/subjects/sci/videos', { kind: 'short', title: 'ปฏิกิริยาคายความร้อนใน 60 วิ', youtube: 'https://www.youtube.com/shorts/XXXXXXXXXXX', durationSec: 58, exp: 3, lessonNo: 1 });

// แก้ EXP ของคลิปที่เผยแพร่แล้ว (สถานะคงเดิม)
await call('PUT', '/subjects/sci/videos/sci-v-1a2b3c4d', { exp: 30 });
```

> การแก้ `exp` มีผลกับคนที่ดูจบ **หลังจากนี้** เท่านั้น EXP ที่จ่ายไปแล้วไม่ถูกแก้ย้อนหลัง

### 3.4 คำตอบของคลิป (ฝั่ง Admin)

```json
{ "id": "sci-v-1a2b3c4d", "subjectId": "sci", "kind": "long", "title": "…", "description": "…",
  "source": "youtube", "youtubeId": "XXXXXXXXXXX", "thumbnailUrl": null,
  "thumbnailShown": "https://i.ytimg.com/vi/XXXXXXXXXXX/hqdefault.jpg",
  "durationSec": 754, "exp": 20, "lessonNo": 1, "topic": "…", "sortNo": 0,
  "status": "published", "publishedAt": 1795600000000, "createdAt": 1795500000000, "updatedAt": 1795600000000 }
```

---

## 4. API ฝั่งผู้เรียน (`/api/study`, ต้องล็อกอิน)

| วิธี | เส้นทาง | ใช้ทำอะไร | นับโควตา |
|---|---|---|---|
| GET | `/videos?subject=&kind=short\|long&offset=&limit=` | รายการคลิปที่เผยแพร่ (`limit` ค่าเริ่ม 24 สูงสุด 50) + `subjects` ที่มีคลิป + `quota` ของวันนี้ | ไม่ |
| GET | `/videos/:id` | คลิปเดียว (ไม่มีรหัส YouTube) + `quota` | ไม่ |
| POST | `/videos/:id/play` | เริ่มเล่น: ตรวจสิทธิ์รายวัน แล้วได้ `source: { type: 'youtube', id }` + `resumeAt` | **นับ** (คลิปละครั้งต่อวัน) |
| PUT | `/videos/:id/progress` body `{ position, ended? }` | รายงานตำแหน่งที่ดูถึง Backend ตัดสินว่าดูจบหรือยัง | ไม่ |

การ์ดคลิป (`videos[]`, `video`):
```json
{ "id": "sci-v-1a2b3c4d", "subjectId": "sci", "subject": { "id": "sci", "title": "วิทยาศาสตร์", "emoji": "🔬", "hue": "emerald" },
  "kind": "long", "title": "…", "description": "…", "durationSec": 754, "exp": 20, "expEarned": null,
  "lessonNo": 1, "topic": "…", "thumbnailUrl": "https://i.ytimg.com/…", "publishedAt": 1795600000000,
  "progress": { "positionSec": 120, "watchedSec": 118, "pct": 15, "completed": false, "completedAt": null } }
```
`quota`: `{ short: { allowed, limit, used, left }, long: { … }, period: 'daily' }` — `limit: null` = ไม่จำกัด (PLUS/MAX)

`/play` ตอบ `{ video, source, resumeAt, counted, quota }` — `source` = `{ type: 'b2', url, posterUrl }` (ลิงก์ MP4 มีลายเซ็น หมดอายุเอง) หรือ `{ type: 'youtube', id }` · คลิป B2 ขณะที่ Worker ยังไม่ได้ตั้งค่า B2 → `503 VIDEO_STORAGE_NOT_READY` (ไม่นับโควตา) · `/progress` ตอบ `{ progress, completedNow, reward }` โดย `reward = { exp, totals, levelUp }` เฉพาะคำขอที่จ่าย EXP

ข้อผิดพลาด: 429 `FEATURE_QUOTA_EXCEEDED` (`details: { usage, limit, period, kind }`) · 403 `FEATURE_FORBIDDEN` (แพลนปิดฟีเจอร์นี้) · 409 `VIDEO_NOT_STARTED` (รายงานก่อน `/play`) · 400 `BAD_REQUEST` (ตำแหน่งเกินความยาวคลิป +30 วินาที) · 404 `NOT_FOUND` (ไม่มี/ยังไม่เผยแพร่) · 503 `STUDY_NOT_READY` (ยังไม่รัน migration 0049)

`GET /subjects/:id` มีช่อง `videos: { short, long }` (จำนวนคลิปที่เผยแพร่ของวิชา, `null` ถ้ายังไม่รัน 0049) ใช้แสดงการ์ด "คลิปสอนวิชานี้"

---

## 5. กติกา

### 5.1 โควตารายวัน (แผน FREE)
- **FREE: Shorts 10 คลิป + คลิปยาว 5 คลิป ต่อวัน** · PLUS / MAX ไม่จำกัด — ค่าอยู่ในตาราง `plan_features` (`study.video_short`, `study.video_long`) เปลี่ยนได้โดยไม่ต้องแก้โค้ด (migration 0049 ไม่ทับค่าที่แอดมินเปลี่ยนไว้)
- นับตอน `POST /play` เท่านั้น **คลิปเดิมในวันเดียวกันนับครั้งเดียว** (ดูซ้ำ/กลับมาดูต่อได้ไม่เสียเพิ่ม) วันตัดตามเวลาไทย (เที่ยงคืน)
- เปิดหน้า `watch.html` ยังไม่นับ — นับเมื่อกดเล่น · ฟีด Shorts นับเมื่อคลิปค้างกลางจอ ≥ 0.45 วินาที (ปัดผ่านเร็ว ๆ ไม่เสีย)
- ครบแล้วแสดงการ์ด "วันนี้ดูครบ … แล้ว" พร้อมปุ่มดูแพลน

### 5.2 ดูจบ (Backend ตัดสิน)
- หน้าเว็บรายงานตำแหน่ง: Shorts ทุก 3 วินาที คลิปยาวทุก 10 วินาที + ตอนหยุด/จบ/ปิดหน้า (`keepalive`)
- เครดิตต่อรายงาน = ระยะที่เดินหน้า แต่ **ไม่เกินเวลาจริงที่ผ่านไป × 2 + 3 วินาที** (กรอข้าม = ไม่ได้เครดิต)
- **ดูจบ = เครดิตรวม ≥ 90% ของความยาว และตำแหน่งถึง 5 วินาทีสุดท้าย** (หรือ `ended`) — ใช้กฎเดียวกันทั้ง Shorts และคลิปยาว
- **EXP จ่ายครั้งเดียว** ตอนดูจบครั้งแรก (ตาราง `study_video_rewards` UNIQUE ผู้เรียน+คลิป) รวมเข้า EXP รวม/เลเวลแล้ว · ดูการ์ดจะเห็น "ได้ n EXP แล้ว"
- การดูคลิปไม่นับเป็น Streak (เรียนต่อเนื่อง)

### 5.3 ดูต่อจากเดิม
`resumeAt` = ตำแหน่งที่ค้าง ยกเว้นดูจบไปแล้วหรือค้างอยู่ใน 10 วินาทีสุดท้าย → เริ่มจาก 0

---

## 6. หน้าเว็บ

| หน้า | ชนิด | สิ่งที่ทำ |
|---|---|---|
| `videos.html[?s=วิชา]` | Barba (namespace `videos`) | ชิปเลือกวิชา · บรรทัด "วันนี้ดูได้อีก" (FREE) · แถว Shorts · รายการคลิปยาว + "ดูคลิปเพิ่ม" |
| `shorts.html[?s=วิชา][&v=คลิป]` | หน้าเต็มจอ (พื้นมืดเสมอ, ไม่มีแถบล่าง) | ปัดทีละคลิป เล่นอัตโนมัติแบบปิดเสียง แตะเพื่อเปิดเสียง/หยุด จบแล้วเลื่อนไปคลิปถัดไป เล่นทีละคลิปเดียว |
| `watch.html?v=คลิป` | หน้ากลุ่มเรียน (แถบหัวลอย) | ภาพปก + ปุ่มเล่น (ยังไม่โหลด YouTube) → เล่นต่อจากเดิม · สถานะ/EXP · ไปเรียนบทที่ n · คลิปอื่นในวิชา · ถ้าเป็น Short จะพาไป shorts.html |

ตัวเล่น: คลิป B2 = `<video>` (playsinline, ไม่มีปุ่มดาวน์โหลด, ความเร็วสูงสุด 2 เท่า = เท่าที่ Backend ให้เครดิต) · คลิป YouTube = `youtube-nocookie.com`, `rel=0` (ไม่แนะนำคลิปช่องอื่น), `playsinline=1` (iOS), `iv_load_policy=3` · ระหว่างโหลดแสดงโครงเปล่าเท่านั้น ไม่มีข้อมูลตัวอย่าง

---

## 7. ยังไม่ได้ทำ / ยังไม่ได้ตรวจ

- หน้าจอ Admin (ตกลงให้ทำแค่ API + เอกสาร) — สเปกระบบอัปโหลดจากหน้า Admin (แปลงไฟล์ในเบราว์เซอร์ + ส่งตรงไป B2) อยู่ที่ [study-video-upload-admin.md](study-video-upload-admin.md) ยังไม่ได้ทำทั้ง Backend และหน้าจอ
- สร้าง bucket + key ของ Backblaze และใส่ค่าใน Worker (ข้อ 1.2) — โค้ดพร้อมแล้ว ยังไม่ได้ลองกับ bucket จริง
- ทดสอบแล้ว: ลายเซ็นตรงกับตัวอย่างในเอกสาร AWS · เทสต์ Backend (อัปโหลดจำลอง, 503 เมื่อยังไม่ตั้งค่า, ไม่มีลิงก์คลิปก่อน /play) · สคริปต์แปลงไฟล์จริงด้วย ffmpeg (1080p → 1280×720, แนวตั้ง → 720×1280, faststart) · เล่น MP4 ที่แปลงแล้วใน Chromium ทั้งหน้าคลิปยาว (ดูต่อจากที่ค้าง) และ Shorts (ปิดเสียงอัตโนมัติ) โดยจำลอง API/bucket
- ยังไม่ได้ลองกับบัญชีจริงบน Preview และ YouTube แบบเดิมทดสอบแล้วที่ 375px / 320px และ dark mode
- ยังไม่ได้ลองบนมือถือจริง (การปัด, เสียงเปิดอัตโนมัติบน iOS)
