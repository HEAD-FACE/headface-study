# HEADFACE Study — สัญญา API (Contract v2)

เอกสารนี้เป็นสัญญากลางระหว่าง Backend (`src/study/` ใน Worker `headface`) กับ Frontend (`js/study-api.js`)
ใช้เป็นแหล่งอ้างอิงเดียวสำหรับทั้งโค้ดและเทสต์ (fixture JSON จะสร้างจากตัวอย่างในเอกสารนี้ตอน M1)

สถานะ: **v1 ตกลงแล้ว (M0)** และ **ทำครบ M1–M4 ในโค้ดแล้ว** (Backend `src/study/*`, Frontend `js/study-*.js`) — ตัวอย่าง JSON ในเอกสารนี้ตรงกับที่ Backend ตอบจริง (ตรวจด้วยเทสต์ของทั้งสองฝั่ง) ผู้ใช้ตอบข้อ 5 ครบเมื่อ 2026-10-14 (ดูท้ายเอกสาร)

**v2 (2026-10-16): กิจกรรม (node) — วงกลมบนเส้นทางเรียน.** บทเรียนไม่ใช่ก้อนเดียวที่มีแท็บเนื้อหา/Quiz/Practice อีกต่อไป แต่เป็นรายการของ **node** แต่ละ node = กิจกรรม 1 อย่าง (ชุดเนื้อหาหลายหน้า / Quiz 1 ชุด / Practice 1 ชุด) ที่เปิดจากวงกลม 1 วง
ดู **ข้อ 2.10** (ภาพรวมและกติกา) การเปลี่ยนแปลงอื่นของ v2 อยู่ในข้อที่เกี่ยวข้อง ทำเครื่องหมาย **(v2)** — เส้นทางระดับบทของ v1 ยังใช้ได้ทั้งหมด (หมายถึง node แรกของชนิดนั้นในบท) และบทที่เขียนด้วย `blocks` แบบเดิมถูกแปลงเป็น node ให้เอง
สื่อ (ภาพ/วิดีโอ) ใส่ได้ในเนื้อหา โจทย์ Quiz/Practice/Mock และตัวเลือก (ข้อ 2.10.4)

**v2.2 (2026-10-17): รางวัล EXP และดาว** — ผู้เรียนได้ EXP จากการจบเนื้อหา / ตอบ Quiz ถูก / ทบทวน Practice ครบ / ทำ Mock (ทำซ้ำได้ครึ่งเดียว) และดาวจาก Mock ตามเปอร์เซ็นต์ที่ตอบถูกคูณเวลา ค่าทั้งหมดตั้งได้ในไฟล์เนื้อหา ดู **ข้อ 2.11** (ส่วนเสริมที่ไม่ทำให้ของเดิมเสีย)

**v2.3 (2026-10-17): รูปแบบการตอบของโจทย์ Quiz / Mock เพิ่มจาก "เลือก 1 ข้อ"** — จริง/เท็จ, เลือกหลายข้อ, จับคู่, เรียงลำดับ, จัดกลุ่ม, เติมคำ และกรอกตัวเลข ตรวจฝั่ง server ทั้งหมดและให้คะแนนบางส่วนได้ ดู **ข้อ 2.12** (migration 0012; ของเดิมทุกอย่างทำงานเหมือนเดิม)

**v2.4 (2026-10-17): อันดับดาว (Leaderboard)** — ตารางอันดับจากผลรวมดาวของ Mock ในหน้า Progress (โพเดียม SVG + แถบชื่อของฉันลอยเหนือ navbar), และหน้า "เลื่อนอันดับ" หลังจบ Mock เมื่อดาวที่ได้ทำให้อันดับขยับ ดู **ข้อ 2.13** (migration 0013)

**v2.5 (2026-10-21): Admin API สำหรับตัวแก้เนื้อหา (Admin Frontend)** — สร้าง/แก้วิชา หน่วย บท โจทย์ทุกรูปแบบ และ Mock ทีละชิ้นด้วยฟอร์ม พร้อมตรวจสด ตัวอย่างโจทย์ ประวัติ/กู้คืน คลังโจทย์ และ schema สำหรับสร้างฟอร์ม โดยไม่ต้องส่งไฟล์ JSON ทั้งวิชา — เอกสารแยกที่ [study-admin-api.md](study-admin-api.md) (ไม่มี migration เพิ่ม; ใช้ตัวตรวจ/นำเข้าเดิม) — วิชา 10 วิชาของเว็บ (`sci mat tha eng soc his phy inf chn iel`) เป็น "ช่อง" ที่แสดงใน `GET /admin/subjects` เสมอแม้ยังไม่มีเนื้อหา และเริ่มได้ด้วย `POST /admin/subjects/:id/start` หรือบันทึกลงไปเลย; วิชาที่เพิ่มเองมีเลขต่อจาก 10 (หัวข้อ 3.0 ของเอกสารนั้น)


**v2.8 (2026-11-08): AI Tutor** — คุยกับ AI ด้วยเสียง/กล้อง/ไฟล์ (Gemini 3.8 Live และ Live Extended Thinking) หักเครดิตตาม token ของกระเป๋า LYNX เดียวกัน ดู **ข้อ 2.16** (migration 0040, สวิตช์ `STUDY_TUTOR`)
---

## 0. ข้อกำหนดทั่วไป

| หัวข้อ | กติกา |
|---|---|
| Base URL | `${API_BASE_URL}/api/study` (`API_BASE_URL` มาจาก `js/env.js` ตามโดเมนของหน้า) |
| Auth | cookie `hf_session` (ส่งด้วย `credentials: 'include'`) — **ไม่รับ token ใน URL** |
| CSRF | ทุก request ที่ไม่ใช่ GET ต้องมี header `X-CSRF-Token` (ใช้ `apiFetch` ที่แนบให้อัตโนมัติ) |
| CORS | ตาม allowlist เดิมของ Worker (`applyCorsHeaders`) |
| รูปแบบ | JSON UTF-8, `Cache-Control: no-store` ทุก response |
| เวลา | จำนวนเต็ม **epoch มิลลิวินาที** (`*At`) และ `serverNow` ใน response ที่เกี่ยวกับเวลาสอบ; Frontend เป็นผู้จัดรูปแบบวันที่ไทย |
| รหัสผู้ใช้ | ไม่ส่งใน URL/body เลย — Backend อ่านจาก session เท่านั้น |
| รหัสวิชา | slug ตัวพิมพ์เล็ก เช่น `sci`, `mat` (ตรงกับ `?s=` ใน URL หน้า Frontend) `^[a-z][a-z0-9-]{1,23}$` |
| เลขบท | `no` จำนวนเต็มบวกนับต่อเนื่องทั้งวิชา (ไม่รีเซ็ตตามหน่วย) ตรงกับ `?l=` ใน URL; ที่ path ใช้ได้ `current` = บทที่ค้าง |
| รหัส attempt/คำถาม | สตริงทึบ (opaque) ห้าม Frontend ตีความ |
| จำนวนผลลัพธ์ | รายการประวัติคืนล่าสุดไม่เกิน 20 รายการ |

### Response

สำเร็จ: `HTTP 200` (สร้างใหม่ `201`) → `{ "success": true, ... }`
ล้มเหลว: `{ "success": false, "error": "CODE", "message": "ข้อความไทยที่แสดงผู้ใช้ได้" }` (+ `details` เมื่อจำเป็น)
ข้อความ error **ไม่เคยมีเฉลย ชื่อไฟล์ หรือ SQL**

| HTTP | `error` | ความหมาย |
|---|---|---|
| 400 | `BAD_REQUEST` | body/พารามิเตอร์ไม่ถูกต้อง (รวมเกินขนาด 64 KB) |
| 401 | `UNAUTHORIZED` | ไม่มี session หรือหมดอายุ → Frontend พาไปหน้า login (ทำใน `apiFetch` อยู่แล้ว) |
| 403 | `CSRF_INVALID` | ตรวจ CSRF ไม่ผ่าน |
| 403 | `FEATURE_FORBIDDEN` | แพลนไม่มีสิทธิ์ (`details.feature` = เช่น `study.mock`) |
| 403 | `FORBIDDEN_NOT_ADMIN` | เส้นทาง admin |
| 404 | `NOT_FOUND` | ไม่พบ **หรือยังไม่ Published** (ไม่บอกความต่าง เพื่อไม่เปิดเผยว่ามี Draft) และใช้กับ attempt ของคนอื่น |
| 409 | `ATTEMPT_CLOSED` | attempt ส่ง/หมดเวลาไปแล้ว (แนบ `details.result` ถ้าเป็น mock) |
| 429 | `FEATURE_QUOTA_EXCEEDED` | ใช้เกินโควตาของแพลน (`details.usage/limit/period`) |
| 429 | `RATE_LIMITED` | เริ่มทำถี่เกินไป: Quiz ไม่เกิน 60 ครั้ง/ชั่วโมง, Mock Test ไม่เกิน 30 ครั้ง/ชั่วโมง ต่อคน |
| 409 | `QUIZ_UNAVAILABLE` | บทนี้ไม่มีโจทย์ Quiz ที่เผยแพร่แล้ว |
| 409 | `MOCK_UNAVAILABLE` | ชุด Mock ยังไม่เผยแพร่หรือโจทย์ standard ไม่พอ |
| 405 | `METHOD_NOT_ALLOWED` | ใช้วิธีเรียกที่ path นี้ไม่รองรับ (มี header `Allow`) |
| 503 | `STUDY_NOT_READY` | ฐานข้อมูลยังไม่มีตาราง/คอลัมน์ของ Study: ถ้าขาด migration 0006 (ตารางเนื้อหา) หรือ 0008 (คอลัมน์ node/สื่อของเนื้อหา) ทุกเส้นทางตอบ 503; ถ้าขาดเฉพาะ 0007 / 0009 (ตารางข้อมูลผู้เรียน) การอ่านยังใช้ได้เป็น "ยังไม่มีความคืบหน้า" แต่การบันทึกตอบ 503 (Worker log จะมีบรรทัด `[study] database not ready`) — รัน migration **ก่อน** deploy Worker เสมอ |
| 500 | `INTERNAL_ERROR` | ข้อผิดพลาดภายใน (รายละเอียดอยู่ใน server log เท่านั้น) |

---

## 1. กฎด้านความถูกต้องของข้อสอบ (ต้องผ่านเทสต์)

1. **ไม่มีเฉลยในโจทย์**: ฟิลด์ `correct`, `correctChoiceId`, `explanation`, `solution` ไม่ปรากฏใน response ใดที่ส่งโจทย์ออกไป
2. **Quiz**: เฉลย+คำอธิบายของข้อใด ส่งกลับเฉพาะหลังตอบข้อนั้นแล้ว (response ของ `answer`) หรือหลัง `submit`
3. **Mock**: ไม่มีเฉลยจนกว่าสถานะเป็น `submitted`/`expired`
4. **Practice**: เฉลยส่งเมื่อผู้เรียนขอดูเท่านั้น (endpoint `solution`)
5. **เวลาสอบเป็นของ server**: `deadlineAt = startedAt + durationSec*1000`; คำตอบที่ถึง server หลัง `deadlineAt + 15 วินาที` ถูกทิ้ง
6. **ตรึงชุดข้อสอบ**: โจทย์และลำดับถูกสุ่ม/เลือกตอนเริ่ม แล้วเก็บใน attempt; ผลย้อนดูได้ครบแม้ภายหลังเนื้อหาถูกแก้
7. **เจ้าของ attempt เท่านั้น**: อ่าน/แก้ attempt ของคนอื่น → `404 NOT_FOUND`
8. **ตอบซ้ำได้ผลเดิม** (idempotent): ตอบข้อเดิมซ้ำใน Quiz คืนผลเดิมพร้อม `alreadyAnswered: true` ไม่เปลี่ยนคำตอบ

---

## 2. นักเรียน

### 2.1 `GET /me`
สิทธิ์ที่เกี่ยวกับ Study (ใช้แทน `/me/entitlements` ที่รับเฉพาะ token)

```json
{
  "success": true,
  "contractVersion": 1,
  "serverNow": 1790932177871,
  "plan": { "id": "plus", "name": "HEADFACE+" },
  "entitlements": {
    "quiz":            { "enabled": true,  "limit": null },
    "mock":            { "enabled": true,  "limit": null, "period": null },
    "quizAdvanced":    { "enabled": true },
    "mockAdvanced":    { "enabled": true },
    "aiTutor":         { "enabled": true,  "limit": 5, "period": "daily" },
    "summaryMedia":    { "enabled": true },
    "interactiveMedia":{ "enabled": true },
    "videoSummary":    { "enabled": true }
  }
}
```
ถ้า `contractVersion` ไม่ตรงกับที่ Frontend รองรับ ให้แสดงข้อความ "กรุณารีเฟรชหน้า"

### 2.2 `GET /subjects`
รายวิชาที่ Published พร้อมความคืบหน้าของผู้ใช้ (ใช้กับ Home, Subjects, Progress)

```json
{
  "success": true,
  "serverNow": 1790932177871,
  "subjects": [
    {
      "id": "sci", "no": 1,
      "title": "วิทยาศาสตร์",
      "eyebrow": "วิชาที่ 1 • วิทยาศาสตร์",
      "description": "…",
      "metaText": "16 บทเรียน • 110 แบบฝึกหัด",
      "hue": "emerald", "emoji": "🔬",
      "lessonsTotal": 16, "lessonsDone": 12, "pct": 75,
      "state": "in_progress",
      "current": { "no": 13, "title": "กรด-เบสและการแตกตัว" },
      "lastActivityAt": 1790932000000,
      "mock": { "available": true, "attempts": 2, "lastPercent": 70 }
    }
  ]
}
```
- `state`: `not_started` | `in_progress` | `completed` (ตัวกรอง "กำลังเรียน / เรียนจบ / ยังไม่เริ่ม" ตาม Blueprint 5.2)
- `current`: บทแรกที่ยังไม่ `done`; `null` เมื่อเรียนครบ
- `pct = round(lessonsDone / lessonsTotal * 100)`; `lessonsTotal` นับเฉพาะบท Published
- `hue`/`emoji` อาจเป็น `null` → Frontend ใช้ค่าเริ่มต้น (ภาพเคลื่อนไหวเฉพาะวิชามีเฉพาะ 10 key ที่รู้จัก)
- **API ส่งเฉพาะวิชาที่ Published** วิชาที่ยังไม่เผยแพร่ไม่ปรากฏในรายการ (บอกไม่ได้ว่ามี Draft) — การ์ด 10 วิชาในหน้า Home/Subjects เป็น HTML ตายตัวของ Frontend; วิชาที่ไม่อยู่ใน response แสดงเป็น "เร็ว ๆ นี้" ไม่มีลิงก์และไม่มีตัวเลข

