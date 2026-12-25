# ธีมสว่าง/มืด — ซิงก์ Study ↔ เว็บหลัก

## ปัญหา
เว็บหลัก (`headface.app`, ไฟล์ `js/theme-init.js`) เก็บธีมที่ผู้ใช้เลือกใน `localStorage["hf_theme"]` ซึ่ง **แยกตามโดเมน**
`study.headface.app` มองไม่เห็นค่านั้น (และกลับกัน) ทั้งที่ทั้งสองเว็บอยู่ใต้โดเมนแม่เดียวกัน `.headface.app`

## สัญญากลาง (ที่ Study ทำแล้ว — `js/theme.js`)
| รายการ | ค่า |
|---|---|
| ชื่อคุกกี้ | `hf_theme` |
| ค่า | `light` หรือ `dark` เท่านั้น (ตามเครื่อง = ไม่มีคุกกี้) |
| โดเมน / พาธ | `Domain=.headface.app; Path=/` (ไม่ใส่ Domain บน localhost) |
| อื่น ๆ | `SameSite=Lax; Secure; Max-Age=31536000` |
| ลำดับการอ่าน | คุกกี้ → `localStorage["hf_theme"]` → ตามเครื่อง |
| การเขียน | ทุกครั้งที่ผู้ใช้เลือกธีม เขียนทั้ง localStorage และคุกกี้ |

ชื่อคลาส/attribute เหมือนเว็บหลัก: `<html data-theme="light|dark" data-theme-mode="system|light|dark">`

## สิ่งที่ยังต้องทำฝั่งเว็บหลัก (ไม่ได้ทำ — อยู่นอกขอบเขตงาน Study)
จนกว่าเว็บหลักจะอ่าน/เขียนคุกกี้นี้ ธีมจะตรงกันเฉพาะกรณีที่ผู้ใช้เลือก "ตามเครื่อง" ทั้งสองฝั่ง หรือเลือกจากหน้าต่างตั้งค่าของ Study
(Study → เว็บหลักยังไม่ตามจนกว่าจะเพิ่มโค้ดด้านล่าง; เว็บหลัก → Study ไม่ตามเพราะคุกกี้เก่ายังอยู่)

แก้ `js/theme-init.js` ของเว็บหลัก 2 จุด:

```js
// 1) readMode(): อ่านคุกกี้ก่อน
function readCookie() {
  var m = /(?:^|;\s*)hf_theme=(light|dark)(?:;|$)/.exec(document.cookie || "");
  return m ? m[1] : "";
}
function readMode() {
  var c = readCookie();
  if (c) return c;
  try {
    var value = localStorage.getItem(KEY);
    return MODES.indexOf(value) > -1 ? value : "system";
  } catch (e) { return "system"; }
}

// 2) setMode(): เขียนคุกกี้ควบคู่ localStorage
function writeCookie(mode) {
  var host = location.hostname;
  var domain = /(^|\.)headface\.app$/.test(host) ? "; Domain=.headface.app" : "";
  var secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = "hf_theme=" + (mode === "system" ? "" : mode) + "; Path=/" + domain + "; SameSite=Lax" + secure +
    (mode === "system" ? "; Max-Age=0" : "; Max-Age=31536000");
}
// เรียก writeCookie(mode) ภายใน setMode() หลังจากเขียน/ลบ localStorage
```

เว็บหลักต้องรองรับ `beta.headface.app` ด้วย (คุกกี้โดเมนแม่เดียวกันจึงใช้ร่วมกันได้ทั้ง production และ beta —
ผู้ทดสอบจะเห็นธีมเดียวกันทั้งสองสภาพแวดล้อม ซึ่งเป็นสิ่งที่ต้องการ)

## ความเป็นส่วนตัว
คุกกี้มีแค่คำว่า `light`/`dark` ไม่ผูกกับบัญชีและไม่มีข้อมูลส่วนตัว

