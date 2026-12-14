# HEADFACE Study — ระบบอัปโหลดคลิปสอนจากหน้า Admin (สเปกสำหรับ AI agent)

สถานะ: **สเปก ยังไม่ได้ทำ** (เขียน 2026-12-14) · เอกสารที่เกี่ยวข้อง: [study-videos.md](study-videos.md) (ระบบคลิปทั้งหมด + Admin API ของคลิป), [study-admin-api.md](study-admin-api.md) (พื้นฐาน Admin API: สิทธิ์ CSRF รูปคำตอบ)

**เป้าหมาย:** แอดมินเลือกไฟล์คลิปในหน้า Admin แล้วกดปุ่มเดียว ระบบแปลงไฟล์ ทำภาพปก อัปโหลดขึ้น Backblaze B2 และผูกกับคลิปให้เอง
ไม่ต้องรันสคริปต์ `scripts/study-video/publish.mjs` (สคริปต์ยังใช้ได้ เป็นทางสำรอง)

---

## 0. ข้อความสำหรับส่งให้ AI agent ฝั่ง Admin (คัดลอกไปวางได้)

> ทำหน้าจัดการคลิปสอนใน Admin frontend ของ HEADFACE (beta-admin.headface.app) ตามเอกสาร `docs/study-video-upload-admin.md`
> ใน repo `headface-study` — ทำเฉพาะ **ส่วน B (Admin frontend)**
> - **ห้ามแก้ repo `headface-backend`** — API ในส่วน A ทีม Study เป็นคนทำ ถ้า API ยังไม่มีหรือทำงานไม่ตรงสเปก ให้รายงาน อย่าเขียน Backend เอง
> - ห้ามใส่ key ของ Backblaze ใด ๆ ในโค้ดหน้าเว็บ หน้าเว็บได้แค่ลิงก์ชั่วคราวจาก API
> - ห้ามพิมพ์รหัสผ่าน/ล็อกอินแทนผู้ใช้
> - ทดสอบบน Preview (beta-admin.headface.app + https://test.beta-api.headface.app) เท่านั้น ห้ามแตะ Production จนกว่าเจ้าของสั่ง
> - เสร็จแล้วรายงานตามจริงว่าอะไรทดสอบแล้ว (เบราว์เซอร์/ระบบปฏิบัติการไหน ไฟล์ขนาดเท่าไร) อะไรยังไม่ได้ทดสอบ

---

## 1. ภาพรวม

```
แอดมินเลือกไฟล์ (หน้า Admin)
  │ 1. อ่านไฟล์ในเบราว์เซอร์: ความยาว ขนาดภาพ มีเสียงไหม
  │ 2. แปลงไฟล์ในเบราว์เซอร์ (Mediabunny + WebCodecs) → MP4 H.264/AAC 720p faststart
  │ 3. ทำภาพปก JPEG จากเฟรมในคลิป
  ▼
POST …/videos/:id/uploads ───────────► Worker (Study backend) เปิดการอัปโหลดแบบแบ่งส่วนที่ B2 → ได้ uploadId
  │ 4. ขอลิงก์ทีละชุด (…/parts) แล้ว PUT ทีละส่วน (64 MB) ตรงไป B2 ── ไม่ผ่าน Worker
  │ 5. PUT ภาพปกตรงไป B2
  ▼
POST …/uploads/:uploadId/complete ───► Worker รวมไฟล์ที่ B2 ตรวจขนาด ผูก b2 + durationSec ให้คลิป
  ▼
แอดมินกดดูตัวอย่าง → เผยแพร่ (ปุ่มเดิม: POST …/videos/:id/status)
```

### ทำไมออกแบบแบบนี้
- **แปลงไฟล์ในเบราว์เซอร์:** Cloudflare Worker รัน ffmpeg ไม่ได้ บริการแปลงไฟล์บนคลาวด์ต้องจ่ายเงิน (เจ้าของตัดสินแล้วว่ายังไม่จ่าย) แต่ Chrome/Edge บนคอมพิวเตอร์มีตัวเข้ารหัส H.264 ในเครื่อง (WebCodecs) ใช้ฟรีและมักเร็วด้วย GPU
- **ส่งไฟล์ตรงไป B2:** Worker รับไฟล์ใหญ่ไม่ได้ (เพดานขนาดคำขอของ Workers) และไม่ควรเปลืองเวลา CPU ของ Worker
- **แบ่งส่วน (multipart):** อัปโหลดชิ้นเดียวได้ไม่เกิน 5 GB และถ้าเน็ตหลุดต้องเริ่มใหม่ทั้งไฟล์ แบ่งส่วนแล้วส่งซ้ำเฉพาะส่วนที่พัง และอัปต่อหลังรีเฟรชหน้าได้
- **key อยู่ที่ Worker เท่านั้น:** หน้าเว็บได้แค่ลิงก์ที่ลงลายเซ็นแล้ว อายุสั้น และใช้กับไฟล์ที่ Worker กำหนดเท่านั้น

### แบ่งงาน
| ส่วน | ใครทำ | สถานะ |
|---|---|---|
| **A. Backend** (API อัปโหลด, `headface-backend/src/study/`) | ทีม Study | ยังไม่ทำ |
| **B. Admin frontend** (หน้าจัดการคลิป + อัปโหลด) | AI agent ฝั่ง Admin | ยังไม่ทำ |
| **C. ตั้งค่า Backblaze** (CORS, key สำหรับเขียน) | เจ้าของระบบ | ยังไม่ทำ |

ลำดับ: C กับ A ทำพร้อมกันได้ → B ทำได้เลยตามสัญญา API ในส่วน A แต่จะทดสอบจริงได้หลัง A ขึ้น Preview

---

## 2. ส่วน C — ตั้งค่า Backblaze (เจ้าของระบบ)

ต่อจากข้อ 1.2 ของ [study-videos.md](study-videos.md) (bucket แบบ Private + key อ่านอย่างเดียวของ Worker)

### C1. Application key สำหรับเขียน (ให้ Worker ใช้ตอนอัปโหลด)
- สร้าง key ใหม่ จำกัดเฉพาะ bucket นี้ สิทธิ์ **Read and Write**
- ใส่เป็น secret ของ Worker เอง (ห้ามวางในแชต/ไฟล์):
  ```
  npx wrangler preview secret put B2_UPLOAD_KEY_ID --name test
  npx wrangler preview secret put B2_UPLOAD_APP_KEY --name test
  ```
  (Production: `npx wrangler secret put …` เมื่อเจ้าของสั่งขึ้น Production)
- แยกจาก `B2_KEY_ID`/`B2_APP_KEY` (อ่านอย่างเดียว) ที่ใช้ตอนผู้เรียนดูคลิป: ทางของผู้เรียนจะไม่มีวันได้ key ที่เขียนได้

### C2. CORS ของ bucket (ให้หน้า Admin PUT ไฟล์ตรงได้)
หน้าเว็บของ Backblaze ตั้งได้แค่กฎแบบ "แชร์ให้ดาวน์โหลด" ต้องตั้งกฎเองด้วย B2 CLI (`pip install b2`, แล้ว `b2 account authorize` ด้วย key ที่มีสิทธิ์ `writeBuckets`):

```
b2 bucket update --cors-rules '[
  {
    "corsRuleName": "adminUpload",
    "allowedOrigins": ["https://beta-admin.headface.app", "https://admin.headface.app"],
    "allowedOperations": ["s3_put", "s3_head", "s3_get"],
    "allowedHeaders": ["content-type"],
    "exposeHeaders": ["etag"],
    "maxAgeSeconds": 3600
  }
]' <ชื่อ bucket>
```

- `exposeHeaders: etag` **จำเป็น**: หน้าเว็บต้องอ่าน `ETag` ของแต่ละส่วนไปส่งตอน complete
- `s3_get` ให้หน้า Admin เล่นคลิปตัวอย่างได้ ส่วน `<video>` ของผู้เรียนไม่ต้องใช้ CORS (ไม่ได้อ่านข้อมูลด้วย JavaScript)
- ถ้า bucket มีกฎ CORS ของ "B2 Native API" ค้างอยู่จากหน้าเว็บ อาจต้องปิดก่อน
- ชื่อช่องและคำสั่งข้างบนตรวจจาก B2 CLI 5.0.4 (`b2 bucket update --cors-rules`) และคู่มือของบริการอื่นที่ใช้ B2 — **ยังไม่ได้ตรวจกับหน้าเอกสาร CORS ของ Backblaze โดยตรง** (เข้าเว็บ backblaze.com จากเครื่องที่เขียนเอกสารไม่ได้) ให้เทียบกับ https://www.backblaze.com/docs/cloud-storage-cross-origin-resource-sharing-rules ก่อนใช้

### C3. (แนะนำ) ล้างการอัปโหลดที่ค้าง
ส่วนที่อัปไม่จบจะกินพื้นที่ (และเงิน) จนกว่าจะยกเลิก ตั้ง lifecycle rule ของ bucket ให้ยกเลิกการอัปโหลดแบบแบ่งส่วนที่ค้างเกิน 1 วัน (ช่อง `daysFromStartingToCancelingUnfinishedLargeFiles` — ตรวจชื่อช่องกับเอกสาร Backblaze ก่อน)

---

## 3. ส่วน A — Backend API (ทีม Study ทำ — Admin agent ห้ามแก้)

พื้นฐานเหมือน Admin API อื่น ([study-admin-api.md ข้อ 2](study-admin-api.md)): base `${API_BASE}/api/study/admin`, ล็อกอินด้วยคุกกี้ (`credentials: 'include'`), ทุกคำขอที่ไม่ใช่ GET ต้องมี `X-CSRF-Token`, ตอบ `{ success: true, … }` หรือ `{ success: false, error, message }`

ทุกเส้นอยู่ใต้คลิปที่มีอยู่แล้ว (สร้างคลิปก่อนด้วย `POST /admin/subjects/:subjectId/videos` — ดู [study-videos.md ข้อ 3](study-videos.md); คลิปใหม่ยังไม่มีไฟล์ก็สร้างได้ ดูข้อ A6)
`U = /admin/subjects/:subjectId/videos/:id/uploads`

### A1. `POST U` — เริ่มอัปโหลด
คำขอ:
```json
{ "sizeBytes": 734003200, "durationSec": 1830, "width": 1280, "height": 720, "posterBytes": 48211 }
```
- `sizeBytes` ขนาดไฟล์ **หลังแปลงแล้ว** (1 ไบต์ – 20 GB), `durationSec` จำนวนเต็มตามเพดานของชนิดคลิป (short ≤ 180, long ≤ 21600), `width`/`height` ของไฟล์หลังแปลง (ใช้บันทึก/ตรวจ), `posterBytes` 1 ไบต์ – 2 MB

คำตอบ `201`:
```json
{
  "success": true,
  "upload": {
    "id": "upl_k3j9x0a1b2",
    "ref": "sci/sci-v-ab12cd34/q7w8e9r0",
    "partSize": 67108864,
    "partCount": 11,
    "expiresAt": 1765900000000
  },
  "poster": { "url": "https://s3.<region>.backblazeb2.com/<bucket>/poster/sci/sci-v-ab12cd34/q7w8e9r0.jpg?X-Amz-…", "headers": { "content-type": "image/jpeg" } }
}
```
- Worker ตั้งชื่อไฟล์ (`ref` = `<subjectId>/<videoId>/<สุ่ม 8 ตัว>`) — ทุกครั้งที่อัปใหม่ได้ชื่อใหม่ ผู้เรียนที่กำลังดูไฟล์เก่าอยู่จะไม่สะดุด
- `partSize` = 64 MiB (ส่วนสุดท้ายเล็กกว่าได้), `partCount` = ceil(sizeBytes / partSize)
- เปิด multipart upload ที่ B2 (`CreateMultipartUpload`, `Content-Type: video/mp4`) และเก็บแถวการอัปโหลดใน D1 (migration ใหม่)
- คลิปเดียวมีการอัปโหลดที่ค้างได้ครั้งละ 1 รายการ: เริ่มใหม่ → ยกเลิกรายการเก่าให้อัตโนมัติ
- การอัปโหลดหมดอายุใน 24 ชั่วโมง
- ลิงก์ภาพปกอายุ 1 ชั่วโมง ต้องส่งหัว `content-type` ตามที่ให้มาเป๊ะ ๆ (อยู่ในลายเซ็น)

### A2. `POST U/:uploadId/parts` — ขอลิงก์ส่งไฟล์ทีละชุด
คำขอ `{ "partNumbers": [1, 2, 3, 4] }` (1–20 หมายเลขต่อครั้ง, ช่วง 1..partCount)
คำตอบ `{ "parts": [{ "partNumber": 1, "url": "https://…?partNumber=1&uploadId=…&X-Amz-…" }, …], "expiresAt": … }`
- ลิงก์อายุ 1 ชั่วโมง — ขอทีละชุดตอนจะส่ง ไม่ต้องขอทั้งหมดตอนเริ่ม
- หน้าเว็บ `PUT` เนื้อไฟล์ส่วนนั้น (ขนาดตรงตาม partSize ยกเว้นส่วนสุดท้าย) **ไม่ต้องใส่หัวอะไรเพิ่ม** แล้วอ่าน `ETag` จากหัวคำตอบ

### A3. `GET U/:uploadId` — ดูสถานะ (ใช้ตอนอัปต่อหลังรีเฟรช)
คำตอบ `{ "upload": { …เหมือน A1…, "status": "uploading" | "done" | "aborted" | "expired" }, "parts": [{ "partNumber": 1, "etag": "\"…\"", "size": 67108864 }, …] }`
`parts` = ส่วนที่ B2 ได้รับแล้วจริง (Worker ถาม B2 ด้วย `ListParts`)

### A4. `POST U/:uploadId/complete` — จบการอัปโหลดและผูกกับคลิป
คำขอ `{ "parts": [{ "partNumber": 1, "etag": "\"…\"" }, …] }` (ครบทุกส่วน เรียงตามหมายเลข)
Worker: `CompleteMultipartUpload` → ตรวจว่าไฟล์คลิปมีขนาดเท่ากับ `sizeBytes` และภาพปกมีอยู่จริง (`HEAD`) → แก้คลิป `source = b2`, `source_ref = ref`, `duration_sec = durationSec`
คำตอบ `{ "video": { …เหมือน GET คลิปของ Admin (ข้อ A6)… } }`
- ถ้าคลิป **เผยแพร่อยู่แล้ว** ไฟล์ใหม่มีผลกับผู้เรียนทันที (ไฟล์เก่ายังอยู่ใน bucket ยังไม่ลบ)

### A5. `DELETE U/:uploadId` — ยกเลิก
ยกเลิกที่ B2 (`AbortMultipartUpload`) คำตอบ `{ "upload": { …, "status": "aborted" } }`

### A6. ส่วนที่เพิ่มในคำตอบของคลิปฝั่ง Admin (`GET/PUT /admin/subjects/:subjectId/videos/:id`)
- `preview: { "url": "…mp4?X-Amz-…", "posterUrl": "…jpg?X-Amz-…" }` เมื่อคลิปอยู่ใน B2 และตั้งค่าที่เก็บแล้ว (อายุ 1 ชั่วโมง) — ใช้ใน `<video>` ของหน้า Admin; `null` ถ้าไม่มี
- `pendingUpload: { id, status, expiresAt } | null` — การอัปโหลดที่ค้างอยู่ (ไว้เสนอ "อัปต่อ")
- คลิปใหม่ที่ยังไม่มีไฟล์: สร้างได้โดยไม่ต้องใส่ `b2`/`youtube` (ตอนนี้ Backend บังคับให้มีอย่างใดอย่างหนึ่ง — ส่วน A จะผ่อนให้) แต่ **เผยแพร่ไม่ได้** จนกว่าจะมีไฟล์ (`PUBLISH_BLOCKED` ที่ `b2`)

### A7. รหัสข้อผิดพลาด (เพิ่มจาก [study-admin-api.md](study-admin-api.md))
| HTTP | `error` | หน้า Admin ควรทำ |
|---|---|---|
| 503 | `VIDEO_UPLOAD_NOT_READY` | ยังไม่ได้ใส่ key สำหรับเขียน (ข้อ C1) — แสดง "ระบบอัปโหลดยังไม่พร้อม" ปิดปุ่มอัปโหลด |
| 422 | `IMPORT_INVALID` | ค่าในคำขอผิด — `errors[]` มี `path` เช่น `sizeBytes`, `durationSec` (`INVALID_DURATION` = ยาวเกินชนิดคลิป) |
| 404 | `NOT_FOUND` | ไม่พบคลิปหรือการอัปโหลด |
| 409 | `UPLOAD_NOT_ACTIVE` | การอัปโหลดนี้จบ/ยกเลิก/หมดอายุแล้ว — มี `status` บอก ให้เริ่มใหม่ |
| 409 | `UPLOAD_INCOMPLETE` | ตอน complete: ส่วนไม่ครบ / ETag ไม่ตรง / ขนาดไม่ตรง — มี `missingParts[]` ให้ส่งส่วนนั้นซ้ำแล้ว complete ใหม่ |
| 502 | `STORAGE_ERROR` | B2 ตอบผิดพลาด — ลองใหม่ได้ (ถ้าซ้ำหลายครั้งให้แจ้งทีม Study) |

---

## 4. ส่วน B — Admin frontend (AI agent ฝั่ง Admin)

### B1. หน้าจอ
อยู่ในหน้าวิชาของ Admin (ตามโครงหน้าที่มีอยู่) เพิ่มแท็บ/หน้า **"คลิปสอน"**:
1. **รายการคลิป** ของวิชา: `GET /admin/subjects/:subjectId/videos` — ภาพปก ชื่อ ชนิด (Shorts/คลิปยาว) ความยาว สถานะ (draft/published/archived) ที่เก็บ (B2/YouTube/ยังไม่มีไฟล์) ปุ่ม "เพิ่มคลิป"
2. **ฟอร์มคลิป**: ช่องตาม [study-videos.md ข้อ 3.1](study-videos.md) (title, kind, description, exp, lessonNo, topic, sortNo) — **ไม่ต้องมีช่อง `b2` หรือ `durationSec` ให้พิมพ์** ระบบอัปโหลดใส่ให้ (ช่อง YouTube ไม่ต้องทำ)
3. **กล่องไฟล์คลิป** ในฟอร์ม: ลากวางหรือเลือกไฟล์ → แสดงข้อมูลไฟล์ → ปุ่ม "แปลงและอัปโหลด" → แถบความคืบหน้า 2 ช่วง (แปลงไฟล์ / อัปโหลด) พร้อม % เวลาที่เหลือโดยประมาณ ปุ่มยกเลิก
4. **ตัวอย่าง**: เมื่อมี `preview` เล่นด้วย `<video controls playsinline preload="metadata" poster=…>` ให้ดูก่อนเผยแพร่
5. ปุ่ม **เผยแพร่ / เลิกเผยแพร่ / เก็บ** ใช้ `POST …/videos/:id/status` เดิม

คลิปใหม่: บันทึกฟอร์มก่อน (สร้างคลิปเป็น draft) แล้วจึงอัปไฟล์ หรือให้ปุ่มเดียวทำทั้งสองขั้นต่อกันก็ได้

### B2. ตรวจไฟล์ก่อนแปลง
ใช้ [Mediabunny](https://mediabunny.dev/) (npm `mediabunny`, MPL-2.0 — ตรวจแล้วเวอร์ชันล่าสุด 1.66.7, ธ.ค. 2026) ติดตั้งเป็น dependency ของ Admin frontend หรือ bundle เป็นไฟล์ในเว็บเอง **อย่าโหลดจาก CDN ภายนอกตอนใช้งาน**

```js
import { Input, BlobSource, ALL_FORMATS, canEncodeVideo, canEncodeAudio } from 'mediabunny';

const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
const video = await input.getPrimaryVideoTrack();   // null = ไม่ใช่ไฟล์วิดีโอ
const audio = await input.getPrimaryAudioTrack();   // null = ไม่มีเสียง (ยอมได้ แต่เตือน)
const durationSec = await input.computeDuration();
const w = await video.getDisplayWidth(), h = await video.getDisplayHeight(); // หลังหมุนแล้ว
```
ตรวจและบอกแอดมินเป็นภาษาไทยก่อนเริ่ม:
- เปิดไฟล์ไม่ได้ / ไม่มีภาพ → "ไฟล์นี้ไม่ใช่วิดีโอที่รองรับ"
- ความยาวเกินชนิดคลิป (short > 180 วินาที, long > 6 ชั่วโมง) → ห้ามเริ่ม
- ชนิด short แต่ภาพแนวนอน (w > h) / ชนิด long แต่แนวตั้ง → **เตือน** (ไม่ห้าม)
- เบราว์เซอร์เข้ารหัส H.264 ไม่ได้ (`await canEncodeVideo('avc', { width, height })` เป็น false) → "ใช้ Chrome หรือ Edge บนคอมพิวเตอร์" (Safari/Firefox/มือถือ ยังไม่รองรับเป็นทางการในงานนี้)
- เสียงต้องได้ AAC: ถ้า `canEncodeAudio('aac')` เป็น false และเสียงต้นฉบับไม่ใช่ AAC อยู่แล้ว → แจ้งว่าเครื่องนี้แปลงเสียงไม่ได้ (เช่น Chrome บน Linux บางรุ่น) ให้ใช้เครื่องอื่นหรือสคริปต์สำรอง

### B3. แปลงไฟล์ (ให้ได้ผลเหมือนสคริปต์ `publish.mjs`)
| | ค่า |
|---|---|
| ภาพ | H.264 (`codec: 'avc'`), ด้านสั้นไม่เกิน 720 px (ไม่ขยายถ้าเล็กกว่า, ด้านยาวเป็นเลขคู่), ประมาณ 2 Mbps, key frame ทุก 2 วินาที (`keyFrameInterval: 2`) เพื่อให้เลื่อนตำแหน่งได้ดี |
| เสียง | AAC สเตอริโอ 44.1 kHz ประมาณ 96 kbps |
| ไฟล์ | MP4 แบบ **faststart** (ข้อมูลหัวไฟล์อยู่ต้นไฟล์ เล่นได้ก่อนโหลดจบ) — ไม่ใช้ `'fragmented'` |

```js
import { Output, Mp4OutputFormat, StreamTarget, BufferTarget, Conversion } from 'mediabunny';

const portrait = h > w;
const scale = Math.min(1, 720 / Math.min(w, h));
const even = (n) => Math.max(2, Math.round(n / 2) * 2);
// เขียนผลลงไฟล์ชั่วคราวในเครื่อง (OPFS) ไม่เก็บทั้งไฟล์ในหน่วยความจำ — คลิปยาวหลายชั่วโมงได้ระดับ GB
const dir = await navigator.storage.getDirectory();
const handle = await dir.getFileHandle(`upload-${videoId}.mp4`, { create: true });
const writable = await handle.createWritable();
const output = new Output({
  format: new Mp4OutputFormat({ fastStart: 'reserve' }),   // 'reserve' = faststart โดยไม่ต้องถือทั้งไฟล์ในหน่วยความจำ
  target: new StreamTarget(writable),
});
const conversion = await Conversion.init({
  input, output,
  video: { codec: 'avc', width: even(w * scale), height: even(h * scale), fit: 'contain',
           bitrate: 2_000_000, keyFrameInterval: 2, forceTranscode: true },
  audio: { codec: 'aac', numberOfChannels: 2, sampleRate: 44100, bitrate: 96_000 },
});
if (!conversion.isValid) { /* ดู conversion.discardedTracks แล้วแจ้งเหตุผล */ }
conversion.onProgress = (p) => setProgress('convert', p);   // 0..1
await conversion.execute();      // ยกเลิกได้ด้วย conversion.cancel()
const converted = await handle.getFile();  // File ที่จะอัปโหลด → converted.size = sizeBytes
```
- ชื่อ option ข้างบนตรวจจากไฟล์ type ของ mediabunny 1.66.7 (`ConversionVideoOptions`, `ConversionAudioOptions`, `IsobmffOutputFormatOptions.fastStart`, `StreamTarget`) — `bitrate` ถูกทำเครื่องหมาย deprecated ให้ใช้ `quality` แทนได้ แต่ต้องตรวจว่าได้ประมาณ 2 Mbps ที่ 720p
- `'reserve'` ต้องการการประมาณจำนวน packet — `Conversion` ประมาณให้เอง ถ้าเจอข้อผิดพลาดเรื่องที่จองไม่พอ ให้รายงาน (ทางเลือก: `BufferTarget` + `fastStart: 'in-memory'` เฉพาะไฟล์ผลลัพธ์ไม่เกิน ~1 GB)
- ไฟล์ชั่วคราวใน OPFS: ลบเมื่ออัปโหลดสำเร็จหรือยกเลิก และลบไฟล์ค้างที่เก่ากว่า 24 ชั่วโมงตอนเปิดหน้า
- ตรวจผล: ความยาวไฟล์ใหม่ห่างจากต้นฉบับไม่เกิน 1 วินาที และขนาดไม่เกินราว `durationSec × 3.5 Mbps ÷ 8` (ถ้าเกินแปลว่าตั้งค่าบิตเรตไม่ติด ให้แจ้ง)

### B4. ภาพปก
- เฟรมที่ `min(5, ความยาว × 10%)` วินาทีของ **ไฟล์ที่แปลงแล้ว** — ด้านสั้น 480 px — JPEG คุณภาพ ~0.8 (ไม่เกิน 2 MB)
```js
import { CanvasSink } from 'mediabunny';
const track = await new Input({ source: new BlobSource(converted), formats: ALL_FORMATS }).getPrimaryVideoTrack();
const sink = new CanvasSink(track, portrait ? { width: 480 } : { height: 480 });
const frame = await sink.getCanvas(Math.min(5, durationSec * 0.1));
const blob = await new Promise((ok) => frame.canvas.toBlob ? frame.canvas.toBlob(ok, 'image/jpeg', 0.8)
                                                     : frame.canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 }).then(ok));
```
- (เพิ่มได้) ให้แอดมินเลื่อนเลือกเฟรมเองก่อนอัปโหลด

### B5. อัปโหลด
1. `POST U` ด้วย `sizeBytes = converted.size`, `durationSec = Math.round(duration)` (อย่างน้อย 1), `width`, `height`, `posterBytes`
2. `PUT poster.url` ด้วย `headers: poster.headers`, body = blob ภาพปก
3. ส่วนของคลิป: ส่ง **พร้อมกัน 3 ส่วน** · ขอ URL ทีละชุด (`POST U/:uploadId/parts`) ก่อนส่ง · body = `converted.slice((n-1)*partSize, n*partSize)`
   - ใช้ `XMLHttpRequest` (ได้ `upload.onprogress` สำหรับแถบ %) หรือ `fetch` ก็ได้
   - เก็บ `ETag` จาก `xhr.getResponseHeader('ETag')` — ถ้าได้ `null` แปลว่า CORS ไม่ได้ expose etag (ข้อ C2) ให้หยุดและแจ้ง
   - ส่วนที่ล้มเหลว (เน็ตหลุด, 5xx, 403 เพราะลิงก์หมดอายุ): ขอ URL ใหม่แล้วลองซ้ำสูงสุด 5 ครั้ง รอ 1, 2, 4, 8, 16 วินาที
4. ครบทุกส่วน → `POST U/:uploadId/complete` → ได้ `video` ใหม่ → แสดงตัวอย่างจาก `video.preview`
5. ยกเลิก: หยุดทุกคำขอ → `DELETE U/:uploadId` → ลบไฟล์ชั่วคราว

ระหว่างแปลง/อัปโหลด:
- เตือนก่อนปิดแท็บ (`beforeunload`) และขอ Wake Lock (`navigator.wakeLock.request('screen')`) ถ้ามี — คลิปยาวใช้เวลานาน
- **อัปต่อหลังรีเฟรช:** เก็บ `{ videoId, uploadId, ชื่อไฟล์ OPFS, partSize, sizeBytes }` ใน `localStorage` เมื่อเปิดฟอร์มคลิปแล้วมี `pendingUpload` และไฟล์ชั่วคราวยังอยู่ → เสนอ "อัปโหลดต่อ" → `GET U/:uploadId` ดูส่วนที่ส่งแล้ว ส่งเฉพาะที่ขาด → complete (ถ้าไฟล์ชั่วคราวหายแล้ว ให้เริ่มใหม่ตั้งแต่เลือกไฟล์)

### B6. ข้อความถึงแอดมิน (ภาษาไทย ไม่โชว์รหัส error ดิบ)
- ระหว่างทำ: "กำลังแปลงไฟล์ 42% (เหลือประมาณ 3 นาที)", "กำลังอัปโหลด 1.2 / 3.4 GB"
- สำเร็จ: "อัปโหลดเสร็จแล้ว ตรวจดูคลิปด้านล่างก่อนกดเผยแพร่"
- ข้อผิดพลาดตามตาราง A7 และ B2 · ข้อผิดพลาดจาก B2 ตอน PUT (ไม่ใช่ JSON ของเรา) → "ส่งไฟล์ไปที่เก็บคลิปไม่สำเร็จ กำลังลองใหม่…" / หลังลองครบ "อัปโหลดไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วกด อัปโหลดต่อ"

### B7. ข้อห้าม
- ห้ามมี key / secret ของ Backblaze ในหน้าเว็บ ห้ามสร้างลายเซ็น S3 ในหน้าเว็บ — ใช้ URL จาก API เท่านั้น
- ห้ามส่งไฟล์ต้นฉบับที่ยังไม่แปลง (ไฟล์จากกล้อง/โทรศัพท์มักเป็น HEVC หรือบิตเรตสูง บาง iPhone/Android เล่นไม่ได้หรือกินเน็ตผู้เรียน)
- ห้ามแก้ `headface-backend` และห้ามแก้หน้าเว็บของผู้เรียน (repo `headface-study`) — เห็นปัญหาให้รายงาน
- ระหว่างโหลดรายการคลิปแสดงโครงเปล่า (skeleton) ห้ามข้อมูลตัวอย่าง

---

## 5. เกณฑ์ว่าเสร็จ (ทดสอบบน Preview)

| # | ทดสอบ | ผลที่ต้องได้ |
|---|---|---|
| 1 | คลิปแนวนอน 1080p ~2 นาที (MP4 จากโทรศัพท์/กล้อง) ชนิด long | ได้ 1280×720 H.264/AAC, มีภาพปก, ตัวอย่างเล่นได้, เผยแพร่แล้วเปิดใน beta-study (`watch.html`) เล่นและเลื่อนตำแหน่งได้ |
| 2 | คลิปแนวตั้ง ≤ 60 วินาที ชนิด short | ได้ 720×1280, เล่นในหน้า Shorts ได้ |
| 3 | คลิปที่ผลลัพธ์ใหญ่กว่า 64 MB (≥ 2 ส่วน) | complete สำเร็จ ขนาดไฟล์ใน B2 ตรงกับไฟล์ที่แปลง |
| 4 | ปิดเน็ตกลางการอัปโหลดแล้วเปิดใหม่ | ส่วนที่พังส่งซ้ำเอง จบได้ |
| 5 | รีเฟรชหน้ากลางการอัปโหลด | เสนอ "อัปโหลดต่อ" และส่งเฉพาะส่วนที่ขาด |
| 6 | กดยกเลิก | หยุด, การอัปโหลดเป็น aborted, ไฟล์ชั่วคราวถูกลบ |
| 7 | อัปไฟล์ใหม่แทนไฟล์เดิมของคลิปที่เผยแพร่อยู่ | ผู้เรียนเห็นไฟล์ใหม่ (ref ใหม่), คนที่ดูค้างอยู่ไม่สะดุด |
| 8 | short ยาว 4 นาที / ไฟล์ที่ไม่ใช่วิดีโอ | ไม่ให้เริ่ม พร้อมเหตุผลภาษาไทย |
| 9 | Safari หรือ Firefox | ถ้าเข้ารหัสไม่ได้ ต้องแจ้งให้ใช้ Chrome/Edge (ไม่ค้างเงียบ) |

รายงาน: เบราว์เซอร์/ระบบปฏิบัติการที่ทดสอบ, ขนาด-ความยาวไฟล์, เวลาที่ใช้แปลงและอัปโหลด, ข้อไหนยังไม่ได้ทดสอบ

---

## 6. ข้อจำกัดที่รู้อยู่แล้ว
- ความเร็วแปลงขึ้นกับเครื่องของแอดมิน (มี GPU มักเร็วกว่าความยาวคลิป, เครื่องเก่าอาจช้ากว่าความยาวคลิป) — ต้องเปิดแท็บค้างไว้จนจบ
- ไฟล์เก่าที่ถูกแทนยังอยู่ใน bucket (เสียค่าพื้นที่) — ยังไม่มีระบบลบ (งานถัดไป)
- ไฟล์ HEVC/H.265 (iPhone) ต้องให้เบราว์เซอร์ถอดรหัสได้ — Chrome/Edge บน Windows/macOS ส่วนใหญ่ได้ ถ้าถอดไม่ได้ `conversion.isValid` จะเป็น false ให้แจ้งเหตุผล
- สคริปต์ `scripts/study-video/publish.mjs` ยังใช้เป็นทางสำรองได้ (ใส่ค่า `b2` ที่สคริปต์พิมพ์ให้ในฟอร์ม — ถ้าหน้า Admin มีช่องกรอกเองไว้สำหรับกรณีนี้ก็ดี แต่ไม่บังคับ)