### 2.3 `GET /subjects/:subjectId`
หน้ารายละเอียดวิชา (Course Outline)

```json
{
  "success": true,
  "subject": {
    "id": "sci", "no": 1, "title": "วิทยาศาสตร์", "eyebrow": "วิชาที่ 1 • วิทยาศาสตร์",
    "description": "…", "objectives": ["…"], "level": "ม.ปลาย", "metaText": "…",
    "hue": "emerald", "emoji": "🔬"
  },
  "progress": { "lessonsTotal": 16, "lessonsDone": 12, "pct": 75, "lastActivityAt": 1790932000000 },
  "current": { "no": 13, "title": "กรด-เบสและการแตกตัว", "node": { "id": "sci-n21", "type": "content", "title": "pH และกระดาษลิตมัส" } },
  "units": [
    {
      "no": 1, "id": "sci-u1", "title": "สารและสมบัติของสาร",
      "doneCount": 4, "lessonCount": 4,
      "lessons": [
        {
          "no": 1, "title": "…", "summary": "…",
          "status": "done",
          "access": "open",
          "estimatedMin": 15,
          "activities": {
            "content":  { "done": true },
            "quiz":     { "done": true, "best": { "correct": 4, "total": 5 }, "attempts": 2 },
            "practice": { "done": 3, "ok": 2, "total": 6 }
          },
          "nodes": [
            { "id": "sci-n01", "type": "content", "title": "pH และกระดาษลิตมัส", "status": "done", "pageCount": 3,
              "progress": { "pageCount": 3, "pageReached": 2, "completedAt": 1790930000000 } },
            { "id": "sci-z01", "type": "quiz", "title": "Quiz: กรด-เบส", "status": "done", "questionCount": 4,
              "progress": { "attempts": 2, "best": { "correct": 4, "total": 4 }, "last": { "correct": 3, "total": 4, "at": 1790931000000 }, "passed": true, "passPct": 50 } },
            { "id": "sci-p01", "type": "practice", "title": "ฝึก: กรด-เบส", "status": "todo",
              "progress": { "done": 0, "ok": 0, "wrong": 0, "total": 3 } }
          ]
        }
      ]
    }
  ],
  "mock": { "available": true, "attempts": 2, "lastPercent": 70, "lastAt": 1790930000000 }
}
```
- `status` ของบท: `todo` | `now` | `done` — `done` = **ทุก node เนื้อหาจบแล้ว และทุก node Quiz (ที่มีโจทย์) ผ่านเกณฑ์แล้ว (v2; ข้อ 2.10.2)**; `now` = บทที่ค้างหรือที่เริ่มกิจกรรมแล้วแต่ยังไม่ `done`
- เกณฑ์ผ่าน Quiz = `quizPassPct` ของบท **ค่าเริ่มต้น 50** (ตั้งต่อ node ได้ด้วย `passPct`): ผ่านเมื่อมี **การทำ 1 ครั้ง** ที่ `correct × 100 ≥ เกณฑ์ × total` (ไม่รวมคะแนนหลายครั้ง และไม่ปัดเศษ — เช่น 5 ข้อต้องถูก ≥ 3); เกณฑ์ `null` หมายถึง "ส่ง Quiz อย่างน้อย 1 ครั้งก็ผ่าน" — **อ่านจบอย่างเดียวไม่ทำให้บทเสร็จ** (Blueprint 7.3)
- `nodes[]` (v2): วงกลมของบทตามลำดับ; `status` ของ node = `done` | `now` | `todo` โดย `now` มี **วงเดียวทั้งวิชา** (กิจกรรมถัดไปที่ต้องทำ: เนื้อหา/Quiz ตัวแรกที่ยังไม่เสร็จ ข้าม Practice) ทุกวงเปิดได้เสมอ (`access: open`, ไม่ล็อก)
- `access`: `open` | `locked` (ช่องสำหรับข้อจำกัดสิทธิ์ตาม Blueprint 6.2; ตอนนี้เป็น `open` ทุกบท)
- ถ้า Mock ของวิชายังไม่ Published หรือโจทย์ standard ที่เผยแพร่แล้วยังไม่พอ → `mock.available = false`
- วิชาไม่มีอยู่/ยังไม่ Published → `404 NOT_FOUND`

### 2.4 `GET /subjects/:subjectId/lessons/:no`
เนื้อหาบท (`:no` เป็นเลข หรือ `current`) — **GET นี้ไม่เขียนข้อมูล**

```json
{
  "success": true,
  "subject": { "id": "sci", "title": "วิทยาศาสตร์", "eyebrow": "วิชาที่ 1 • วิทยาศาสตร์", "hue": "emerald", "emoji": "🔬", "lessonsTotal": 16 },
  "lesson": {
    "subjectId": "sci", "no": 13, "title": "กรด-เบสและการแตกตัว",
    "unit": { "no": 4, "title": "…" },
    "summary": "…", "estimatedMin": 15,
    "blocks": [
      { "type": "heading",   "text": "…" },
      { "type": "paragraph", "text": "…" },
      { "type": "figure",    "kind": "image", "url": "https://…", "alt": "…", "caption": "…" },
      { "type": "figure",    "kind": "video", "url": "https://…", "caption": "…" },
      { "type": "callout",   "title": "สูตรสำคัญ / คำศัพท์", "text": "…" },
      { "type": "steps",     "title": "ตัวอย่างและวิธีคิด", "items": ["…", "…"] },
      { "type": "checklist", "title": "สรุปเนื้อหาสำคัญ", "items": ["…", "…"] }
    ],
    "progress": {
      "status": "now",
      "contentReadAt": null,
      "quiz": { "attempts": 1, "best": { "correct": 3, "total": 5 }, "last": { "correct": 3, "total": 5, "at": 1790932000000 }, "passed": false },
      "practice": { "done": 2, "ok": 1, "wrong": 1, "total": 6 }
    },
    "quiz":     { "available": true, "questionCount": 5, "passPct": 50 },
    "practice": { "total": 6, "byLevel": { "easy": 2, "medium": 2, "hard": 2 } },
    "nav": { "prev": { "no": 12, "title": "…" }, "next": { "no": 14, "title": "…" } }
  }
}
```
- `quiz.passPct` = เกณฑ์ผ่านของบท (`null` = ทำครบ 1 ครั้งก็ผ่าน); `quiz.questionCount` = จำนวนข้อที่จะได้ (ขึ้นกับ `quizSize` และโจทย์ที่แพลนนี้เข้าถึงได้)
- `current` ใช้ได้ที่ `:no` — คือบทแรกที่ยังไม่ `done`; ถ้าเรียนครบทุกบทแล้วคือบทสุดท้าย
- ชนิดบล็อกที่รองรับ (ไม่บังคับครบ ตามข้อ 7.1): `heading`, `paragraph`, `figure` (`image`|`video`), `callout`, `steps`, `checklist`
- **ข้อความทุกช่องเป็น plain text** — Frontend ต้องแสดงด้วย `textContent`/escape เสมอ ห้ามมี HTML (Backend ปฏิเสธตอน Import)
- `url` ของสื่อ: `https://…` หรือไฟล์ใต้ `assets/` ของเว็บ (เช่น `assets/study/sci/ph-scale.svg`) เท่านั้น (v2)
- (v2) `blocks` = บล็อกของทุกหน้าของทุก node เนื้อหาในบท ต่อกันเป็นรายการเดียว (ไว้ให้ Frontend รุ่นเก่า) และมี `lesson.nodes` (รูปเดียวกับข้อ 2.3) — หน้าใหม่ใช้ `GET …/nodes/:nodeId` (ข้อ 2.10.3)

### 2.5 `PUT /subjects/:subjectId/lessons/:no/read`
```json
{ "read": true }
```
→ `{ "success": true, "progress": { …เหมือน lesson.progress… } }` — `read:false` ยกเลิกได้
อัปเดต `lastActivityAt`
(v2) หมายถึง **ทุก node เนื้อหาของบท** ถูกทำเครื่องหมายว่าจบ/ยกเลิกพร้อมกัน; หน้าใหม่ใช้ `PUT …/nodes/:nodeId/progress` ต่อชุดเนื้อหา (ข้อ 2.10.3)

### 2.6 Quiz

**เริ่ม** `POST /subjects/:subjectId/lessons/:no/nodes/:nodeId/quiz-attempts` body `{}` (v2: Quiz 1 ชุด = 1 node; เส้นทางเดิม `…/lessons/:no/quiz-attempts` หมายถึง node Quiz แรกของบท; node ที่ไม่ใช่ Quiz → `404`)
- เลือกโจทย์ `kind=mcq` ที่ `uses` มี `quiz` **และผูกกับ node นี้**: ทุกคน = `tier: standard`; ผู้มี `study.quiz_advanced` = standard + advanced; จำนวน = `quizSize` ของ node (ไม่ตั้ง = ของบท; ไม่ตั้ง = 5 หรือเท่าที่มี)
- ต้องผ่าน `study.quiz` (`FEATURE_FORBIDDEN` ถ้าไม่มี)
- attempt ที่ยังไม่ส่งของ **Quiz ชุดเดียวกัน** ถูกปิดเป็น `abandoned` (Quiz ชุดอื่นของบทเดียวกันไม่ถูกแตะ; ตอบ/ส่งชุดที่ถูกปิดแล้ว → `409 ATTEMPT_CLOSED`)
- ไม่มีโจทย์ → `409 QUIZ_UNAVAILABLE`; เริ่มเกิน 60 ครั้ง/ชั่วโมง → `429 RATE_LIMITED`; การเริ่มแต่ละครั้งถูกนับในโควตาของ `study.quiz` (ถ้าแอดมินตั้ง limit ไว้เกิน → `429 FEATURE_QUOTA_EXCEEDED`)

```json
{
  "success": true,
  "attempt": {
    "id": "qa_8f3k2…", "status": "in_progress", "startedAt": 1790932000000,
    "total": 5,
    "node": { "id": "sci-z01", "title": "Quiz: กรด-เบส" },
    "questions": [
      { "id": "q_a1b2…", "n": 1, "topic": "กรด-เบส", "text": "…", "format": "choice", "spec": null,
        "media": [ { "kind": "image", "url": "assets/study/sci/ph-scale.svg", "alt": "…", "caption": "…" } ],
        "choices": [ { "id": "a", "text": "…" }, { "id": "b", "text": "…", "image": { "url": "https://…", "alt": "…" } }, { "id": "c", "text": "…" }, { "id": "d", "text": "…" } ] }
    ]
  }
}
```
UI แสดงป้ายตัวเลือก ก ข ค ง ตามลำดับตำแหน่ง ไม่ใช่จาก `id`
(v2) `media` = รายการสื่อประกอบโจทย์ (ว่างได้) และตัวเลือกมี `image` ได้ — ดูข้อ 2.10.4; **สื่อไม่เคยมีเฉลย** (Backend ไม่ส่งคำใบ้ใดนอกจากที่ผู้เขียนใส่ในสื่อเอง)

**ตอบรายข้อ** `POST /quiz-attempts/:attemptId/answer`
```json
{ "questionId": "q_a1b2…", "answer": "b" }
```
(v2.3) `answer` คือคำตอบของโจทย์รูปแบบใดก็ได้ — โจทย์เลือก 1 ข้อใช้ id ตัวเลือกเหมือนเดิม; ชื่อเดิม `choiceId` ยังใช้ได้กับโจทย์ที่ตอบด้วย id เดียว (`choice`, `truefalse`) รูปร่างคำตอบของรูปแบบอื่นอยู่ในข้อ 2.12
→
```json
{ "success": true, "alreadyAnswered": false,
  "feedback": { "questionId": "q_a1b2…", "format": "choice", "score": 0, "isCorrect": false, "exp": 0, "yourChoiceId": "b", "correctChoiceId": "c", "explanation": "…", "topic": "กรด-เบส" } }
```
เปลี่ยนคำตอบหลังเห็นเฉลยไม่ได้: ตอบข้อเดิมซ้ำคืนคำตอบแรกที่บันทึกไว้พร้อม `alreadyAnswered: true` (ใช้ `choiceId` ที่ไม่ได้อยู่ในข้อนั้น → `400`; ข้อที่ไม่ได้อยู่ในชุดนี้ → `400`; ชุดของคนอื่น → `404`)

**ส่ง** `POST /quiz-attempts/:attemptId/submit` body `{}`
ข้อที่ไม่ได้ตอบนับเป็นไม่ถูก
```json
{
  "success": true,
  "result": {
    "attemptId": "qa_8f3k2…", "correct": 3, "total": 5, "answered": 5, "percent": 60,
    "passed": null,
    "review": [
      { "questionId": "q_a1b2…", "n": 1, "topic": "กรด-เบส", "text": "…", "media": [],
        "choices": [ { "id": "a", "text": "…" } ],
        "format": "choice", "score": 0, "spec": null,
        "yourChoiceId": "b", "correctChoiceId": "c", "isCorrect": false, "explanation": "…" }
    ]
  },
  "node": { "id": "sci-z01", "status": "now", "progress": { "attempts": 2, "best": { "correct": 3, "total": 5 }, "last": { "correct": 3, "total": 5, "at": 1790932000000 }, "passed": false, "passPct": 60 } },
  "lesson": { "status": "now", "quiz": { "attempts": 2, "best": { "correct": 3, "total": 5 }, "passed": false } },
  "current": { "lessonNo": 2, "nodeId": "sci-n03", "type": "content" }
}
```
(v2) `node` = ผลของ Quiz ชุดนี้ (สถานะวงกลม + ความคืบหน้า), `lesson` = สถานะของบท, `current` = กิจกรรมถัดไปของทั้งวิชา (หรือ `null` เมื่อครบ)
- `passed`: `true`/`false` ตามเกณฑ์ `quizPassPct` ของบท (ค่าเริ่มต้น 50) เฉพาะ **ครั้งนี้**; `null` เฉพาะบทที่ตั้ง `quizPassPct = null`
- ส่งซ้ำ → `200` ผลเดิม (idempotent)
- ข้อความให้กำลังใจ ("ยอดเยี่ยม/ทำได้ดี…") เป็นหน้าที่ Frontend คำนวณจาก `percent`

### 2.7 Practice (ผู้เรียนกด "ทำถูก/ทำผิด" เอง ตาม UI ปัจจุบัน)