## ธีมของแอป (ocean, aurora, gold, neon, xmas, northpole, newyear) — ทำแล้วทั้งสองฝั่ง
นักเรียนเลือกธีมที่หน้าตั้งค่าของ Study (`settings.html#appearance`) หรือของเว็บหลัก แล้วทั้งแอปรวม Study เปลี่ยนสี (`css/skins.css`, สร้างจาก `scripts/gen-skins-css.mjs`)

| รายการ | ค่า |
|---|---|
| ชื่อคุกกี้ | `hf_skin` (production) / `hf_skin_beta` (preview และ localhost) |
| ค่า | `<ชื่อธีม>.<เวลาที่แพลนหมดอายุเป็น ms หรือ 0>` เช่น `gold.1794000000000`, `ocean.0` (ไม่ใส่ธีม = ไม่มีคุกกี้) |
| โดเมน / พาธ | `Domain=.headface.app; Path=/; SameSite=Lax; Secure; Max-Age=31536000` |
| ใครเขียน | เว็บหลัก (`js/theme-init.js` ทุกครั้งที่โหลดหน้า และเมื่อเลือกธีม) และ Study (`js/theme.js` `HFTheme.setSkin` เมื่อเซิร์ฟเวอร์ตอบ) |
| ใครอ่าน | `js/theme.js` ของ Study ก่อนวาดหน้า → `<html data-hf-skin="...">` |

ผู้ตัดสินจริงคือเซิร์ฟเวอร์: `js/study-identity.js` อ่าน `theme.key` จาก `GET /api/profile/identity` ทุกครั้งที่เปิดหน้า แล้วแก้คุกกี้ให้ตรง
(ธีมของ PLUS/MAX หมดไปพร้อมแพลน; คุกกี้มีเวลาหมดแพลนไว้ด้วย หน้าแรกจึงไม่วาดธีมที่หมดสิทธิ์แล้ว)
เพิ่มธีมใหม่: ใส่ใน `scripts/skin-themes.mjs` (ชุดเดียวกับเว็บหลัก) + `SKINS` ใน `js/theme.js` + `SKIN_KEYS` ใน `js/study-identity.js` แล้วรัน `node scripts/gen-skins-css.mjs`

## หน้าตั้งค่าของ Study (`settings.html`) และคุกกี้ `hf_look`
หน้าตั้งค่าโครงเดียวกับเว็บหลัก (`js/study-settings-page.js`, `css/settings.css`) เปิดหมวดตรงได้ด้วย `#appearance` `#look` `#plan` `#install` `#account`

| ทำใน Study เอง | ลิงก์ไปเว็บหลัก |
|---|---|
| โหมดสว่าง/มืด · ธีม · กรอบรูปและ Badge · แพลนที่ใช้อยู่ · ติดตั้งแอป Study · ออกจากระบบ | แจ้งเตือน LINE · แพ็กเกจ · โควตา LYNX · ใบเสร็จ · โปรไฟล์ · การตั้งค่าอื่น |

ธีม กรอบ และ Badge ใช้ API เดียวกับเว็บหลัก: `GET /api/cosmetics` และ `PUT /api/cosmetics/equip` (`js/study-cosmetics.js`)

เว็บหลักจำตัวตนไว้ 3 นาที จึงต้องรู้ว่าเพิ่งมีการเปลี่ยนที่ Study:

| รายการ | ค่า |
|---|---|
| ชื่อคุกกี้ | `hf_look` (production) / `hf_look_beta` (preview และ localhost) |
| ค่า | เวลาที่เปลี่ยนล่าสุดเป็น ms ไม่มีข้อมูลอื่น อยู่ 10 นาที |
| ใครเขียน | Study (`HFTheme.markLook` ใน `js/theme.js`) เมื่อบันทึกธีม กรอบ หรือ Badge สำเร็จ |
| ใครอ่าน | เว็บหลัก (`adoptLook` ใน `js/theme-init.js`): ใหม่กว่าที่จำไว้ = ใช้ธีมจาก `hf_skin` ทันที แล้วถามเซิร์ฟเวอร์ใหม่ |

โหมดสว่าง/มืดยังแยกกันคนละเว็บ (หัวข้อแรกของไฟล์นี้)
