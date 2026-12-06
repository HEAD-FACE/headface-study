# HEADFACE Study — กติกาการทำงาน

ตอบผู้ใช้เป็นภาษาไทย

## ระบบ
- หน้าเว็บนิ่ง (HTML/CSS/JS, Barba + GSAP) ไม่มีขั้น build
- Branch `test` → Cloudflare Pages สร้าง Preview ให้เองที่ beta-study.headface.app
- `main` → Production (study.headface.app) — push `main` **ไม่** deploy เอง Production deploy คือ `wrangler pages deploy` จาก `git archive` ทำเมื่อเจ้าของสั่งเท่านั้น
- Backend อยู่อีกโปรเจกต์ (`headface-backend`): Preview = `npx wrangler preview --name test` → https://test.beta-api.headface.app, D1 ของ Preview = `npx wrangler d1 execute PREVIEW_DB --remote --config wrangler.preview-migrations.jsonc --file ...` (ห้ามใช้ `migrations apply`)
- แต่ละสภาพแวดล้อมแยกบัญชี/เซสชัน/ข้อมูล: Preview ล็อกอินที่ beta.headface.app, คุกกี้ `hf_csrf_beta`; Production คุกกี้ `hf_csrf`

## ขอบเขต
- ทำได้: Study frontend (repo นี้), Study backend, Admin backend — **ห้ามแตะ Admin frontend**
- ทำเฉพาะที่สั่ง เจอปัญหานอกขอบเขต → รายงานก่อน ห้ามแก้เอง
- ห้ามเดาระบบ: อ่านโค้ดจริงก่อนอ้างว่าทำงานอย่างไร ราคา/นโยบายภายนอกต้องตรวจจากต้นทาง

## Preview / Production
- งานเสร็จ → รันเทสต์ → commit แล้ว `git push origin test` (เป็นคำสั่งแยก) ได้เลยไม่ต้องถาม
- Migration และ deploy บน Preview ทำได้เลย (เช็กก่อนว่าไฟล์ Backend อื่นที่คนอื่นแก้จะติดไปด้วยหรือไม่ แล้วบอก)
- **Production ทุกอย่าง (main, D1 `hfData`, `wrangler deploy`) เฉพาะเมื่อเจ้าของสั่งในแชตเท่านั้น**

## ข้อห้าม
- ห้าม commit `.wrangler/` หรือไฟล์ LYNX ของคนอื่น
- ระหว่างโหลดแสดงโครงเปล่า (skeleton) เท่านั้น ห้ามข้อมูลตัวอย่าง
- ห้ามพิมพ์รหัสผ่าน/ล็อกอินแทนผู้ใช้ ให้ผู้ใช้ล็อกอินเอง
- CSS `dark.css` และ `skins.css` สร้างจากสคริปต์: `node scripts/gen-dark-css.mjs`, `node scripts/gen-skins-css.mjs` ห้ามแก้มือ

## เทสต์
- หน้าเว็บ: `node --test test/*.test.mjs` (ไม่ใช่ `node --test test/`)
- Backend: `npm run test:all` ในโฟลเดอร์ Backend

## รายงาน
บอกตามจริงว่าอะไรตรวจแล้ว อะไรยังไม่ได้ตรวจ

## เรื่องค้าง
- คลิปสอน (`docs/study-videos.md`) ใช้ YouTube บน Preview เท่านั้น — ก่อนขึ้น Production ต้องตัดสินเรื่องที่เก็บคลิป (ขัดนโยบาย YouTube เรื่อง EXP/โควตา/สิ่งทับตัวเล่น) ห้ามครอปโลโก้/ชื่อของ YouTube