`GET /subjects/:subjectId/lessons/:no/nodes/:nodeId/practice` (v2: Practice 1 ชุด = 1 node; เส้นทางเดิม `…/lessons/:no/practice` = node Practice แรกของบท และตอบรายการว่างถ้าบทไม่มี; โจทย์/เฉลย/ผล/ล้างผลของแต่ละชุดแยกกัน)
```json
{
  "success": true,
  "node": { "id": "sci-p01", "title": "ฝึก: กรด-เบส" },
  "summary": { "total": 6, "done": 2, "ok": 1, "wrong": 1 },
  "items": [
    { "id": "q_c3d4…", "n": 1, "level": "easy", "topic": "…", "text": "…", "media": [], "result": "ok" },
    { "id": "q_e5f6…", "n": 2, "level": "medium", "topic": "…", "text": "…", "media": [], "result": null }
  ]
}
```
- `level`: `easy` | `medium` | `hard` (UI แปลงเป็น ง่าย/กลาง/ยาก); `result`: `ok` | `wrong` | `null`
- โจทย์ Practice เป็นชนิด `open` (โจทย์ + เฉลยวิธีคิด) ไม่ใช่ตัวเลือก; **ไม่แยก tier** (ทุกคนเห็นเหมือนกัน) เรียงตามลำดับในไฟล์นำเข้า
- ผลที่กดเอง **ไม่ทำให้บทเสร็จ ไม่นับเป็นดาว และไม่ใช้วิเคราะห์จุดอ่อน** (เป็นแค่กิจกรรมของบทและช่วยให้ผู้เรียนติดตามตัวเอง); โจทย์ที่ถูกถอนออก (ไม่ Published) ไม่ถูกนับ
- โจทย์/เฉลยของบทอื่นหรือของ Quiz → `404`; `result` นอกจาก `ok|wrong` → `400`

`GET …/practice/:questionId/solution` → `{ "success": true, "questionId": "q_c3d4…", "solution": "…" }`
`PUT …/practice/:questionId/result` body `{ "result": "ok" | "wrong" }` → `{ "success": true, "summary": { … } }`
`DELETE …/practice/results` → `{ "success": true, "summary": { "total": 6, "done": 0, "ok": 0, "wrong": 0 } }`
(ทั้งสามมีรูปแบบ node ด้วย: `…/lessons/:no/nodes/:nodeId/practice/…` — โจทย์ของ Practice ชุดอื่นในบทเดียวกัน → `404`; ล้างผลล้างเฉพาะชุดนั้น)

### 2.8 Mock Test

`GET /subjects/:subjectId/mock` — เงื่อนไขก่อนสอบ + ประวัติ
```json
{
  "success": true, "serverNow": 1790932177871,
  "subject": { "id": "sci", "title": "วิทยาศาสตร์", "eyebrow": "วิชาที่ 1 • วิทยาศาสตร์", "hue": "emerald", "emoji": "🔬" },
  "mock": {
    "available": true,
    "title": "Mock Exam ประจำวิชาวิทยาศาสตร์",
    "questionCount": 10, "durationMin": 20, "passMarkPct": null,
    "format": "mcq",
    "stars": { "timeBonusPct": 25, "max": 10 },
    "exp": 30,
    "advanced": { "unlocked": true }
  },
  "active": null,
  "history": [
    { "attemptId": "ma_9x…", "status": "submitted", "startedAt": 1790930000000, "submittedAt": 1790931000000,
      "correct": 7, "total": 10, "percent": 70, "secondsUsed": 900, "starsEarned": 8 }
  ],
  "best": { "percent": 70, "attemptId": "ma_9x…" },
  "deltaVsPrevious": 10
}
```
- `passMarkPct: null` = ยังไม่กำหนด (UI แสดง `[ยังไม่กำหนด]`)
- `advanced.unlocked = false` สำหรับ FREE → UI แสดงว่า PLUS/MAX มีข้อพิเศษและดาวมากกว่า (ข้อความโฆษณาเป็นการตัดสินใจฝั่ง UI)
- `active` = `{ "attemptId", "deadlineAt" }` เมื่อมีการสอบค้างอยู่ → UI เสนอ "ทำต่อ"
- `deltaVsPrevious` = ผลต่าง percent ของ 2 ครั้งล่าสุดที่ส่งแล้ว; `null` ถ้ายังไม่ถึง 2 ครั้ง
- ชุดที่ยังไม่เผยแพร่: `200` โดย `mock.available = false` และฟิลด์ `title/questionCount/durationMin/passMarkPct` เป็น `null` (วิชาไม่เผยแพร่ → `404`)
- `history` ล่าสุดก่อน ไม่เกิน 20 รายการ (รวม `expired`); ข้อสอบที่หมดเวลาแล้วจะถูกตรวจ/ปิดก่อนตอบ จึงไม่ค้างเป็น `active`

**เริ่ม** `POST /subjects/:subjectId/mock-attempts` body `{}` → `201`
- ต้องผ่าน `study.mock`; ไม่จำกัดจำนวนครั้งต่อวันสำหรับ FREE (ตามที่ตัดสินใจ — ผ่านค่าใน `featureRegistry` เดิม)
- มี attempt `in_progress` อยู่แล้ว → คืนอันเดิม (`200`, `resumed: true`) ไม่สร้างซ้ำ และไม่นับเป็นการใช้ใหม่ (สร้างใหม่ตอบ `201`, `resumed: false`); เริ่มพร้อมกัน 2 คำขอได้ attempt เดียว
- attempt เดิมที่เลยเวลา+ผ่อนผันแล้วถูกตรวจเป็น `expired` ก่อน แล้วจึงเริ่มชุดใหม่
- เกิน 30 ครั้ง/ชั่วโมง → `429 RATE_LIMITED`; ชุดไม่พร้อม → `409 MOCK_UNAVAILABLE`; การเริ่มแต่ละครั้งนับในโควตา `study.mock`
- pool: ทุกคน = standard; ผู้มี `study.mock_advanced` = standard + advanced; สุ่ม `questionCount` ข้อแล้วตรึงลำดับ

```json
{
  "success": true, "resumed": false, "serverNow": 1790932177871,
  "attempt": {
    "id": "ma_9x…", "status": "in_progress",
    "startedAt": 1790932177871, "deadlineAt": 1790933377871, "durationSec": 1200,
    "total": 10,
    "questions": [
      { "id": "q_…", "n": 1, "topic": "…", "text": "…", "special": false,
        "choices": [ { "id": "a", "text": "…" } ] }
    ],
    "answers": {}, "flags": []
  }
}
```
`special: true` = ข้อใน pool ขั้นสูง (UI จะแสดงป้ายหรือไม่ก็ได้) — ไม่เปิดเผยค่าดาวของข้อ

**ทำต่อ** `GET /mock-attempts/:attemptId`
- `in_progress` → รูปเดียวกับด้านบน พร้อม `answers` / `flags` ที่บันทึกไว้ และ `serverNow`
- ถ้าเลย `deadlineAt + 15s` → server ตรวจและปิดเป็น `expired` แล้วคืนผลสรุป (รูปเดียวกับข้อ "ผลสรุป")
- `submitted`/`expired` → ผลสรุป

**บันทึกระหว่างสอบ (autosave)** `PUT /mock-attempts/:attemptId/answers`
```json
{ "answers": { "q_…": "b", "q_2…": null }, "flags": ["q_2…"] }
```
→ `{ "success": true, "serverNow": 1790932200000, "deadlineAt": 1790933377871, "saved": 2 }`
- รวมเข้ากับที่บันทึกไว้ (ค่า `null` = ล้างคำตอบ); ข้อที่ไม่ใช่ของ attempt นี้ถูกปฏิเสธ `400`
- Frontend: ส่งทุกครั้งที่เลือก/ติดธง (debounce ~1 วินาที) และทุก 30 วินาที
- หลังหมดเวลา (+ ผ่อนผัน 15 วินาที) → `409 ATTEMPT_CLOSED` พร้อม `details.result` (ผลที่ตรวจจากคำตอบที่บันทึกไว้ก่อนหน้า — คำตอบที่เพิ่งส่งมาถูกทิ้ง)
- ตรวจทั้งก้อนก่อนเขียน: `answers` ต้องเป็นออบเจ็กต์, คีย์ต้องเป็นข้อของ attempt นี้, ค่าต้องเป็นคำตอบที่ถูกรูปแบบของข้อนั้น (id ตัวเลือก / รายการ / ออบเจ็กต์ / ตัวเลข ตามข้อ 2.12; ตอบค้างไว้บางส่วนได้) หรือ `null` (= ล้างคำตอบ; คำตอบที่ "ว่างเปล่า" เช่น จับคู่ยังไม่มีคู่ ก็ถือเป็นล้าง), `flags` ต้องเป็นรายการ id ของข้อใน attempt (ผิดข้อเดียว → `400` ไม่มีอะไรถูกบันทึก)
- การส่งที่ช้าไม่เกินช่วงผ่อนผันยังนับเป็น `submitted` ปกติ

**ส่ง** `POST /mock-attempts/:attemptId/submit` body `{ "answers": {…}, "flags": […] }` (ส่ง state สุดท้ายได้ ไม่บังคับ)
- ส่งซ้ำ → `200` ผลเดิม (idempotent)

**ผลสรุป** (response ของ submit และของ GET เมื่อปิดแล้ว)
```json
{
  "success": true,
  "result": {
    "attemptId": "ma_9x…", "status": "submitted", "autoSubmitted": false,
    "correct": 7, "total": 10, "answered": 9, "percent": 70, "passed": null,
    "secondsUsed": 900, "durationSec": 1200, "submittedAt": 1790931000000,
    "starsEarned": 8, "starsBase": 7, "starsTimeBonus": 1,
    "deltaVsPrevious": 10,
    "topics": [ { "topic": "…", "correct": 2, "total": 3 } ],
    "review": [
      { "n": 1, "questionId": "q_…", "text": "…", "topic": "…",
        "choices": [ { "id": "a", "text": "…" } ],
        "yourChoiceId": "b", "correctChoiceId": "c", "isCorrect": false,
        "explanation": "…", "flagged": true, "special": false }
    ]
  }
}
```
- `autoSubmitted: true` เมื่อ `expired`
- ข้อที่ไม่ได้ตอบนับเป็นไม่ถูก; `topics` นับทุกข้อของชุด; `deltaVsPrevious` เทียบกับครั้งก่อนที่ส่งไปแล้ว (`null` = ครั้งแรก)
- ผลที่ตรวจแล้วเปลี่ยนอีกไม่ได้: ส่งซ้ำ/ขอผลซ้ำได้ผลเดิม แม้เนื้อหาโจทย์ถูกแก้ภายหลัง คะแนนไม่ถูกคำนวณใหม่
- **สูตรดาว** (ผู้ใช้สั่ง "คิดเวลาด้วย"):
  - `starsBase` = ผลรวม `starValue` ของข้อที่ตอบถูก (ค่าต่อข้อตั้งตอน Import; ข้อพิเศษตั้งสูงกว่าข้อปกติ)
  - `speed` = `clamp(1 − secondsUsed / durationSec, 0, 1)` (ใช้เวลาน้อย = ใกล้ 1)
  - `starsTimeBonus` = `round(starsBase × timeBonusPct / 100 × speed)`
  - `starsEarned = starsBase + starsTimeBonus`
  - `timeBonusPct` ตั้งต่อชุด Mock (ค่าเริ่มต้น **25**; `0` = ไม่คิดเวลา) — ปรับได้ที่ข้อมูลโดยไม่แก้โค้ด; ตอบผิดหมด = 0 ดาวเสมอ เวลาไม่ช่วย จึงไม่คุ้มที่จะเดาเร็ว ๆ
  - ผล `expired` (หมดเวลา) ใช้ `secondsUsed = durationSec` จึงไม่ได้โบนัสเวลา
  - **ค่าเริ่มต้น 25% เป็นข้อเสนอของผม** ผู้ใช้ยังไม่ได้ระบุสัดส่วน — ปรับได้ตลอด
- `passed`: `null` เมื่อวิชายังไม่กำหนด `passMarkPct`

### 2.9 Progress

`GET /progress` — ภาพรวม (Home / Progress)
```json
{
  "success": true,
  "overall": { "lessonsDone": 31, "lessonsTotal": 120, "pct": 26, "subjectsStarted": 4, "subjectsCompleted": 0 },
  "answers": { "total": 248, "correct": 218, "accuracy": 88 },
  "subjects": [ { "id": "sci", "pct": 75, "lessonsDone": 12, "lessonsTotal": 16, "lastActivityAt": 1790932000000 } ],
  "continue": [ { "subjectId": "sci", "lessonNo": 13, "lessonTitle": "…", "lastActivityAt": 1790932000000 } ],
  "recent": [ { "type": "quiz", "subjectId": "sci", "lessonNo": 12, "at": 1790932000000, "correct": 4, "total": 5 },
              { "type": "mock", "subjectId": "mat", "at": 1790931000000, "correct": 7, "total": 10 } ],
  "streak": { "current": 5, "longest": 9, "activeToday": true, "atRisk": false, "lastDay": "2026-10-23" },
  "exam": { "title": "กลางภาค คณิต", "subject": "คณิตศาสตร์", "dueAt": 1792000000000, "daysLeft": 3, "source": "class" },
  "weak": { "minAnswers": 3, "belowPct": 60, "hasAnswers": true,
           "items": [ { "subjectId": "sci", "subjectTitle": "วิทยาศาสตร์", "emoji": "🔬", "hue": "emerald", "lessonNo": 2, "lessonTitle": "…",
                        "wrong": 8, "total": 12, "accuracy": 33,
                        "topics": [ { "topic": "สมดุลแรง", "wrong": 4, "total": 5, "accuracy": 20 } ] } ] }
}
```
- `continue`: ไม่เกิน 3 วิชาที่มีกิจกรรมล่าสุด และยังมีบทค้าง (Blueprint 4.2 A)
- `answers` = คำตอบที่ระบบตรวจแล้วทุกวิชา (Quiz และ Mock; `accuracy` เป็น `null` เมื่อยังไม่มีคำตอบ) ใช้กับสถิติ "ทำโจทย์สะสม / แม่นยำเฉลี่ย"
- `recent` ล่าสุดก่อน ไม่เกิน 10 รายการ
- `weak` (v2.6) = **ส่วนที่ผู้เรียนพลาดบ่อย แยกตามบทเรียน** สำหรับหน้า Progress: นับเฉพาะคำตอบที่ระบบตรวจ (Quiz และ Mock; Practice ที่ให้คะแนนเองไม่นับ) ของโจทย์ที่ผูกกับบทที่เผยแพร่แล้ว; หัวข้อ (`topic`) ถือว่า "ผิดเยอะ" เมื่อตอบไปอย่างน้อย `minAnswers` (3) ข้อและถูกน้อยกว่า `belowPct` (60%); บทที่ไม่มีหัวข้อแบบนั้นไม่ถูกแสดง; เรียงบทที่ผิดมากสุดก่อน ไม่เกิน 10 บท บทละไม่เกิน 3 หัวข้อ (อ่อนที่สุดก่อน); `hasAnswers` = เคยตอบอะไรแล้วบ้าง (ใช้เลือกข้อความเมื่อ `items` ว่าง); ปุ่ม "ทบทวนบทนี้" พาไป `lesson.html?s={subjectId}&l={lessonNo}`
- EXP / ดาวรวม มาจาก `rewards` (ข้อ 2.11), อันดับดาวมาจาก `GET /ranking` (ข้อ 2.13) และ Streak มาจาก `streak` (ข้อ 2.14) — ทุกตัวเลขในหน้า Home/Progress เป็นของจริง ไม่มีตัวอย่างเหลืออยู่

`GET /progress/subjects/:subjectId` — ผลการเรียนรายวิชา (Blueprint 8.3 – 8.5) ของตัวเองเท่านั้น
```json
{
  "success": true,
  "subject": { "id": "sci", "title": "วิทยาศาสตร์", "eyebrow": "…", "hue": "emerald", "emoji": "🔬" },
  "progress": { "lessonsTotal": 16, "lessonsDone": 12, "pct": 75, "lastActivityAt": 1790932000000 },
  "lessons": [
    { "no": 1, "title": "…", "status": "done",
      "quiz": { "best": { "correct": 4, "total": 5 }, "attempts": 2, "passed": true },
      "practice": { "done": 6, "ok": 5, "total": 6 } }
  ],
  "answers": { "total": 64, "correct": 48, "accuracy": 75 },
  "quiz": { "recent": [ { "lessonNo": 12, "at": 1790932000000, "correct": 4, "total": 5, "percent": 80 } ] },
  "mock": {
    "available": true,
    "attempts": [ { "attemptId": "ma_…", "status": "submitted", "at": 1790931000000, "percent": 70, "correct": 7, "total": 10, "secondsUsed": 900, "starsEarned": 8 } ],
    "best": { "percent": 70, "attemptId": "ma_…" },
    "trend": [ { "at": 1780000000000, "percent": 40 }, { "at": 1790931000000, "percent": 70 } ]
  },
  "review": {
    "sufficient": true, "minAnswersPerTopic": 5,
    "topics": [ { "topic": "กรด-เบส", "correct": 3, "total": 8, "accuracy": 38, "level": "weak", "lessons": [ { "no": 13, "title": "…" } ] } ],
    "pending": [ { "topic": "สมดุลเคมี", "total": 2 } ],
    "message": null
  }
}
```
- `quiz.recent` ล่าสุดก่อน ไม่เกิน 10; `mock.attempts` ล่าสุดก่อน ไม่เกิน 20; `mock.trend` เรียงเก่า→ใหม่ (ไม่เกิน 10) สำหรับกราฟ
- `review.topics` คำนวณจากคำตอบที่ระบบตรวจแล้วเท่านั้น (**Quiz และ Mock**; Practice ที่กดเองไม่นับ; ข้อที่ข้ามไม่นับ; ชุดที่ยังไม่ส่ง/ยังไม่ตรวจไม่นับ)
- ตัดสินหัวข้อได้เมื่อมี ≥ `minAnswersPerTopic` (5) คำตอบในหัวข้อนั้น; หัวข้อที่ยังน้อยอยู่ใน `pending` (ไม่ตัดสินว่าอ่อนหรือเก่ง); ถ้าไม่มีหัวข้อใดถึงเกณฑ์ → `sufficient: false` และ `message` อธิบาย (Blueprint 8.5)
- `level`: `weak` (< 50%) | `ok` | `strong` (≥ 80%); เรียงอ่อนสุดก่อน (คะแนนเท่ากัน → หัวข้อที่ตอบมากกว่าก่อน); `lessons` = บทที่มีโจทย์ของหัวข้อนั้น (ไม่เกิน 3) ไว้ลิงก์ "กลับไปทบทวน"
- วิชาที่ไม่เผยแพร่ → `404`

### 2.10 กิจกรรม (node) — วงกลมบนเส้นทางเรียน (v2)

#### 2.10.1 โมเดล
- วิชา → หน่วย → **บท** (สีประจำบท + เส้นคั่นบนหน้าเส้นทางเรียน) → **node** (วงกลม 1 วง = กิจกรรม 1 อย่าง)
- ชนิดของ node: `content` (ชุดเนื้อหา แบ่งเป็นหลายหน้า เรื่องเดียวกัน) · `quiz` (Quiz 1 ชุด) · `practice` (Practice 1 ชุด)
- บทหนึ่งมี node ชนิดใดกี่วงก็ได้ (เช่น เนื้อหา 2 ชุด + Quiz 2 ชุด + Practice 1 ชุด) เรียงตามลำดับที่ผู้เขียนกำหนด
- id ของ node ขึ้นต้นด้วย `{subject.id}-` เหมือน id อื่น (`^[a-z0-9][a-z0-9-]{1,79}$` ใน path)
- บทที่ไม่มี `nodes` (เขียนด้วย `blocks` แบบ v1) ถูกแปลงตอนนำเข้า: 1 node เนื้อหา (`{บท}-content`, 1 หน้า) + node Quiz `{บท}-quiz` / Practice `{บท}-practice` เมื่อมีโจทย์ใช้งานนั้น; บทที่นำเข้าก่อน migration 0008 อ่านได้เหมือนกัน (node เดียวกันนี้) จนกว่าจะนำเข้าซ้ำ

#### 2.10.2 กติกาความคืบหน้า (เก็บต่อ node ในตาราง `study_node_progress`; "เสร็จ" คำนวณทุกครั้ง ไม่เก็บค่า)
| node | เสร็จเมื่อ |
|---|---|
| `content` | ผู้เรียนกด "จบเนื้อหา" (`completed: true`) — การเปิดหรืออ่านถึงหน้าสุดท้ายยังไม่นับ |
| `quiz` | มีการทำ 1 ครั้งที่ถึงเกณฑ์ผ่าน (`passPct` ของ node ถ้าตั้งไว้ ไม่งั้น `quizPassPct` ของบท; `null` = ส่งครั้งเดียวก็ผ่าน) |
| `practice` | ผู้เรียนกดทำถูก/ทำผิดครบทุกข้อของชุด — **แสดงบนวงกลมเท่านั้น ไม่นับต่อบท/ดาว/จุดอ่อน** |

- **บทเสร็จ** = ทุก node เนื้อหาเสร็จ **และ** ทุก node Quiz ที่มีโจทย์เผยแพร่แล้วผ่าน (Quiz ที่ไม่มีโจทย์ไม่ถูกเรียกร้อง — ไม่ให้บทค้างตลอดไป); บทที่ไม่มี node เนื้อหาเลยไม่มีวัน "เสร็จ"
- node `now` มีวงเดียวทั้งวิชา = เนื้อหา/Quiz ตัวแรกที่ยังไม่เสร็จของบทแรกที่ยังไม่เสร็จ (ข้าม Practice); วงอื่นที่ยังไม่เสร็จ = `todo`

#### 2.10.3 Endpoint
`GET /subjects/:subjectId/lessons/:no/nodes/:nodeId` (`:no` = เลขบท หรือ `current`) — เปิดวงกลม 1 วง (GET นี้ไม่เขียนข้อมูล; ไม่มีเฉลยเสมอ)
```json
{
  "success": true,
  "subject": { "id": "sci", "title": "วิทยาศาสตร์", "eyebrow": "…", "hue": "emerald", "emoji": "🔬", "lessonsTotal": 4 },
  "lesson": { "subjectId": "sci", "no": 2, "title": "กรด-เบสเบื้องต้น", "unit": { "no": 1, "title": "…" }, "estimatedMin": 15, "status": "now" },
  "node": {
    "id": "sci-n03", "type": "content", "title": "pH และกระดาษลิตมัส", "status": "now", "pageCount": 3,
    "progress": { "pageCount": 3, "pageReached": 1, "completedAt": null },
    "pages": [ { "title": "ค่า pH", "blocks": [ { "type": "paragraph", "text": "…" } ] } ]
  },
  "nav": { "prev": { "lessonNo": 1, "lessonTitle": "…", "nodeId": "sci-p01", "type": "practice", "title": "…" },
           "next": { "lessonNo": 2, "lessonTitle": "…", "nodeId": "sci-n04", "type": "content", "title": "…" } }
}
```
- `node.pages` มีเฉพาะ node `content` (แต่ละหน้า `title` เป็น `null` ได้, `blocks` ≥ 1 บล็อก ชนิดเดียวกับข้อ 2.4); node `quiz` มี `quiz: { available, questionCount, passPct }` แทน และ node `practice` มี `practice: { total, byLevel }`
- `nav.prev/next` = วงก่อน/หลังในลำดับของทั้งวิชา (ต่อข้ามบทได้) หรือ `null`
- ไม่พบ node / บทหรือหน่วยยังไม่ Published / node ไม่ได้อยู่ในบทนี้ → `404`

`PUT /subjects/:subjectId/lessons/:no/nodes/:nodeId/progress` — เฉพาะ node `content`
```json
{ "page": 1, "completed": true }
```
- `page` = หน้าที่กำลังอ่าน (เลข 0 เริ่มที่หน้าแรก, ต้องอยู่ในช่วง `0 … pageCount−1`); Backend เก็บ **หน้าที่ไกลที่สุด** (ย้อนกลับไม่ลดค่า) ไว้ให้เปิดใหม่แล้วต่อจากหน้าเดิม
- `completed: true` = จบเนื้อหา (เก็บเวลาแรกที่จบไว้ ครั้งต่อไปไม่เปลี่ยน), `false` = เอาเครื่องหมายกลับ (ไม่ลดหน้า), ไม่ส่ง = ไม่แตะ; ต้องส่งอย่างน้อยหนึ่งอย่าง ไม่งั้น `400`
- → `{ "success": true, "progress": { "status", "contentReadAt", "quiz", "practice", "nodes": [ { "id", "type", "status", "progress" } ], "current": { "lessonNo", "nodeId", "type" } | null } }`
- node ที่ไม่ใช่ `content` → `404`; หน้านอกช่วง/ชนิดข้อมูลผิด → `400`

#### 2.10.4 สื่อ (ภาพ / วิดีโอ)
- **ในเนื้อหา**: บล็อก `figure` (`kind: image|video`, `url`, `alt` (บังคับเมื่อเป็นภาพ), `caption`)
- **ในโจทย์** (Quiz, Practice, Mock): `media: [ { kind, url, alt, caption } ]` ไม่เกิน 3 ชิ้นต่อข้อ — แสดงใต้ข้อความโจทย์ และในหน้าเฉลยเมื่อทำเสร็จ
- **ในตัวเลือก** (mcq): `choices[].image = { url, alt }` (`text` ยังบังคับ เป็นป้ายของตัวเลือก)
- `url`: `https://…` หรือไฟล์ของเว็บเองใต้ `assets/` (ไม่มี `..`, ไม่ขึ้นต้นด้วย `/`) — `http://`, `javascript:`, `data:` ถูกปฏิเสธตอนนำเข้า (`URL_NOT_ALLOWED`) และ Frontend ตรวจซ้ำก่อนแสดง
- วิดีโอ: ไฟล์ `.mp4 .webm .ogg .mov` เล่นในหน้า; ลิงก์ YouTube (`watch?v=`, `youtu.be`, `/embed/`, `/shorts/`) และ Vimeo ถูกฝังด้วย `youtube-nocookie.com` / `player.vimeo.com` พร้อม `sandbox` (รองรับ `?t=` เวลาเริ่ม); ลิงก์วิดีโอเว็บอื่นเป็นปุ่มเปิดแท็บใหม่ (ไม่ฝัง)
- ภาพที่ใช้ในโจทย์ **ต้องไม่มีข้อความที่เฉลยคำตอบอยู่ในภาพ** (ผู้เขียนรับผิดชอบ) และข้อความ `alt` ควรบอกสิ่งที่เห็น ไม่ใช่คำตอบ

---

### 2.11 รางวัล: EXP และดาว (v2.2, migration 0010)

กติกา (ตั้งค่าได้จากไฟล์เนื้อหาทั้งหมด ค่าเริ่มต้นอยู่ในตาราง):

| กิจกรรม | EXP ที่ได้ | ตั้งที่ไหน (ค่าเริ่มต้น) |
|---|---|---|
| เนื้อหา (`content`) | `exp` ของ node เมื่อกด "จบเนื้อหา" | `node.exp` (10) |
| Quiz (`quiz`) | **ทุกข้อที่ตอบถูก** ได้ `exp` ของข้อนั้น + `exp` ของชุดเมื่อทำเสร็จ (ได้แม้ไม่ถูกสักข้อ ขอแค่ตอบอย่างน้อย 1 ข้อ) | `question.exp` (5) + `node.exp` (10) |
| Practice (`practice`) | `exp` ของ node เมื่อให้ผล (ถูก/ผิด) **ครบทุกข้อของชุด** (ถือว่าทบทวนเรียบร้อย) | `node.exp` (10) |
| Mock Exam | **ทุกข้อที่ตอบถูก** ได้ `exp` ของข้อนั้น + `exp` ของ Mock เมื่อทำเสร็จ (ได้แม้ไม่ถูกสักข้อ ขอแค่ตอบอย่างน้อย 1 ข้อ; หมดเวลาแล้วระบบส่งให้ก็นับ) | `question.exp` (5) + `mock.exp` (20) |

- **ครั้งแรก** ที่ผู้เรียนทำวงกลมนั้นเสร็จ ได้เต็ม; **ทุกครั้งต่อไปได้ครึ่งเดียว** (ปัดเศษลง) เสมอ — คำนวณจาก EXP ที่ครั้งนั้นจะได้เต็ม ๆ (Quiz/Mock: ข้อถูกของครั้งนั้น + EXP ตอนทำเสร็จ แล้วหารสอง)
- เนื้อหา/Practice ไม่มีผลลัพธ์ต่อครั้ง จึงกันการกดซ้ำถี่: ทำเสร็จซ้ำภายใน **2 นาที** ไม่ได้ EXP (`reward: null`)
- **ดาวมาจาก Mock Exam เท่านั้น**: `ดาวพื้นฐาน = round(maxStars × ตอบถูก / จำนวนข้อ)` (= เปอร์เซ็นต์ที่ตอบถูก) แล้วบวกโบนัสเวลา `round(ดาวพื้นฐาน × timeBonusPct/100 × สัดส่วนเวลาที่เหลือ)` (หมดเวลา = 0, ไม่ถูกสักข้อ = 0 ดาว) ดาว **ไม่ถูกหาร** เมื่อทำซ้ำ ค่าเดิม `starValue` ของโจทย์ไม่ใช้แล้ว (ยังรับในไฟล์เพื่อให้ไฟล์เก่านำเข้าได้)
- เลเวลคิดจาก EXP รวม: เลเวล n ต้องมี `50 × (n−1)²` EXP (50, 200, 450, 800 …)
- ทุกรางวัลเป็นหนึ่งแถวใน `study_rewards` (บัญชีรายการ ไม่แก้ไข): ยอดรวมเป็นผลรวมของแถว; การส่งผลของ Quiz/Mock ซ้ำ (กดสองครั้ง) ได้รางวัลครั้งเดียว (`UNIQUE(student_id, kind, ref_id)`) ดาวของ Mock ที่ทำก่อน migration ถูกคัดลอกเป็นแถว `legacy_mock` (ไม่ถือเป็น "ครั้งแรก")

**รูป `reward`** (ใส่มากับผลของกิจกรรมที่จบ; `null` = ไม่ได้อะไร):
```json
{ "exp": 25, "baseExp": 25, "firstTime": true, "halved": false, "stars": 0,
  "parts": { "answers": 10, "completion": 15 },
  "levelUp": { "from": 1, "to": 2 },
  "totals": { "exp": 125, "stars": 12, "level": { "level": 2, "from": 50, "to": 200, "pct": 50, "toNext": 75 } } }
```
- `parts` = EXP เต็มก่อนหาร ประกอบด้วยอะไร (`answers` = จากข้อที่ตอบถูก, `completion` = ตอนทำเสร็จ) มีเฉพาะ Quiz/Mock และเฉพาะคำตอบของคำขอที่จ่ายรางวัลจริง; `levelUp` = `{ from, to }` เมื่อรางวัลนี้พาผู้เรียนข้ามเลเวล (ไม่มี = `null`) **ไม่ส่งซ้ำ** เมื่อเปิดผลของครั้งที่เสร็จไปแล้วอีกครั้ง (กันเล่นแอนิเมชันเลื่อนเลเวลซ้ำ)
- `PUT …/nodes/:nodeId/progress` → `{ progress, reward }` (`reward` เฉพาะเมื่อส่ง `completed: true`)
- `POST /quiz-attempts/:id/submit` → `{ result, node, lesson, current, reward }` (ส่งซ้ำได้ `reward` เดิมกลับมา)
- `PUT …/practice/:questionId/result` → `{ summary, reward }` (`reward` เฉพาะตอนข้อสุดท้ายของชุดได้ผลเป็นครั้งแรกของรอบนั้น; เปลี่ยนผลทีหลังไม่ได้เพิ่ม)
- Mock: `result.reward` (ทั้งตอนส่งและตอนเปิดดูผลย้อนหลัง) พร้อม `starsBase / starsTimeBonus / starsEarned` เดิม
- **EXP ก่อนเริ่ม (ให้ผู้เรียนเห็นว่าอย่างน้อยจะได้เท่าไร):** `GET /subjects/:id` และ `GET …/nodes/:nodeId` → ทุก node มี `reward: { exp, min, repeat }` — `exp` = EXP **สูงสุดที่วงนี้ให้ได้ตอนนี้** (Quiz = `exp` ของชุด + ข้อที่ให้ EXP สูงสุด `questionCount` ข้อ), `min` = **ขั้นต่ำ** (ทำเสร็จก็ได้เท่านี้ = `exp` ของชุด); ถ้าเคยได้รางวัลวงนี้แล้ว `repeat: true` และทั้งสองค่าเป็นครึ่งเดียวแล้ว
- `POST …/quiz-attempts` → `attempt.reward: { min, max, repeat }` ของชุดที่เพิ่งสุ่ม (ขั้นต่ำ = EXP ของชุด, สูงสุด = บวกทุกข้อที่สุ่มได้ถูกหมด)
- `POST /quiz-attempts/:id/answer` → `feedback.exp` = EXP ที่ข้อนี้ให้เมื่อตอบถูก (เต็มค่า ผิด = 0) หน้าเรียนใช้นับ EXP สะสมระหว่างทำ (ทำซ้ำแสดงครึ่งเดียว)
- `GET /subjects/:id/mock` → `mock.exp` (EXP ตอนทำเสร็จ), `mock.stars.max` (= `maxStars`) และ `mock.reward: { min, max, repeat }` (ขั้นต่ำ = `mock.exp`, สูงสุด = บวกข้อที่ให้ EXP สูงสุดที่สุ่มได้ตามแพลน; ทำซ้ำครึ่งเดียว)
- `GET /progress` → `rewards: { exp, stars, level }` (EXP/ดาวรวมของผู้เรียนคนนั้นเท่านั้น; การจัดอันดับระหว่างผู้เรียนอยู่ที่ `GET /ranking` ข้อ 2.13)
- ถ้ายังไม่ได้รัน migration 0010: ทุกหน้าเรียนทำงานตามปกติ แต่ `reward` เป็น `null`, `nodes[].reward` ไม่มี, `rewards` เป็น 0 และดาวของ Mock ใช้ค่าสูงสุดเริ่มต้น 10

**ไฟล์นำเข้า**: `node.exp` (ทุกชนิดของ node), `question.exp`, `mock.exp`, `mock.maxStars` — จำนวนเต็ม 0–1000 (`maxStars` 1–100); ค่าเริ่มต้นถูกเก็บลงข้อมูลตอนนำเข้า (เปลี่ยนค่าเริ่มต้นในโค้ดภายหลังไม่กระทบเนื้อหาเดิม)

### 2.12 รูปแบบการตอบของโจทย์ Quiz / Mock (v2.3, migration 0012)

โจทย์ `kind: "mcq"` (ใช้ใน Quiz / Mock) มีฟิลด์ **`format`** บอกวิธีตอบ — ไม่ใส่ = `choice` (เลือก 1 ข้อ เหมือนเดิมทุกอย่าง) Practice ยังเป็น `kind: "open"` ไม่มี format

| `format` | ผู้เรียนทำอะไร | `answer` ที่ส่ง | ให้คะแนนอย่างไร (0–1) |
|---|---|---|---|
| `choice` | เลือก 1 ข้อ | id ตัวเลือก | 1 ถ้าตรง |
| `truefalse` | จริง / เท็จ (การ์ด 2 ใบ ปัดได้) | `"t"` หรือ `"f"` | 1 ถ้าตรง |
| `multi` | ติ๊กทุกข้อที่ถูก | `["a","c"]` | (ติ๊กถูก − ติ๊กผิด) ÷ จำนวนข้อที่ถูก ไม่ต่ำกว่า 0 |
| `match` | จับคู่ซ้าย–ขวา (แตะซ้าย แล้วแตะขวา) | `{ "l1": "r3", "l2": "r1" }` | คู่ที่ถูก ÷ จำนวนรายการฝั่งซ้าย |
| `order` | แตะเรียงลำดับ | `["o2","o1","o3"]` | ตำแหน่งที่ถูก ÷ จำนวนขั้นตอน |
| `categorize` | จัดแต่ละใบเข้ากลุ่ม | `{ "i1": "g2", "i2": "g1" }` | ใบที่อยู่กลุ่มถูก ÷ จำนวนใบ |
| `fill` | แตะคำจากคลังคำใส่ช่องว่าง | `["w3", null]` (หนึ่งค่าต่อช่อง) | ช่องที่ถูก ÷ จำนวนช่อง |
| `numeric` | พิมพ์ตัวเลข | ข้อความที่พิมพ์ `"3,5"` | 1 ถ้าอยู่ในความคลาดเคลื่อนของเฉลย ไม่งั้น 0 |

- **"ถูก" (`isCorrect`) = คะแนนเต็ม 1 เท่านั้น** — ใช้กับจำนวนข้อที่ถูกของ Quiz/Mock, ผ่านเกณฑ์, เปอร์เซ็นต์, **ดาว**, ประวัติและจุดอ่อน; **EXP ของข้อ = `floor(exp × คะแนน)`** (ได้บางส่วนก็ได้ EXP ส่วนนั้น) `feedback.exp` และ `reward.parts.answers` คิดตามนี้
- ตัวเลข: รับเลขไทย (๓.๕), จุลภาคทศนิยม (`3,5` = 3.5), จุลภาคหลักพัน (`1,000` = 1000), เครื่องหมาย `−`; พิมพ์ไม่เป็นตัวเลข → `400`
- ตอบผิดรูป (id ไม่มีอยู่ในข้อ, id ซ้ำ, รูปร่างผิด) → `400` ไม่บันทึกอะไร; Quiz ตอบรายข้อได้ครั้งเดียว (คำตอบแรกเป็นที่สุด) Mock แก้ได้จนส่ง
- **โจทย์ที่ส่งให้หน้าเว็บไม่มีเฉลยเสมอ** และเรียงลำดับที่ไม่เผยเฉลย: ฝั่งขวาของจับคู่ ขั้นตอนของเรียงลำดับ การ์ดของจัดกลุ่ม และคลังคำของเติมคำ ถูกสับตอนนำเข้าไฟล์ (id ก็ถูกตั้งหลังสับ จึงไม่บอกลำดับที่ถูก)

**โจทย์ที่ส่งให้หน้าเว็บ** (Quiz `attempt.questions[]`, Mock `attempt.questions[]`): ทุกข้อมี `format`, `choices` (มีค่าเฉพาะ `choice` / `truefalse` / `multi`; รูปแบบอื่น `[]`) และ `spec`:
```json
{ "format": "match",      "spec": { "left": [{ "id": "l1", "text": "HCl" }], "right": [{ "id": "r1", "text": "กรดแก่" }] } }
{ "format": "order",      "spec": { "items": [{ "id": "o1", "text": "…" }] } }
{ "format": "categorize", "spec": { "groups": [{ "id": "g1", "text": "กรด" }], "items": [{ "id": "i1", "text": "น้ำมะนาว" }] } }
{ "format": "fill",       "spec": { "bank": [{ "id": "w1", "text": "100" }], "blanks": 2 } }   // text ของโจทย์มี [[1]] [[2]] ตรงช่องว่าง
{ "format": "numeric",    "spec": { "unit": "mol/L" } }
```

**เฉลยรายข้อ** (`feedback` ของ Quiz และแต่ละรายการของ `review` ใน Quiz/Mock): `format`, `score`, `isCorrect`, และ
- `choice` / `truefalse`: `yourChoiceId`, `correctChoiceId` (เหมือนเดิม; `truefalse` ใช้ `"t"` / `"f"`)
- รูปแบบอื่น: `yourAnswer` (คำตอบที่บันทึกไว้ ในรูปเดียวกับ `answer`; `null` = ไม่ได้ตอบ) และ `correct` (เฉลยในรูปเดียวกัน; `numeric` = `{ "value": 3.5, "tolerance": 0.05, "unit": "mol/L" }`)
- `review` มี `choices` / `spec` ของข้อนั้นมาด้วย หน้าทบทวนจึงวาดได้โดยไม่ต้องขอเพิ่ม

**ไฟล์นำเข้า** (ข้อ 3.1) — ฟิลด์ของโจทย์ต่อรูปแบบ (ฟิลด์ของรูปแบบอื่นที่ใส่มาถูกข้ามพร้อมคำเตือน `IGNORED_FIELD`):

| `format` | ฟิลด์ | ข้อกำหนด |
|---|---|---|
| `truefalse` | `correct: true \| false` | `stem` คือข้อความที่ให้ตัดสิน |
| `multi` | `choices` (3–8), `correct: ["a","c"]` | เลือกถูกทุกข้อ = ได้ `ALL_CORRECT` เป็นคำเตือน |
| `match` | `pairs: [{ "left", "right" }]` (2–8 คู่), `extraRight: [...]` (ตัวหลอกฝั่งขวา ไม่เกิน 3) | ข้อความฝั่งขวา (รวมตัวหลอก) ต้องไม่ซ้ำกัน |
| `order` | `items: [...]` ตามลำดับที่ถูก (3–8) | ข้อความต้องไม่ซ้ำกัน |
| `categorize` | `groups: ["กรด","เบส"]` (2–4), `items: [{ "text", "group" }]` (3–12) | `group` ต้องตรงชื่อใน `groups`; ทุกกลุ่มต้องมีรายการ (`EMPTY_GROUP`) |
| `fill` | `stem` มี `[[1]]` `[[2]]`…, `blanks: ["100","0"]` (1–5), `distractors: [...]` (≤ 4) | ช่องว่างใน `stem` ต้องตรงกับจำนวนคำใน `blanks` (`BLANK_MARKERS`); คำทุกคำในคลังต้องไม่ซ้ำกัน |
| `numeric` | `answer: 3.5` (ตัวเลข ไม่ใช่ข้อความ), `tolerance: 0.05` (ไม่ใส่ = 0), `unit: "mol/L"` (ไม่บังคับ) | ความคลาดเคลื่อนเป็นค่าสัมบูรณ์ ± |

- รูปแบบใหม่ใช้กับ `quiz` / `mock` เหมือน `mcq` (`kind` ต้องเป็น `mcq`; ใช้ใน `practice` ไม่ได้ → `MCQ_NOT_PRACTICE`); `format` ที่ไม่รู้จัก → `BAD_FORMAT`; ต้องมี `explanation` เพื่อเผยแพร่ เหมือนเดิม
- นำเข้าซ้ำไฟล์เดิม = ไม่เปลี่ยนอะไร (การสับขึ้นกับ id ของโจทย์เท่านั้น) และโจทย์เลือก 1 ข้อเดิม **ไม่ถูกแตะ** (ไม่กลับเป็น Draft)
- แก้เนื้อหาโจทย์ที่มีคนทำไปแล้ว (เช่น เปลี่ยนลำดับของข้อ) ผลย้อนหลังของคนที่ทำไปแล้วอาจแสดงไม่ตรงกับเนื้อหาใหม่ — ถ้าต้องแก้ความหมาย ให้ใช้ id ใหม่
- ถ้ายังไม่ได้รัน migration 0012: ทุกข้อเป็น `choice` เหมือนเดิม และนำเข้าไฟล์ที่มีโจทย์รูปแบบใหม่ → `503 STUDY_NOT_READY` (ไม่เขียนอะไรเลย) — **รัน migration ก่อน deploy Worker และก่อนนำเข้าไฟล์**

---

### 2.13 อันดับดาว (Leaderboard) และการเลื่อนอันดับ (v2.4, migration 0013)

อันดับคิดจาก **ผลรวมดาวของทุกครั้งที่ทำ Mock** (บัญชีรายการ `study_rewards` ชุดเดียวกับ "ดาวสะสม" ในหน้า Home/Progress ไม่เก็บซ้ำ) — ทำ Mock ซ้ำได้ดาวเพิ่มทุกครั้ง (ดาวไม่ถูกหารตอนทำซ้ำ ตามข้อ 2.11) จึงเป็นอันดับของ "ดาวสะสม" ไม่ใช่ "คะแนนดีที่สุด"

- **โพเดียมและเลขอันดับเป็นของผู้ที่มีดาวแล้วเท่านั้น**; แต่รายชื่อใต้โพเดียมแสดง **ผู้เรียนทุกคนใน `users`** (v2.6) — คนที่ยังไม่มีดาวอยู่ท้ายสุด ไม่มีเลขอันดับ (`rank: null`) เรียงตามเลขประจำตัว; บัญชีแอดมินไม่ถูกนับเป็นผู้เรียน (ยกเว้นมีดาวในบัญชีรายการ)
- **ดาวเท่ากัน = อันดับเดียวกัน** (1, 2, 2, 4 …) ในกลุ่มที่เท่ากัน คนที่ถึงดาวนั้นก่อนอยู่ก่อน
- ยังเป็นอันดับตลอดกาล (ยังไม่มีซีซัน): ป้าย "ซีซัน 1" ในหัวเว็บเป็นของตัวอย่าง

**`GET /ranking`** (ต้องเข้าสู่ระบบ; ไม่ต้องมีสิทธิ์พิเศษ)
```json
{ "success": true, "available": true, "total": 42,
  "members": { "items": [ { "rank": 4, "name": "มาร์ค ม.", "avatar": "https://…", "stars": 91, "isMe": false },
                          { "rank": null, "name": "ใหม่ ก.", "avatar": "https://…", "stars": 0, "isMe": false } ],
                "count": 310, "offset": 0, "limit": 25, "hasMore": true },
  "top": [ { "rank": 1, "name": "สมชาย ใ.", "avatar": "https://…/api/avatar/preset/p03.svg?v=…", "stars": 128, "isMe": false } ],
  "me": { "rank": 7, "stars": 74, "name": "สมชาย ใจดี", "avatar": "https://…", "inTop": true,
          "toNext": { "stars": 4, "rank": 6 } } }
```
- `members` (v2.6) = **รายชื่อทุกคนถัดจากโพเดียม** ทีละหน้า: `GET /ranking?limit=25&offset=0` (`limit` ปกติ 25 สูงสุด 50; ค่าที่ไม่ใช่จำนวนเต็มไม่ติดลบ = ใช้ค่าเริ่มต้น); `offset` นับต่อจากโพเดียม (ผู้มีดาว 3 คนแรกหรือน้อยกว่านั้นถ้ามีไม่ถึง 3 คน) ไม่มีใครถูกข้ามหรือซ้ำ; `count` = จำนวนผู้เรียนทั้งหมดที่แสดงได้, `hasMore` = ยังมีหน้าถัดไป; เลข `rank` ต่อเนื่องข้ามหน้า (ดาวเท่ากันอันดับเดียวกันแม้คาบเกี่ยวรอยต่อหน้า)
- `top` = 10 อันดับแรก (เรียงตามดาว; **เฉพาะผู้มีดาว**; หน้าเว็บใช้ 3 ตัวแรกทำโพเดียม); `me.rank` เป็น `null` เมื่อยังไม่มีดาว; `me.toNext` = ต้องได้ดาวอีกกี่ดาวจึงจะขึ้นถึง **อันดับของคนที่อยู่เหนือเราอยู่ถัดไป** (ดาวเท่ากันก็ได้อันดับเท่าเขา) `null` เมื่อเป็นอันดับ 1 หรือยังไม่ติดอันดับ
- `available: false` (ยังไม่ได้รัน migration 0010 จึงไม่มีบัญชีรายการดาว) → `top: []`, `members.items: []` ไม่ใช่ error

**ความเป็นส่วนตัว** (ผู้เรียนส่วนใหญ่เป็นผู้เยาว์ จึงเปิดเผยเท่าที่จำเป็น)
- **ชื่อของผู้ใช้เองแสดงเต็มเสมอ และไม่มีทางซ่อน** (ตั้งใจ ไม่มีสวิตช์/endpoint ซ่อนชื่อ): `me.name`, แถวของตัวเองใน `top` (`isMe: true`), และ `result.ranking.me.name` เป็น "ชื่อ นามสกุล" เต็ม ส่งให้เจ้าของคนนั้นเท่านั้น
- คนอื่นเห็นเรา **ชื่อจริง + อักษรตัวแรกของนามสกุล** ("สมชาย ใ.") ไม่เห็นนามสกุลเต็ม เลขประจำตัว หรือ id ใด ๆ; ภาพที่คนอื่นเห็นเป็นภาพสำเร็จรูป (preset) หรือ DiceBear ที่เลือกไว้ **ไม่มีภาพถ่ายที่อัปโหลด** (ผู้ที่ใช้ภาพถ่ายจะถูกแสดงเป็น preset ของตัวเอง; ภาพของตัวเองในการ์ด `me` เป็นภาพจริงของตัวเอง)

**หลังส่ง Mock ที่ได้ดาว** — `POST /mock-attempts/:id/submit` → `result.ranking` (เฉพาะในคำตอบของคำขอที่ให้ดาวจริง ครั้งเดียว; เปิดผลซ้ำทีหลังเป็น `null` เหมือน `levelUp`):
```json
{ "before": { "stars": 3, "rank": 5 }, "after": { "stars": 14, "rank": 2 }, "moved": 3, "entered": false, "total": 40,
  "me": { "name": "สมชาย ใจดี", "avatar": "https://…" },
  "passed": [ { "name": "เอ ก.", "avatar": "https://…", "stars": 9 } ] }
```
- `moved` = อันดับที่ขึ้น (`before.rank − after.rank`; `null` เมื่อ `entered`), `entered` = เพิ่งได้ดาวแรกและติดอันดับเป็นครั้งแรก, `passed` = คนที่เคยอยู่เหนือเราและตอนนี้อยู่ใต้เรา ใกล้เราที่สุดไม่เกิน 3 คน (ตามกติกาชื่อ/ภาพข้างบน: ชื่อย่อ); คนที่ดาวเท่ากับเราตอนนี้ไม่นับว่าถูกแซง
- `null` เมื่อดาวไม่เพิ่ม (ไม่ถูกสักข้อ) หรือไม่มีบัญชีรายการดาว; **ดาวเพิ่มแต่อันดับเท่าเดิม** ได้ `moved: 0` (หน้าเว็บข้ามหน้าเลื่อนอันดับ)
- หน้าเว็บ: หน้า Progress แสดงตารางจริงแทนของตัวอย่าง (`js/study-ranking.js`) — โพเดียม 3 อันดับแรกเป็น SVG (ขั้นทอง/เงิน/ทองแดงมีแอนิเมชัน), แถวของตัวเองเด่นกว่าคนอื่นเล็กน้อย และมี "แถบชื่อของฉัน" ลอยเหนือ navbar ตลอด (ไม่มีปุ่มปิด); หน้าสรุป Mock มีหน้า "เลื่อนอันดับ" ต่อจากหน้าดาว (ตัวเลขอันดับนับลง คนที่แซงเลื่อนลง ตัวเราเลื่อนขึ้น) เฉพาะเมื่อ `entered` หรือ `moved > 0`
- ข้อจำกัดที่รู้: คำนวณอันดับจากการรวมบัญชีรายการทั้งตารางทุกครั้งที่เรียก (มีดัชนี `idx_study_rewards_stars`) เหมาะกับขนาดโรงเรียน ถ้าผู้เรียนเป็นหมื่นคนควรแคชผล


### 2.14 Streak (เรียนต่อเนื่อง) เก็บใน DB — v2.7, migration 0018

Streak เก็บที่ตาราง `study_streaks` (แถวเดียวต่อผู้เรียน) จึงเหมือนกันทุกอุปกรณ์ที่ล็อกอินด้วยบัญชีเดียวกัน — ไม่ใช้ localStorage

- **วัน** = วันตามปฏิทินเวลาไทย (UTC+7); ทำกิจกรรมที่นับอย่างน้อย 1 อย่างในวัน = วันนั้นนับ; ขาดไป 1 วันเต็ม = เริ่มนับใหม่จาก 1 (ค่าสูงสุดเดิมเก็บไว้)
- **อะไรนับ:** ตอบข้อ Quiz (ที่ระบบตรวจ), จบ Quiz, จบ Mock, ทำเครื่องหมายข้อ Practice, อ่านถึงหน้าในบท / ทำเครื่องหมาย "อ่านแล้ว"; **ไม่นับ** การเปิดหน้า, การเริ่ม Quiz/Mock ที่ยังไม่ได้ทำอะไร, การยกเลิก "อ่านแล้ว" และคำขอที่ล้มเหลว (กำหนดที่ `STREAK_ROUTES` ใน routes.js)
- **เขียนแบบอะตอมิก:** คำสั่ง upsert เดียว (`WHERE last_day < วันนี้`) → สองอุปกรณ์พร้อมกัน/กดซ้ำนับวันเดียว และคำขอเก่าที่มาช้าไม่ทำให้ streak ถอยหลัง; การนับ streak ล้มเหลวไม่ทำให้คำตอบ Quiz/Mock ล้ม
- **`GET /progress` → `streak`:** `{ current, longest, activeToday, atRisk, lastDay }` — `current` นับเมื่อวันสุดท้ายคือวันนี้หรือเมื่อวาน (ไม่เช่นนั้น 0), `atRisk` = ทำล่าสุดเมื่อวานและวันนี้ยังไม่ทำ (หน้าเว็บเตือน "อย่าให้ขาด!"), `streak: null` เมื่อยังไม่ได้ migrate 0018 (หน้าเว็บแสดง "—" ไม่ใช่ 0)
- **เติมไฟ:** คำขอที่ทำให้วันนี้ถูกนับ **เป็นครั้งแรกของวัน** ตอบ `streakUp: { current, longest, extended }` เพิ่มมาด้วย (ครั้งที่สองของวัน/สองเครื่องพร้อมกัน/คำขอที่ล้มเหลว ไม่มี); หน้าเว็บ (`study-api.js` → เหตุการณ์ `study:streak` → `study-streak-fx.js`) เล่นแอนิเมชันเปลวไฟติด + ป้าย "ได้รับไฟแล้ววันนี้!" และการ์ด Streak ของ Home/Progress เป็น **ไฟมอด** (เทา) จนกว่าจะทำกิจกรรมแรกของวัน แล้วเป็น **ไฟติด**
- **ข้อจำกัดที่รู้:** ไม่ย้อนนับจากประวัติเดิม — ทุกคนเริ่มจาก 0 และ streak เริ่มนับจากกิจกรรมแรกหลัง migrate

`GET /progress` → `exam` (v2.8) = **สอบที่ใกล้ที่สุดของผู้เรียน** จากข้อมูลจริงเท่านั้น: สอบของห้อง (ตาราง `homework` ชนิด `e` ที่มอบให้ทุกคนหรือเลขที่ของผู้เรียน ไม่นับที่เก็บแล้ว/ที่ผู้เรียนซ่อน) และสอบที่ผู้เรียนเพิ่มเองในแอปการบ้าน (`personal_tasks` ชนิด `e`); เอาอันที่เร็วกว่า; สอบ "วันนี้" ยังนับจนจบวัน (เวลาไทย); `daysLeft` 0 = วันนี้, 1 = พรุ่งนี้; `source` = `class` | `personal`; ไม่มีสอบ = `null` (หน้าเว็บแสดง "ยังไม่มีสอบที่กำหนดไว้" ไม่ใช่ตัวอย่าง); ไม่ต้องมี migration (อ่านตารางเดิม ทนต่อตารางที่ยังไม่มี)

### 2.15 สถานะกำลังโหลดของหน้าเว็บ (v2.7)

ช่องข้อมูลของหน้าที่ดึงจาก API ใช้ได้ **เฉพาะ 3 แบบ** (css/loading.css): skeleton (`.skl`, `.ld-e:empty`, `.bar.ld`), วงกลมหมุน (`.spin`), เส้นวิ่งไปมา (`.ldbar`) — และ **HTML ต้องไม่มีข้อมูลเสมือนใด ๆ** (ตัวเลข ชื่อ รูป การ์ดบทเรียน/ข้อสอบตัวอย่าง) มีเทสต์ตรวจ (`test/study-loading.test.mjs`); โหลดไม่ได้ → ช่องเป็น "—" + แถบแจ้ง "โหลดข้อมูลไม่สำเร็จ" พร้อมปุ่มลองใหม่ ไม่เอาค่าตัวอย่างมาแทน; ผู้ใช้ตั้งลดการเคลื่อนไหว = หยุดวิ่ง/หมุน
- การ์ด "สอบใกล้ถึง" ของหน้าแรกกลับมาแล้วด้วยข้อมูลจริง (`exam` ข้างบน) — ค่าตัวอย่างเดิม (กลางภาค คณิต ม.5 ฯลฯ) ไม่กลับมา
- โหมด `?demo=1` ไม่มีผลกับหน้า Home / Subjects / Progress อีกแล้ว (หน้าพวกนี้ใช้ข้อมูลจริงเสมอ)

### 2.16 AI Tutor — คุยด้วยเสียง/กล้อง/ไฟล์กับ Gemini 3.8 Live (v2.8, migration 0040)

**แนวคิด:** เสียงเป็น WebSocket ที่เปิดค้างตลอดการคุย จึงไม่ผ่าน Worker — หน้าเว็บคุยกับ Google โดยตรงด้วย **token ใช้ครั้งเดียว** ที่ Backend ขอจาก Google (`POST /v1beta/auth_tokens`)
ผูกกับโมเดลและคำสั่งของ Tutor (`liveConnectConstraints`) คีย์ API ไม่ออกจาก Worker เลย Backend ตรวจแพลนและเครดิตก่อนให้ token และหักเครดิตตามจำนวน token ที่หน้าเว็บรายงานกลับมา

| | |
|---|---|
| โมเดลหลัก (โหมด `live`) | `gemini-3.8-live` — ไม่ตั้งระดับการคิด |
| โหมด Extended (`extended`) | `gemini-3.8-live-extended-thinking` — `thinkingLevel` MEDIUM; ราคาต่อ token เท่ากับโมเดลหลักตามหน้าราคาของ Google |
| สิทธิ์ | `study.ai_tutor`: FREE ปิด, PLUS 5 ครั้ง/วัน, MAX 10 ครั้ง/วัน (ค่าใน `featureRegistry.js`); "ครั้ง" นับเมื่อรอบแรกถูกหักเครดิต — เริ่มแล้วต่อไม่ติดไม่เสียสิทธิ์ |
| สวิตช์ | ปิดจนกว่า Worker ตั้ง `STUDY_TUTOR="on"` (Preview เปิดแล้วใน `wrangler.jsonc`, Production ไม่มีบรรทัดนี้) |
| คีย์ | `GEMINI_LIVE_API_KEY` ก่อน ไม่มีใช้ `GEMINI_API_KEY` (แนะนำแยกคีย์แบบจ่ายเงิน: ดูหมายเหตุความเป็นส่วนตัวท้ายข้อ) |
| ความยาว | ครั้งละไม่เกิน 30 นาที; อัตโนมัติต่อสายใหม่ด้วย session resumption; บีบบริบท (sliding window) เพื่อให้คุยพร้อมกล้องได้เกิน 2 นาที |

**เครดิต** (กระเป๋าเดียวกับ LYNX: `lynx_wallet_periods`, ธุรกรรม `source = "study_tutor"`, สรุปที่ `raw_ai_usage` `product = "study_tutor"` 1 แถวต่อการคุย):
`เครดิตของรอบ = (prompt × 0.15 + (response + thoughts) × 0.60) × 1.25` ปัดขึ้น — น้ำหนัก 0.15/0.60 คือของแชท LYNX (`CREDIT_WEIGHTS`) คูณ 1.25 (`TUTOR_CREDIT_MULTIPLIER` ปรับได้ 1–5)
- "รอบ" = ตัวเลข `usageMetadata` ที่ Google ส่งมากับ `turnComplete`; `prompt` เป็นบริบททั้งก้อนของรอบนั้น (Gemini Live คิดบริบทใหม่ทุกรอบ — ข้อมูลจากชุมชนผู้ใช้ Google ยังไม่ใช่เอกสารทางการ **ต้องเทียบกับบิลจริงบน Preview**)
- ป้องกันตัวเลขที่หน้าเว็บส่งมา: เลขรอบ (`seq`) ต้องเพิ่มขึ้นเสมอ (ส่งซ้ำไม่หักซ้ำ), ต่อรอบไม่เกิน 4,000 เครดิต, ต่อรายงานไม่เกิน 12,000, ขั้นต่ำ **120 เครดิต/นาที** ที่เปิดคุยอยู่ (20 วินาทีแรกฟรี), เปิดได้ทีละ 1 การคุย, เริ่มได้ไม่เกิน 20 ครั้ง/ชั่วโมง, token ของ Google หมดอายุ 34 นาที
- เริ่มได้เมื่อเหลืออย่างน้อย 1,500 เครดิต; หยุดเมื่อเหลือน้อยกว่า 150 หรือครบ 30 นาที (`stop: true`)
- การคุยที่หน้าเว็บหายไป (ปิดแท็บ) ถูกปิดโดย cron ทุก 5 นาที (หรือตอนเริ่มครั้งใหม่) และคิดขั้นต่ำตามเวลาที่หน้ายังรายงาน

**Endpoint** (cookie + CSRF ตามปกติ, ข้อความผิดพลาดเป็นภาษาไทย):

| | |
|---|---|
| `GET /tutor` | `{ open, allowed, canStart, blocked: null\|"closed"\|"plan"\|"quota"\|"credits", conversations: {limit, used, period}, modes: [{id,label}], credits: {available, dailyLimit, usedToday, minToStart, perMinuteGuide, multiplier}, limits: {maxSessionMin, heartbeatMs} }` |
| `POST /tutor/sessions` | body `{ mode?: "live"\|"extended", subjectId?, lessonNo? }` → 201 `{ session: {id, mode, label, startedAt, maxSessionMs, heartbeatMs, expiresAt}, connection: {token, wsUrl, locked, setup, newSessionBy}, context: {subject, lesson}, credits }`. หน้าเว็บเปิด `wsUrl?access_token=<token>` แล้วส่ง `{ setup }` ตามที่ได้ (ถ้า `locked:false` Google ไม่รับ constraint: token ธรรมดา ใช้ `setup` เดิม). ข้อผิดพลาด: 403 `FEATURE_FORBIDDEN` (FREE), 429 `FEATURE_QUOTA_EXCEEDED`, 429 `INSUFFICIENT_CREDITS` (+`credits`), 429 `RATE_LIMITED`, 503 `TUTOR_DISABLED` / `TUTOR_NOT_CONFIGURED`, 502 `TUTOR_UNAVAILABLE`, 409 `TUTOR_SESSION_OPEN` |
| `POST /tutor/sessions/:id/usage` | body `{ turns: [{seq, prompt, response, thoughts}] }` (ว่าง = heartbeat ทุก 15 วินาที) → `{ session, ackSeq, charged, credits: {available, dailyLimit, usedToday}, stop, reason: null\|"credits"\|"time"\|"disabled"\|"ended", remainingMs }` — รอบที่ `seq ≤ ackSeq` หน้าเว็บทิ้งได้ |
| `POST /tutor/sessions/:id/end` | body `{ turns?, reason?: "client"\|"credits"\|"time"\|"error"\|"connect_failed" }` → `{ session: {status, creditsCharged, durationSec, turns, tokens}, ackSeq, credits }` (เรียกซ้ำได้) |

`GET /me` เพิ่ม `tutor: { open }` ให้หน้าเว็บรู้ว่าจะแสดงปุ่ม "คุยกับ AI Tutor" หรือไม่ (แพลนดูที่ `entitlements.aiTutor`)

**หน้าเว็บ:** `tutor.html` (+ `js/tutor-*.js`, `css/tutor.css`) — หน้าอิสระแบบ lesson/mock ไม่มีแถบล่างและไม่โหลดแชทลอย LYNX; ปุ่มทางเข้า: การ์ดในหน้าแรก และชิป "AI Tutor" ที่หัวหน้าบทเรียน (พา `s` `l` ไปด้วยให้ Tutor รู้ว่ากำลังเรียนบทไหน) — **ไม่มีใน Mock Exam**
- ไมค์: PCM 16 kHz; ลำโพง: PCM 24 kHz; กล้อง: ส่งเฟรมย่อ JPEG เมื่อภาพเปลี่ยนเท่านั้น (ทุกเฟรมอยู่ในบริบทและถูกคิดเครดิตซ้ำทุกรอบ); แนบ: รูป (ย่อเป็น JPEG), PDF (ดึงข้อความด้วย pdf.js ในเบราว์เซอร์), ไฟล์ข้อความ (ตัดไม่เกิน 8,000 ตัวอักษร)
- เนื้อหาบทสนทนาไม่ถูกเก็บที่ใดเลย (ไม่ลง DB ไม่ลงเบราว์เซอร์)

**หมายเหตุความเป็นส่วนตัว:** เสียง ภาพ และไฟล์ของนักเรียนถูกส่งให้ Google Gemini ถ้าใช้คีย์ระดับฟรีของ Google AI Studio ข้อมูลอาจถูก Google นำไปปรับปรุงผลิตภัณฑ์ — ควรใช้คีย์ของโปรเจกต์ที่เปิดบิล (`GEMINI_LIVE_API_KEY`) ก่อนเปิดให้นักเรียนจริง

### 2.17 คลิปสอน — Shorts + คลิปยาว แยกตามวิชา (v2.9, migration 0049)

รายละเอียดเต็ม (Admin API, ตัวอย่าง, กติกา, **ข้อขัดกับนโยบาย YouTube ที่ต้องตัดสินก่อนขึ้น Production**) อยู่ที่ [study-videos.md](study-videos.md)

| วิธี | เส้นทาง | สรุป |
|---|---|---|
| GET | `/videos?subject=&kind=short\|long&offset=&limit=` | `{ videos[], page {offset,limit,total}, subjects[] (มีคลิป + counts), quota }` เฉพาะคลิปที่เผยแพร่ ไม่มีรหัส YouTube |
| GET | `/videos/:videoId` | `{ video, quota }` |
| POST | `/videos/:videoId/play` | ตรวจสิทธิ์รายวัน (FREE: Shorts 10 / คลิปยาว 5 ต่อวัน, คลิปเดิมในวันเดียวกันนับครั้งเดียว) → `{ video, source {type:'b2', url, posterUrl} หรือ {type:'youtube', id}, resumeAt, counted, quota }` · 429 `FEATURE_QUOTA_EXCEEDED` · 403 `FEATURE_FORBIDDEN` · 503 `VIDEO_STORAGE_NOT_READY` (คลิป B2 แต่ Worker ยังไม่ได้ตั้งค่า) |
| PUT | `/videos/:videoId/progress` body `{ position, ended? }` | `{ progress, completedNow, reward }` · ดูจบ = เครดิต ≥ 90% และถึง 5 วินาทีสุดท้าย (เครดิตต่อรายงาน ≤ เวลาจริง × 2 + 3 วิ) · EXP ที่แอดมินตั้งจ่ายครั้งเดียวตอนดูจบครั้งแรก · 409 `VIDEO_NOT_STARTED` |

- `video.progress = { positionSec, watchedSec, pct, completed, completedAt }`, `video.expEarned` = EXP ที่ได้ไปแล้ว (null = ยังไม่ได้), `quota.short/long = { allowed, limit (null = ไม่จำกัด), used, left }`
- `GET /subjects/:id` มี `videos: { short, long }` (จำนวนคลิปที่เผยแพร่; null ถ้ายังไม่รัน 0049) · `GET /progress` และ EXP รวมนับ EXP จากคลิปด้วย
- การดูคลิปไม่นับ Streak
- Admin: `GET|POST /admin/subjects/:subjectId/videos`, `GET|PUT|DELETE /admin/subjects/:subjectId/videos/:id`, `POST /admin/subjects/:subjectId/videos/:id/status {to}` (cookie admin + CSRF) — สร้างเป็น draft เสมอ, DELETE = archive

---

## 3. ผู้ดูแล (`requireAdmin`; ทุก endpoint เป็น POST + CSRF)

### 3.1 `POST /admin/import`
นำเข้าหนึ่งวิชาต่อครั้ง (ไฟล์ JSON เดียว) — **เข้าเป็น `draft` เสมอ ไม่เผยแพร่เอง**

```json
{
  "dryRun": true,
  "subject": {
    "id": "sci", "no": 1, "title": "วิทยาศาสตร์", "eyebrow": "วิชาที่ 1 • วิทยาศาสตร์",
    "description": "…", "objectives": ["…"], "level": "ม.ปลาย", "metaText": "…", "hue": "emerald", "emoji": "🔬",
    "units": [
      { "id": "sci-u1", "title": "…",
        "lessons": [
          { "id": "sci-l01", "no": 1, "title": "…", "summary": "…", "estimatedMin": 15,
            "quizSize": 5, "quizPassPct": 50,
            "nodes": [
              { "id": "sci-n01", "type": "content", "title": "สสารและ 3 สถานะ",
                "pages": [
                  { "title": "สสารคืออะไร", "blocks": [ { "type": "paragraph", "text": "…" }, { "type": "figure", "kind": "image", "url": "assets/study/sci/states.svg", "alt": "…", "caption": "…" } ] },
                  { "title": null, "blocks": [ { "type": "figure", "kind": "video", "url": "https://youtu.be/…", "caption": "…" } ] }
                ] },
              { "id": "sci-z01", "type": "quiz", "title": "Quiz: สถานะของสสาร", "quizSize": 4, "passPct": 60 },
              { "id": "sci-p01", "type": "practice", "title": "ฝึก: สถานะของสสาร" }
            ] }
        ] }
    ],
    "mock": { "id": "sci-mock", "title": "…", "questionCount": 10, "durationMin": 20, "passMarkPct": null, "timeBonusPct": 25 },
    "questions": [
      { "id": "sci-q001", "kind": "mcq", "lessonNo": 1, "node": "sci-z01", "uses": ["quiz", "mock"],
        "difficulty": "easy", "topic": "กรด-เบส", "tier": "standard", "starValue": 1,
        "stem": "…", "media": [ { "kind": "image", "url": "assets/study/sci/q1.svg", "alt": "…", "caption": null } ],
        "choices": [ { "id": "a", "text": "…" }, { "id": "b", "text": "…", "image": { "url": "https://…", "alt": "…" } } ],
        "correct": "b", "explanation": "…" },
      { "id": "sci-q050", "kind": "open", "lessonNo": 1, "node": "sci-p01", "uses": ["practice"],
        "difficulty": "medium", "topic": "…", "tier": "standard", "starValue": 0,
        "stem": "…", "solution": "…" }
    ]
  }
}
```
กติกาของ node และสื่อ (v2):
- บทเขียนได้ 2 แบบ: `blocks` (เนื้อหาชุดเดียวหน้าเดียว แบบ v1) **หรือ** `nodes` (ใช้ `nodes` ถ้าใส่ทั้งคู่ — `blocks` ถูกข้ามพร้อมคำเตือน `IGNORED_FIELD`); `nodes` ต้องไม่เกิน 30 รายการ
- node `content`: `pages` 1–40 หน้า (แต่ละหน้า `blocks` 1–100 บล็อก) หรือใช้ `blocks` แทน `pages` เมื่อมีหน้าเดียว; node `quiz`: `quizSize` 1–30 (ไม่ใส่ = ของบท) และ `passPct` 0–100 หรือ `null` (ไม่ใส่ = `quizPassPct` ของบท); node `practice`: ไม่มีฟิลด์เพิ่ม
- โจทย์ที่ใช้ `quiz`/`practice` ผูกกับ node ด้วย `node` (ระบุ `node` อย่างเดียวก็พอ ไม่ต้องใส่ `lessonNo`); ถ้าไม่ระบุ: บทที่มี node ชนิดนั้น **ชุดเดียว** → ผูกกับชุดนั้นอัตโนมัติ, **หลายชุด** → `NODE_REQUIRED`, ไม่มีเลย → `NO_NODE_OF_TYPE`; ชนิดไม่ตรง (`NODE_TYPE_MISMATCH`), ไม่พบ (`NODE_NOT_FOUND`), อยู่คนละบท (`NODE_LESSON_MISMATCH`), โจทย์ที่ใช้ `mock` อย่างเดียวห้ามมี `node` (`NODE_NOT_ALLOWED`)
- `media` ไม่เกิน 3 ชิ้นต่อข้อ; ภาพต้องมี `alt`; `url` ต้องเป็น `https://…` หรือ `assets/…` (`URL_NOT_ALLOWED`)
- เพิ่มโจทย์ใหม่เข้า node ที่มีอยู่แล้ว **ไม่เปลี่ยนเนื้อหาของบท** (ไม่กลับเป็น Draft) แต่การแก้หน้า/ชื่อ/ลำดับ node ทำให้บทนั้นกลับเป็น Draft และต้องส่ง `confirmUnpublish` ถ้าเผยแพร่อยู่

กติกา (เดิม):
- `id` ทุกชนิดเป็นคีย์ upsert (นำเข้าซ้ำได้ ไม่ซ้ำซ้อน) และ **ต้องขึ้นต้นด้วย `{subject.id}-`** (เช่น `sci-l01`) เพื่อไม่ให้ชนกับวิชาอื่น; แถวที่ไม่มีในไฟล์ **ไม่ถูกลบ** (ตอบกลับใน `missingFromFile`; ใช้ `archived` ผ่าน `/admin/status`)
- แถวที่เปลี่ยนเนื้อหา → กลับเป็น `draft` ตัวใหม่ (version +1) และเก็บ revision; แถวที่ไม่เปลี่ยน → ไม่แตะ (สถานะเดิมคงอยู่)
- **เนื้อหาที่ Published อยู่แล้วจะไม่ถูกดึงกลับเป็น Draft เงียบ ๆ**: ถ้าไฟล์จะแก้แถวที่ Published ระบบตอบ `409 WOULD_UNPUBLISH` พร้อม `wouldUnpublish[]` (ใน `dryRun` ได้รายการเดียวกันโดยไม่ error) ต้องส่ง `"confirmUnpublish": true` จึงจะแก้ได้ — แถวนั้นหายจากฝั่งนักเรียนจนกว่าจะผ่านรีวิวและเผยแพร่ใหม่
- เลขบท (`no`) ที่ถูกใช้โดยบทที่อยู่ในระบบแต่ไม่อยู่ในไฟล์ → `422` (`LESSON_NO_CONFLICT`); วิชาหนึ่งมี Mock ได้ชุดเดียว (เปลี่ยน id ไม่ได้: `MOCK_ID_CHANGED`)
- **ผิดข้อเดียว = ไม่เขียนอะไรเลย** (ตรวจครบทั้งไฟล์ก่อนเขียน; ทั้ง `dryRun` จริงและไม่จริง) ส่วนการเขียนลงฐานข้อมูลแบ่งเป็นชุดย่อย ถ้าล้มกลางทางให้รันนำเข้าไฟล์เดิมซ้ำ — แถวที่ไม่เปลี่ยนถูกข้าม จึงต่อจนครบได้ และทุกอย่างเป็น Draft นักเรียนไม่เห็น
- ตรวจ: ชนิด/ความยาว (ข้อความ ≤ 4,000, หัวข้อ ≤ 200 ตัวอักษร), ไม่มีแท็ก HTML จริง เช่น `<script>` `<br>` `<img>` (สูตรอย่าง `pH < 7` หรือ `x<y` ใช้ได้), `url` ต้อง `https://`, `no` ไม่ซ้ำในวิชา, `lessonNo` ต้องมีอยู่, `mcq` (เลือก 1 ข้อ) มีตัวเลือก 2–6 ข้อ id ไม่ซ้ำ และ `correct` ตรง 1 ตัวเลือก (รูปแบบอื่นของ `mcq` ดูข้อ 2.12), `open` ต้องมี `solution`, `uses` ใช้ได้ `quiz|practice|mock`, `tier` ∈ `standard|advanced`, `starValue` จำนวนเต็ม 0–20, ขนาด body ≤ 1 MB

```json
{
  "success": true, "dryRun": true,
  "summary": {
    "subjects":  { "created": 1, "updated": 0, "unchanged": 0 },
    "units":     { "created": 4, "updated": 0, "unchanged": 0 },
    "lessons":   { "created": 16, "updated": 0, "unchanged": 0 },
    "questions": { "created": 120, "updated": 0, "unchanged": 0 },
    "mock":      { "created": 1, "updated": 0, "unchanged": 0 }
  },
  "missingFromFile": { "units": 0, "lessons": 0, "questions": 0 },
  "wouldUnpublish": [],
  "warnings": [ { "path": "subject.questions[7].explanation", "code": "NO_EXPLANATION", "message": "…" } ]
}
```
คำเตือน (`warnings`) ไม่ทำให้นำเข้าไม่ผ่าน แต่บอกสิ่งที่ยังเผยแพร่ไม่ได้ (เช่น `NO_EXPLANATION`, `NO_BLOCKS`) หรือฟิลด์ที่ไม่รู้จัก (`UNKNOWN_FIELD`)

ไม่ผ่าน: `HTTP 422`
```json
{ "success": false, "error": "IMPORT_INVALID", "message": "ไฟล์นำเข้ามี 2 ข้อผิดพลาด",
  "errors": [ { "path": "subject.questions[3].correct", "code": "CORRECT_NOT_IN_CHOICES", "message": "…" } ] }
```

### 3.2 `POST /admin/status`
```json
{ "entity": "subject", "id": "sci", "to": "in_review", "cascade": true, "reason": "…" }
```
- `entity`: `subject` | `unit` | `lesson` | `question` | `mock`; `to`: `draft` | `in_review` | `published` | `archived`
- ลำดับที่อนุญาต: `draft → in_review → published → archived`, ถอยกลับเป็น `draft` ได้จากทุกสถานะ (ผู้ใช้จะเห็นเฉพาะ `published`)
- `cascade: true` (เฉพาะ `subject`) เปลี่ยนลูกที่สถานะอยู่ก่อนหน้าไปพร้อมกัน
- ลำดับที่ข้ามขั้นไม่ได้ (เช่น `draft → published`) → `409 INVALID_TRANSITION`
- ก่อน `published` ตรวจเกณฑ์ (Blueprint 10.4) **เฉพาะแถวที่กำลังจะเผยแพร่ในครั้งนี้** บนสถานะหลังเปลี่ยน (ถ้า `cascade` ก็ตรวจทั้งชุดรวมกัน): โจทย์ `mcq` ต้องมีคำอธิบายเฉลย (`NO_EXPLANATION`), โจทย์ `open` ต้องมีเฉลย (`NO_SOLUTION`), บทต้องมีเนื้อหา ≥ 1 บล็อก (`LESSON_EMPTY`; นับรวมทุกหน้าของทุก node เนื้อหา), **node Quiz/Practice ที่ไฟล์ประกาศไว้ต้องมีโจทย์ที่เผยแพร่แล้ว ≥ 1 ข้อ (`QUIZ_NODE_EMPTY`, `PRACTICE_NODE_EMPTY`; v2)**, Mock ต้องมีโจทย์ `mcq` ระดับ `standard` ที่เผยแพร่แล้วอย่างน้อยเท่า `questionCount` (`MOCK_POOL_TOO_SMALL`), วิชาต้องมีบทที่เผยแพร่แล้วในหน่วยที่เผยแพร่แล้วอย่างน้อย 1 บท (`NO_PUBLISHED_LESSON`)
- ไม่ผ่านเกณฑ์: `422 PUBLISH_BLOCKED` + `errors[]` (path = id ของแถวนั้น) และ **ไม่เปลี่ยนอะไรเลย**
- คำเตือน `MOCK_POOL_SHRUNK`: ถอนโจทย์ออกจาก pool ของ Mock ที่เผยแพร่อยู่จนไม่พอ — ทำได้ แต่ Mock จะแสดง `available: false` จนกว่าจะเติม
- `entity` ที่ไม่รู้จัก → `400`; ไม่พบแถว → `404`
- ทุกการเปลี่ยนสถานะเก็บ revision (ใครทำ เมื่อไร เหตุผล)

### 3.3 `POST /admin/overview`
`{ "subjectId": "sci" }` → โครงหน่วย/บท **รวม Draft** พร้อมสถานะ, จำนวนโจทย์ต่อบท (`quizStandard`, `quizAdvanced`, `practice`), ขนาด pool ของ Mock (`pool.standard/advanced`), `publishable: true|false` และ `blockers[]` ถ้าเลื่อนทุกแถวที่ยังไม่เผยแพร่เป็น Published ตอนนี้ — ใช้ตรวจก่อนเผยแพร่
`{}` (ไม่ระบุ `subjectId`) → รายการทุกวิชาพร้อมจำนวนบท/โจทย์แยกตามสถานะ

---

## 4. การเชื่อมกับ Frontend (แทนที่ `js/study-data.js`)

**สถานะ:** ทำแล้ว — หน้า course / lesson (เนื้อหา, อ่านจบ, Quiz, Practice) / mock-exam / report (ผลการเรียนรายวิชา ใหม่) และการ์ดวิชา/แถว "ทำต่อ"/ส่วน "ผลการเรียนของฉัน" ใน Home, Subjects, Progress ใช้ข้อมูลจริง; `study-data.js` เหลือไว้ให้โหมดตัวอย่าง `?demo=1` (preview เท่านั้น) และเทสต์

**v2 (2026-10-16):** หน้าวิชา (`course.html`) เป็นหน้าใน **Barba** ร่วมกับ Home/Subjects/Progress (พื้นที่สีเขียวด้านบนต่อเนื่อง) แสดงเป็นเส้นทางวงกลมของ node (`js/study-course.js`, `css/course.css`); `lesson.html` กลายเป็นหน้า **กิจกรรมหนึ่งวงกลม** `lesson.html?s=&l=&n=<nodeId>` (`js/study-node.js`: ชุดเนื้อหาหลายหน้า `study-live-content.js`, Quiz, Practice) — ลิงก์เก่า `?s=&l=N[&tab=quiz|practice]` ที่ไม่มี `n` ยังเปิดได้ (ระบบเลือก node ให้); ภาพ/วิดีโอแสดงโดย `js/study-media.js` ทั้งในเนื้อหา Quiz Practice และ Mock; แอนิเมชันอยู่ใน `js/study-fx.js` + `css/fx.css` (ปิดเองเมื่อผู้ใช้ตั้งค่าลดการเคลื่อนไหว)

ทุกหน้าใช้ `js/study-api.js` (ใหม่) ผ่าน `apiFetch` เดิม; `study-data.js` ถูกเก็บไว้เป็นผู้ให้ข้อมูลตัวอย่างสำหรับเทสต์/โหมด demo เท่านั้น (เลือกด้วย `?demo=1` บนโดเมนที่ไม่ใช่ production)

| ปัจจุบัน (`study-data.js`) | แทนด้วย |
|---|---|
| `SUBJECTS`, `getSubject` | `GET /subjects` (+ ค่าตกแต่งเริ่มต้นสำหรับ key ที่ไม่รู้จัก) |
| `buildOutline` | `GET /subjects/:id` |
| `resolveLessonNo(… 'current')` | path `:no = current` |
| บล็อกเนื้อหา placeholder ใน `contentPanel` | `lesson.blocks` |
| `makeQuiz`, `scoreAnswers` (Quiz) | `quiz-attempts` + `answer` + `submit` |
| `makePractice` | `…/practice` + `solution` + `result` |
| `makeMock`, `MOCK_SAMPLE`, ตัวจับเวลา `endAt` | `…/mock`, `mock-attempts` (ใช้ `deadlineAt − serverNow` คำนวณเวลาที่เหลือ ไม่เชื่อนาฬิกาเครื่อง) |
| `store` (localStorage), ปุ่ม "ล้างข้อมูลตัวอย่าง", แถบ `DEMO_NOTE` | ลบออกจากหน้าจริง |
| การ์ดวิชา/เปอร์เซ็นต์/ลุยต่อ ที่เป็น HTML ตายตัวใน index/subject/progress | เติมจาก `GET /subjects` และ `GET /progress` |

สถานะที่ Frontend ต้องมีทุกหน้า: กำลังโหลด (skeleton), ว่าง, ผิดพลาดพร้อมปุ่มลองใหม่, ไม่มีสิทธิ์ (`FEATURE_FORBIDDEN` → ข้อความ + ลิงก์แพลน), เกินโควตา (`429`), ปุ่มที่กำลังส่งข้อมูลถูกล็อก

---

## 5. การตัดสินใจ (ปิดแล้ว 2026-10-14)

**ผู้ใช้ตอบ**
1. **ดาวคิดเวลาด้วย** → สูตรในข้อ 2.8 (สัดส่วนโบนัสเวลาเริ่มที่ 25% ตั้งต่อชุด Mock แก้ได้ที่ข้อมูล) ข้อความในหน้า Mock Exam ("คำนวณจากคะแนนและเวลาที่ใช้") จึงถูกต้องตามเดิม
2. **เกณฑ์จบบท** → ต้องได้อย่างน้อย **50% ในการทำ Quiz 1 ครั้ง** (`quizPassPct` ค่าเริ่มต้น 50) ร่วมกับอ่านจบ
3. **วิชานำร่อง** → **วิทยาศาสตร์ (`sci`)**; AI ร่างเนื้อหา ผู้ใช้เป็นผู้ตรวจก่อน Published

**ค่าเริ่มต้นที่ผมตั้งเอง (ไม่ได้ถูกค้าน — เปลี่ยนได้)**
- Practice: ผู้เรียนกดเอง ไม่ตรวจโดยระบบ ไม่นับในการวิเคราะห์จุดอ่อน ไม่แยก tier
- Route ของบท: `/subjects/:subjectId/lessons/:no` (แทน `/lessons/:id` ในแผน) ให้ตรงกับ `?s=&l=` ของหน้า
- เวลาผ่อนผันส่งช้า: 15 วินาที (ค่าคงที่ฝั่ง server)
- ป้าย "ข้อพิเศษ" (`special`): มีฟิลด์ให้ ตัดสินใจเรื่องการแสดงผลตอนทำ M3
- ลำดับตัวเลือกไม่สลับ; โจทย์สุ่มจาก pool
- Quiz ที่ไม่ได้ตั้ง `quizSize` ใช้ 5 ข้อ (หรือเท่าที่มี)
