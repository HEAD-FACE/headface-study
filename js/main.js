// HEADFACE STUDY - Core Javascript with Barba.js & Smooth Transitions

// ความสูงของพื้นที่สีเขียว (Header Background Shell: #mainBlueBg) ในแต่ละหน้า (ตามดีไซน์ใหม่)
// หน้าแรก: ยืดลงมาให้ขอบโค้งอยู่ต่ำกว่ามุมการ์ด "สอบใกล้ถึง" ราว 25px
const HEADER_HEIGHTS = {
  'home': 366,
  'subject': 96,
  'progress': 244,
  // หน้าเส้นทางเรียน: ค่าเริ่มต้นก่อนข้อมูลมา (study-course.js ปรับให้พอดีกับส่วนหัวจริงผ่าน window.StudyShell.setHeaderHeight)
  'course': 150,
  // หน้าคลิปสอน: หัวเตี้ยแบบหน้ารายวิชา
  'videos': 96,
  // หน้าตั้งค่า
  'settings': 96
};

// เดสก์ท็อป (>= 1024px, ตรงกับ @media ใน css/style.css): สถิติของหน้าแรกเรียงแถวเดียว พื้นที่สีเขียวจึงเตี้ยลง
const DESKTOP_MQ = window.matchMedia ? window.matchMedia('(min-width: 1024px)') : null;
const HEADER_HEIGHTS_DESKTOP = {
  'home': 228
};
function headerHeightFor(ns) {
  return (DESKTOP_MQ && DESKTOP_MQ.matches && HEADER_HEIGHTS_DESKTOP[ns]) || HEADER_HEIGHTS[ns] || 250;
}
let currentNamespace = null;

// แท็บเมนูล่างที่ต้องไฮไลต์ของแต่ละหน้า (หน้าเส้นทางเรียนอยู่ใต้แท็บ "รายวิชา")
const NAV_FOR_NAMESPACE = { course: 'subject' };

// หน้ากิจกรรม (lesson) / Mock Exam / ผลการเรียน / คุยกับ AI Tutor (tutor) เป็นหน้าอิสระแบบเต็มจอที่ไม่ใช้ Barba — ให้เบราว์เซอร์เปิดหน้าตามปกติ
// หน้าเส้นทางเรียนของวิชา (course) ใช้ Barba ร่วมกับหน้าหลัก: พื้นที่สีเขียวด้านบนจึงต่อเนื่องไปด้วยกัน
const FLOW_PAGE_PATTERN = /\/(lesson|mock-exam|report|tutor|shorts|watch)\.html(?:[?#]|$)/;

// 🖼️ Function จัดการ Fallback และตรวจจับภาพพื้นหลังการ์ดรายวิชาใน assets/ อัตโนมัติ (เน้น .webp)
window.handleCardImgError = function(img, id, altName) {
  if (!img) return;
  const step = parseInt(img.dataset.errStep || '0', 10);
  img.dataset.errStep = step + 1;
  
  if (step === 0) {
    // 1. ลองหาชื่อตัวเลขเดี่ยว .webp เช่น assets/1.webp
    img.src = `assets/${id}.webp`;
  } else if (step === 1 && altName) {
    // 2. ลองหาชื่อภาษาอังกฤษ .webp เช่น assets/science-basic.webp
    img.src = `assets/${altName}.webp`;
  } else if (step === 2) {
    // 3. ลองหา .png เช่น assets/subject-${id}.png
    img.src = `assets/subject-${id}.png`;
  } else if (step === 3) {
    // 4. ลองหา .jpg เช่น assets/subject-${id}.jpg
    img.src = `assets/subject-${id}.jpg`;
  } else if (step === 4) {
    // 5. ลองหาเลขเดี่ยว .png หรือ .jpg
    img.src = `assets/${id}.png`;
  } else {
    // หากยังไม่มีภาพใน assets/ ให้ซ่อนแท็ก <img> เพื่อแสดงพื้นหลัง Gradient เนี้ยบๆ แทน
    img.style.display = 'none';
  }
};

// แปลง href เป็น namespace
function getNamespaceFromHref(href) {
  if (!href) return 'home';
  if (href.includes('course.html')) return 'course';
  if (href.includes('videos.html')) return 'videos';
  if (href.includes('settings.html')) return 'settings';
  if (href.includes('subject.html')) return 'subject';
  if (href.includes('progress.html')) return 'progress';
  if (href.includes('index.html') || href === '/' || href.endsWith('/')) return 'home';
  return 'home';
}

// Tabler Icons สำหรับ Bottom Navigation Bar (Active / Inactive)
const NAV_ICONS = {
  home: {
    active: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" class="icon icon-tabler icons-tabler-filled icon-tabler-home"><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M12.707 2.293l9 9c.63 .63 .184 1.707 -.707 1.707h-1v6a3 3 0 0 1 -3 3h-1v-7a3 3 0 0 0 -2.824 -2.995l-.176 -.005h-2a3 3 0 0 0 -3 3v7h-1a3 3 0 0 1 -3 -3v-6h-1c-.89 0 -1.337 -1.077 -.707 -1.707l9 -9a1 1 0 0 1 1.414 0m.293 11.707a1 1 0 0 1 1 1v7h-4v-7a1 1 0 0 1 .883 -.993l.117 -.007z" /></svg>`,
    inactive: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-home"><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M5 12l-2 0l9 -9l9 9l-2 0" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7" /><path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6" /></svg>`
  },
  subject: {
    active: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" class="icon icon-tabler icons-tabler-filled icon-tabler-book"><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M21.5 5.134a1 1 0 0 1 .493 .748l.007 .118v13a1 1 0 0 1 -1.5 .866a8 8 0 0 0 -7.5 -.266v-15.174a10 10 0 0 1 8.5 .708m-10.5 -.707l.001 15.174a8 8 0 0 0 -7.234 .117l-.327 .18l-.103 .044l-.049 .016l-.11 .026l-.061 .01l-.117 .006h-.042l-.11 -.012l-.077 -.014l-.108 -.032l-.126 -.056l-.095 -.056l-.089 -.067l-.06 -.056l-.073 -.082l-.064 -.089l-.022 -.036l-.032 -.06l-.044 -.103l-.016 -.049l-.026 -.11l-.01 -.061l-.004 -.049l-.002 -13.068a1 1 0 0 1 .5 -.866a10 10 0 0 1 8.5 -.707" /></svg>`,
    inactive: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-book"><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0" /><path d="M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0" /><path d="M3 6l0 13" /><path d="M12 6l0 13" /><path d="M21 6l0 13" /></svg>`
  },
  videos: {
    active: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" class="icon icon-tabler icons-tabler-filled icon-tabler-video"><path d="M20.588 7.103a1 1 0 0 1 1.412 .897v8a1 1 0 0 1 -1.412 .897l-4.588 -2.294v-5.206z" /><path d="M13 6a3 3 0 0 1 3 3v6a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3v-6a3 3 0 0 1 3 -3z" /></svg>`,
    inactive: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-video"><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M15 10l4.553 -2.276a1 1 0 0 1 1.447 .894v6.764a1 1 0 0 1 -1.447 .894l-4.553 -2.276v-4z" /><path d="M3 8a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2z" /></svg>`
  },
  progress: {
    active: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" class="icon icon-tabler icons-tabler-filled icon-tabler-chart-bar-popular"><rect x="3.25" y="12" width="5.5" height="8" rx="1.2" fill="currentColor" stroke="#D1FAE5" stroke-width="1.8" /><rect x="9.25" y="8" width="5.5" height="12" rx="1.2" fill="currentColor" stroke="#D1FAE5" stroke-width="1.8" /><rect x="15.25" y="4" width="5.5" height="16" rx="1.2" fill="currentColor" stroke="#D1FAE5" stroke-width="1.8" /><path d="M3 20h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>`,
    inactive: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-chart-bar-popular"><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -6" /><path d="M9 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -10" /><path d="M15 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -14" /><path d="M4 20h14" /></svg>`
  }
};

// Function อัปเดตสถานะของ Bottom Navigation Bar ตามหน้าปัจจุบัน
function updateActiveNav(namespace) {
  const navLinks = document.querySelectorAll('#bottom-navbar a[data-nav]');
  navLinks.forEach(link => {
    const target = link.getAttribute('data-nav');
    const iconContainer = link.querySelector('.nav-icon-box');
    const isActive = target === (NAV_FOR_NAMESPACE[namespace] || namespace);

    // สีและพื้นหลังของแท็บที่เลือกอยู่ใน CSS (.nav-i.on) — ที่นี่สลับแค่สถานะกับไอคอน
    link.classList.toggle('on', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }

    if (iconContainer && NAV_ICONS[target]) {
      const svg = isActive ? NAV_ICONS[target].active : NAV_ICONS[target].inactive;
      iconContainer.innerHTML = svg.replace('<svg ', '<svg aria-hidden="true" ');
    }
  });
}

// ปุ่มฟันเฟืองที่หัวเว็บ: บอกว่ากำลังอยู่หน้าตั้งค่า (หน้านี้ไม่ใช่แท็บของเมนูล่าง)
function updateSettingsLink(ns) {
  document.querySelectorAll('[data-settings-link]').forEach((link) => {
    if (ns === 'settings') link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
}

// ตัวช่วยให้หน้าที่ฝังอยู่ใน Barba ปรับพื้นที่สีเขียวถาวรได้ (ใช้โดย js/study-course.js)
window.StudyShell = {
  setHeaderHeight(px, seconds = 0.45) {
    const bg = document.getElementById('mainBlueBg') || document.querySelector('.header-bg-shell');
    if (!bg || !Number.isFinite(px)) return;
    gsap.to(bg, { height: Math.max(80, Math.round(px)), duration: seconds, ease: 'power3.inOut', overwrite: 'auto' });
  }
};

// หน้าเส้นทางเรียน: เติมข้อมูลลง container ที่เพิ่งแสดง (โหลดตรง หรือ Barba สลับเข้ามา)
function initCoursePageIn(container, url) {
  const root = container.matches && container.matches('[data-barba-namespace="course"]') ? container : container.querySelector && container.querySelector('[data-barba-namespace="course"]');
  if (!root) return;
  import('./study-course.js')
    .then((m) => m.initCoursePage(root, { url }))
    .then((controller) => { root.__courseCtl = controller; })
    .catch((err) => console.error('[Course] init failed:', err));
}

// หน้าคลิปสอน: เติมข้อมูลลง container ที่เพิ่งแสดง (โหลดตรง หรือ Barba สลับเข้ามา)
function initVideosPageIn(container, url) {
  const root = container.matches && container.matches('[data-barba-namespace="videos"]') ? container : container.querySelector && container.querySelector('[data-barba-namespace="videos"]');
  if (!root) return;
  import('./study-videos.js')
    .then((m) => m.initVideosPage(root, { url }))
    .then((controller) => { root.__videosCtl = controller; })
    .catch((err) => console.error('[Videos] init failed:', err));
}

// หน้าตั้งค่า: ผูกปุ่มและเติมข้อมูลลง container ที่เพิ่งแสดง (โหลดตรง หรือ Barba สลับเข้ามา)
function initSettingsPageIn(container, url) {
  const root = container.matches && container.matches('[data-barba-namespace="settings"]') ? container : container.querySelector && container.querySelector('[data-barba-namespace="settings"]');
  if (!root) return;
  import('./study-settings-page.js')
    .then((m) => m.initSettingsPage(root, { url }))
    .then((controller) => { root.__settingsCtl = controller; })
    .catch((err) => console.error('[Settings] init failed:', err));
}

// Function สำหรับ Initialise ฟีเจอร์ในแต่ละหน้า
function initPageFeatures(container, url = location.href) {
  if (!container) container = document;

  // หน้า Home: Continued Carousel Drag Scroll
  const scrollTrack = container.querySelector('#continued-scroll-track');
  if (scrollTrack) {
    let isDown = false;
    let startX;
    let scrollLeft;

    scrollTrack.addEventListener('mousedown', (e) => {
      isDown = true;
      startX = e.pageX - scrollTrack.offsetLeft;
      scrollLeft = scrollTrack.scrollLeft;
    });
    scrollTrack.addEventListener('mouseleave', () => isDown = false);
    scrollTrack.addEventListener('mouseup', () => isDown = false);
    scrollTrack.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - scrollTrack.offsetLeft;
      const walk = (x - startX) * 1.5;
      scrollTrack.scrollLeft = scrollLeft - walk;
    });
  }

  // หน้า Subject: Filter Categories & Live Search
  const filterBtns = container.querySelectorAll('.subject-filter-btn');
  const subjectCards = container.querySelectorAll('.subject-card-item');
  const searchInput = container.querySelector('#subject-search-input') || container.querySelector('input[type="text"]');
  const searchClearBtn = container.querySelector('#subject-search-clear');
  const emptyState = container.querySelector('#subject-empty-state');
  const resetFiltersBtn = container.querySelector('#subject-reset-filters-btn');

  // ข้อความที่ใช้ค้นหา = ข้อความบนการ์ด ไม่นับตัวอักษรที่เป็นลายประกอบในภาพประกอบ (.art)
  function getCardSearchText(card) {
    if (card._searchText === undefined) {
      const clone = card.cloneNode(true);
      clone.querySelectorAll('.art').forEach(art => art.remove());
      card._searchText = clone.textContent.toLowerCase();
    }
    return card._searchText;
  }

  // สลับปุ่มหมวดหมู่ที่เลือกอยู่ (สไตล์อยู่ใน CSS: .fchip.on)
  function setActiveFilterBtn(activeBtn) {
    filterBtns.forEach(b => {
      const isOn = b === activeBtn;
      b.classList.toggle('on', isOn);
      b.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
  }

  function applyFilters() {
    const activeBtn = container.querySelector('.subject-filter-btn.on');
    const category = activeBtn ? activeBtn.getAttribute('data-filter') : 'all';
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

    if (searchClearBtn) {
      if (query.length > 0) {
        searchClearBtn.classList.remove('hidden');
      } else {
        searchClearBtn.classList.add('hidden');
      }
    }

    let matchCount = 0;
    subjectCards.forEach(card => {
      const cardCategory = card.getAttribute('data-category');
      const text = getCardSearchText(card);
      const matchesCategory = (category === 'all' || cardCategory === category);
      const matchesSearch = (!query || text.includes(query));

      if (matchesCategory && matchesSearch) {
        matchCount++;
        gsap.to(card, {
          opacity: 1,
          scale: 1,
          duration: 0.2,
          display: 'block',
          overwrite: 'auto',
          clearProps: 'transform'
        });
      } else {
        gsap.to(card, {
          opacity: 0,
          scale: 0.95,
          duration: 0.15,
          display: 'none',
          overwrite: 'auto'
        });
      }
    });

    if (emptyState) {
      if (matchCount === 0) {
        emptyState.classList.remove('hidden');
        gsap.to(emptyState, {
          opacity: 1,
          y: 0,
          duration: 0.2,
          display: 'block',
          overwrite: 'auto'
        });
      } else {
        gsap.to(emptyState, {
          opacity: 0,
          y: 5,
          duration: 0.15,
          display: 'none',
          overwrite: 'auto',
          onComplete: () => {
            emptyState.classList.add('hidden');
          }
        });
      }
    }
  }

  if (filterBtns.length > 0) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        setActiveFilterBtn(btn);
        applyFilters();
      });
    });
  }

  if (searchInput && subjectCards.length > 0) {
    searchInput.addEventListener('input', applyFilters);
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        searchInput.value = '';
        applyFilters();
      }
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      applyFilters();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (filterBtns.length > 0) {
        setActiveFilterBtn(container.querySelector('.subject-filter-btn[data-filter="all"]'));
      }
      applyFilters();
    });
  }

  // Initial filter sync if controls are present
  if (subjectCards.length > 0 && (filterBtns.length > 0 || searchInput)) {
    applyFilters();
  }

  // หน้า Subject: Card Action & Button Feedback (เข้าเรียน)
  subjectCards.forEach(card => {
    // If card is an anchor link (like in index.html), allow normal link routing
    if (card.tagName.toLowerCase() !== 'a') {
      card.addEventListener('click', () => {
        const title = card.querySelector('h3, h4')?.textContent || 'วิชาเรียน';
        showLearningToast(title.trim());
      });
    }
  });

  const enterBtns = container.querySelectorAll('.subject-card-item button');
  enterBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = btn.closest('.subject-card-item');
      const title = card ? (card.querySelector('h3, h4')?.textContent || 'วิชาเรียน') : 'วิชาเรียน';
      showLearningToast(title.trim());
    });
  });

  // หน้า Progress: จัดการ Modal กติการะบบดาวให้อยู่ใต้ body เพื่อให้ครอบคลุมทั้งหน้าจอ 100%
  const starModal = container.querySelector('#star-info-modal') || document.getElementById('star-info-modal');
  if (starModal && starModal.parentElement !== document.body) {
    document.body.appendChild(starModal);
  }

  // ให้ js/study-hydrate.js เติมข้อมูลจริงลงหน้าที่เพิ่งแสดง (โหลดครั้งแรก และตอน Barba สลับหน้า)
  document.dispatchEvent(new CustomEvent('study:page', { detail: { container } }));
  initCoursePageIn(container, url);
  initVideosPageIn(container, url);
  initSettingsPageIn(container, url);

  // การ์ดของหน้าหลักทยอยลอยเข้ามาทีละใบ (หน้าเส้นทางเรียนมีแอนิเมชันของตัวเองใน CSS)
  import('./study-fx.js').then((fx) => fx.staggerIn(container.querySelectorAll('.sc, .cc, .card, .exam, .it, .rank'), { delay: 40, ms: 420 })).catch(() => {});
  // ประกายพื้นหลัง คลื่นสัมผัสปุ่ม แถบใกล้ครบ เนื้อหาโผล่ตอนเลื่อน (js/study-delight.js)
  import('./study-delight.js').then((d) => d.enhancePage(container)).catch(() => {});
}

// Floating Feedback Toast for Card Action
function showLearningToast(subjectTitle) {
  let toast = document.getElementById('study-action-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'study-action-toast';
    toast.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900/90 text-white text-xs font-bold shadow-xl backdrop-blur-md border border-slate-700/50 flex items-center gap-2 pointer-events-none transition-all duration-300 opacity-0 translate-y-2';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span class="text-base">🚀</span><span>กำลังเตรียมห้องเรียน <strong>${subjectTitle}</strong>...</span>`;
  toast.classList.remove('opacity-0', 'translate-y-2');
  toast.classList.add('opacity-100', 'translate-y-0');

  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', 'translate-y-2');
  }, 2200);
}

// อัปเดตชื่อหน้าและ Badge ใน Persistent Shared Header
function updateSharedHeader(ns) {
  // หน้าเส้นทางเรียนมีส่วนหัวของตัวเองซ้อนทับตำแหน่งนี้: ซ่อนแถบหัวร่วมแบบเฟด (พื้นที่สีเขียวด้านหลังยังเป็นชิ้นเดียวกัน)
  const sharedHeader = document.getElementById('shared-top-header');
  if (sharedHeader) {
    if (ns === 'course') {
      if (!sharedHeader.classList.contains('is-covered')) {
        gsap.to(sharedHeader, { opacity: 0, duration: 0.18, onComplete: () => sharedHeader.classList.add('is-covered') });
      }
      return;
    }
    if (sharedHeader.classList.contains('is-covered')) {
      gsap.killTweensOf(sharedHeader);
      sharedHeader.classList.remove('is-covered');
      gsap.fromTo(sharedHeader, { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.1 });
    }
  }

  const titleEl = document.getElementById('header-page-title');
  const badgeEl = document.getElementById('header-page-badge');

  const pageInfo = {
    'home': { title: 'หน้าแรกการเรียน', badge: '' },
    'subject': { title: 'คลังรายวิชาทั้งหมด', badge: '10 วิชา 🎒' },
    'progress': { title: 'ความคืบหน้า & อันดับ', badge: '🏆 ซีซัน 1' },
    'videos': { title: 'คลิปสอน', badge: '🎬 Shorts + คลิปยาว' },
    'settings': { title: 'การตั้งค่า', badge: '' }
  }[ns] || { title: 'หน้าแรกการเรียน', badge: '' };

  if (titleEl && titleEl.textContent !== pageInfo.title) {
    gsap.to(titleEl, {
      opacity: 0,
      y: -3,
      duration: 0.12,
      onComplete: () => {
        titleEl.textContent = pageInfo.title;
        gsap.to(titleEl, { opacity: 1, y: 0, duration: 0.18 });
      }
    });
  }

  if (badgeEl) {
    if (pageInfo.badge) {
      badgeEl.textContent = pageInfo.badge;
      badgeEl.classList.remove('hidden');
      gsap.fromTo(badgeEl, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.18 });
    } else {
      badgeEl.classList.add('hidden');
    }
  }
}

// 🌟 Function จัดการ Modal กติการะบบดาว (Stars Info Modal)
function openStarInfoModal() {
  const modal = document.getElementById('star-info-modal');
  const card = document.getElementById('star-info-modal-card');
  if (!modal || !card) return;

  // ย้าย Modal ออกมาอยู่ใต้ document.body เพื่อให้อยู่เหนือ header และ navbar ครอบคลุมทั้งหน้าจอ 100%
  if (modal.parentElement !== document.body) {
    document.body.appendChild(modal);
  }

  modal.classList.remove('pointer-events-none');
  modal.setAttribute('aria-hidden', 'false');
  gsap.to(modal, { opacity: 1, duration: 0.2, overwrite: 'auto' });
  // Bottom Sheet: เลื่อนขึ้นมาจากขอบล่างของหน้าจอ
  gsap.fromTo(card, { yPercent: 100 }, { yPercent: 0, duration: 0.32, ease: "power3.out", overwrite: 'auto' });
}

function closeStarInfoModal() {
  const modal = document.getElementById('star-info-modal');
  const card = document.getElementById('star-info-modal-card');
  if (!modal || !card) return;
  gsap.to(card, { yPercent: 100, duration: 0.22, ease: "power2.in", overwrite: 'auto' });
  gsap.to(modal, {
    opacity: 0,
    duration: 0.22,
    overwrite: 'auto',
    onComplete: () => {
      modal.classList.add('pointer-events-none');
      modal.setAttribute('aria-hidden', 'true');
    }
  });
}

// ⚡ ดักคลิกเปิด/ปิด Modal ระบบดาว และ แถบ Nav ด้านล่าง
document.addEventListener('click', (e) => {
  // เปิด Modal ระบบดาว
  if (e.target.closest('#btn-star-info')) {
    e.preventDefault();
    openStarInfoModal();
    return;
  }
  // ปิด Modal ระบบดาว (ปุ่ม ✕ หรือ ปุ่ม เข้าใจแล้ว)
  if (e.target.closest('#btn-close-star-modal') || e.target.closest('#btn-confirm-star-modal')) {
    e.preventDefault();
    closeStarInfoModal();
    return;
  }
  // คลิกที่พื้นหลัง Backdrop ภายนอกการ์ด Modal
  const modal = document.getElementById('star-info-modal');
  if (modal && e.target === modal) {
    closeStarInfoModal();
    return;
  }

  // ดักคลิกที่แถบ Nav ด้านล่างเพื่ออัปเดตไอคอนแท็บทันที ตอบสนองเร็วระดับ 0ms
  const link = e.target.closest('#bottom-navbar a[data-nav]');
  if (!link) return;
  const targetNs = link.getAttribute('data-nav');
  if (targetNs) {
    updateActiveNav(targetNs);
  }
});

// กดปุ่ม ESC เพื่อปิด Modal
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const modal = document.getElementById('star-info-modal');
    if (modal && modal.getAttribute('aria-hidden') === 'false') {
      closeStarInfoModal();
    }
  }
});

// ========================================================
// 👤 PROFILE DROPDOWN & AUTH USER DATA RENDERING
// ========================================================

/**
 * อัปเดตข้อมูลผู้ใช้ลงใน Header และ Profile Dropdown DOM
 */
function renderUserProfileUI(user) {
  if (!user) return;

  const firstName = user.first_name || '';
  const lastName = user.last_name || '';
  const fullName = `${firstName} ${lastName}`.trim() || 'นักเรียน';
  const number = user.number != null && user.number !== '' ? user.number : '-';
  const studentId = user.student_id ? String(user.student_id) : '-';

  // 1. อัปเดตข้อมูลบนปุ่ม Profile ใน Header
  const headerName = document.getElementById('headerName');
  if (headerName) headerName.textContent = fullName;

  const headerStudentId = document.getElementById('headerStudentId');
  if (headerStudentId) headerStudentId.textContent = `เลขประจำตัว: ${studentId}`;

  // 2. รูปโปรไฟล์ + วงแหวนแพลน: js/study-identity.js โหลดรูปจริงที่ผู้ใช้เลือกจากเซิร์ฟเวอร์เอง
  //    (ไม่ใช้รูปสุ่ม/รูปสมมติ — ระหว่างรอเป็น skeleton)

  // 3. อัปเดตในการ์ด Dropdown
  const dropdownName = document.getElementById('dropdownName');
  if (dropdownName) dropdownName.textContent = fullName;

  const dropdownNumber = document.getElementById('dropdownNumber');
  if (dropdownNumber) dropdownNumber.textContent = `เลขที่ ${number}`;

  const dropdownStudentId = document.getElementById('dropdownStudentId');
  if (dropdownStudentId) dropdownStudentId.textContent = `เลขประจำตัว: ${studentId}`;
}

/**
 * ควบคุมการเปิด / ปิด Profile Popup Dropdown
 */
function initProfileDropdown() {
  const profileBtn = document.getElementById('profileBtn');
  const profileDropdown = document.getElementById('profileDropdown');
  const profileScrim = document.getElementById('profileScrim'); // ฉากหลังมืดตอนเปิดเมนู
  const logoutBtn = document.getElementById('dropdownLogoutBtn');
  let isOpen = false;

  if (!profileBtn || !profileDropdown) return;
  if (profileBtn._hasDropdownHandler) return;
  profileBtn._hasDropdownHandler = true;

  function openDropdown() {
    isOpen = true;
    profileDropdown.classList.remove('hidden');
    profileBtn.setAttribute('aria-expanded', 'true');
    if (profileScrim) profileScrim.classList.remove('hidden');

    if (typeof window.gsap !== 'undefined') {
      gsap.fromTo(profileDropdown,
        { opacity: 0, y: -8, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: "power2.out", overwrite: 'auto' }
      );
      if (profileScrim) {
        gsap.fromTo(profileScrim, { opacity: 0 }, { opacity: 1, duration: 0.2, overwrite: 'auto' });
      }
    } else {
      profileDropdown.style.opacity = '1';
      profileDropdown.style.transform = 'translateY(0) scale(1)';
    }
  }

  function closeDropdown() {
    isOpen = false;
    profileBtn.setAttribute('aria-expanded', 'false');
    if (typeof window.gsap !== 'undefined') {
      gsap.to(profileDropdown, {
        opacity: 0,
        scale: 0.95,
        duration: 0.15,
        ease: "power2.in",
        overwrite: 'auto',
        onComplete: () => profileDropdown.classList.add('hidden')
      });
      if (profileScrim) {
        gsap.to(profileScrim, {
          opacity: 0,
          duration: 0.15,
          overwrite: 'auto',
          onComplete: () => profileScrim.classList.add('hidden')
        });
      }
    } else {
      profileDropdown.classList.add('hidden');
      if (profileScrim) profileScrim.classList.add('hidden');
    }
  }

  // เปิด/ปิด เมื่อคลิกปุ่ม
  profileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isOpen) {
      closeDropdown();
    } else {
      openDropdown();
    }
  });

  // ปิดอัตโนมัติเมื่อคลิกพื้นที่อื่นบนหน้าจอ (Click Outside)
  document.addEventListener('click', (e) => {
    if (isOpen && !profileDropdown.contains(e.target) && !profileBtn.contains(e.target)) {
      closeDropdown();
    }
  });

  // ปิดเมื่อกด ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      closeDropdown();
    }
  });

  // ผูกปุ่ม Logout
  if (logoutBtn && !logoutBtn._hasLogoutHandler) {
    logoutBtn._hasLogoutHandler = true;
    logoutBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      logoutBtn.disabled = true;
      logoutBtn.innerHTML = `
        <svg class="animate-spin -ml-1 mr-2 h-3.5 w-3.5 text-rose-600 inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        กำลังออกจากระบบ...
      `;
      if (window.StudyAuth && typeof window.StudyAuth.logout === 'function') {
        await window.StudyAuth.logout();
      } else if (window.StudyEnv) {
        window.location.href = window.StudyEnv.getLoginPageUrl();
      }
    });
  }
}

/**
 * ตั้งปลายทางลิงก์ "ดูโปรไฟล์ส่วนตัว" ตาม environment ของหน้าที่เปิดอยู่ (ดู js/env.js)
 */
function initProfileLink() {
  const profileLink = document.getElementById('dropdownProfileLink');
  if (profileLink && window.StudyEnv) {
    profileLink.href = window.StudyEnv.getProfilePageUrl();
  }
}

/**
 * ปุ่ม "<" ที่แถบล่าง: พากลับ Dashboard ของเว็บหลัก (headface.app/dashboard หรือ beta.headface.app/dashboard ตามโดเมนของหน้านี้)
 * ปลายทางมาจาก js/env.js ที่เดียว ก่อนตั้งค่าเสร็จลิงก์ยังเป็น "#" จึงกดแล้วไม่พาไปที่ผิด
 */
function initDashboardLink() {
  const back = document.getElementById('navBackDashboard');
  if (back && window.StudyEnv && typeof window.StudyEnv.getDashboardUrl === 'function') {
    back.href = window.StudyEnv.getDashboardUrl();
  }
}

/**
 * ล้มเหลวแบบปิด (fail closed): เมื่อยังไม่ผ่านการตรวจสิทธิ์ ห้ามปล่อยให้ใช้หน้าได้
 * (guard โหลดไม่ขึ้น, ตรวจเซสชันกับ Backend ไม่ได้ เช่น ติด CORS/เซิร์ฟเวอร์ล่ม, หรือกำลังถูกส่งไปหน้า login)
 * ซ่อนเนื้อหาและบันทึก error เท่านั้น ไม่ redirect เองเพื่อไม่ให้เกิด loop ระหว่าง study กับหน้า login
 */
function failAuthGuardClosed(reason) {
  console.error('[StudyAuth] Page content hidden, session not verified:', reason);
  document.documentElement.style.display = 'none';
}

/**
 * เริ่มต้นตรวจสอบสิทธิ์ (Strict Route Guard) และดึงข้อมูลผู้ใช้
 */
async function initAuth() {
  initProfileDropdown();
  initProfileLink();
  initDashboardLink();

  // <script type="module"> ทำงานเสร็จก่อน DOMContentLoaded เสมอ
  // ถ้ายังไม่มี StudyAuth แปลว่า js/auth.js หรือ js/env.js โหลด/ทำงานไม่สำเร็จ
  if (!window.StudyAuth) {
    failAuthGuardClosed('window.StudyAuth is not defined (js/auth.js or js/env.js failed to load)');
    return;
  }

  // ส่งคำขอ GET /api/auth/me ทุกครั้งที่โหลด/รีเฟรชหน้า
  // (Strict Guard: Backend ตอบ 401 จะ Redirect ไปหน้า login ของ environment นั้นทันที)
  try {
    const user = await window.StudyAuth.requireAuth(true);
    if (user) {
      renderUserProfileUI(user);
    } else {
      failAuthGuardClosed('no verified session (redirecting to login, or the session check failed)');
    }
  } catch (err) {
    console.error('[StudyAuth] Authentication check failed:', err);
  }
}

// เริ่มต้นระบบเมื่อโหลดหน้า
document.addEventListener('DOMContentLoaded', () => {
  // หน้าเรียนไม่มี Barba container: ใช้ <body data-nav="..."> บอกแท็บเมนูล่างที่ต้องไฮไลต์
  const initialNs = document.querySelector('[data-barba="container"]')?.getAttribute('data-barba-namespace') || document.body.dataset.nav || 'home';

  // กำหนดความสูงเริ่มต้นให้ตรงกับหน้าแรกที่เปิด
  const blueBg = document.getElementById('mainBlueBg') || document.querySelector('.header-bg-shell');
  if (blueBg) {
    gsap.set(blueBg, { height: headerHeightFor(initialNs) });
  }
  currentNamespace = initialNs;
  // หมุนจอ/ย่อขยายหน้าต่างข้ามขนาดเดสก์ท็อป: ปรับพื้นที่สีเขียวให้พอดีกับ layout ใหม่ (หน้าเส้นทางเรียนวัดความสูงเอง)
  if (DESKTOP_MQ && blueBg) {
    const onMq = () => { if (currentNamespace && currentNamespace !== 'course') gsap.set(blueBg, { height: headerHeightFor(currentNamespace) }); };
    if (DESKTOP_MQ.addEventListener) DESKTOP_MQ.addEventListener('change', onMq); else if (DESKTOP_MQ.addListener) DESKTOP_MQ.addListener(onMq);
  }

  updateActiveNav(initialNs);
  updateSettingsLink(initialNs);
  updateSharedHeader(initialNs);
  initPageFeatures(document);
  initAuth();

  // Preload หน้าทั้งหมดลงแคช เพื่อให้ Barba สลับหน้าได้ทันที 0ms ไร้ดีเลย์
  ['index.html', 'subject.html', 'progress.html', 'videos.html', 'settings.html'].forEach(page => {
    fetch(page, { cache: 'force-cache' }).catch(() => {});
  });

  if (window.barba) {
    barba.init({
      prevent: ({ href }) => FLOW_PAGE_PATTERN.test(href || ''),
      transitions: [{
        name: 'fade-slide-transition',
        leave(data) {
          // หน้าเส้นทางเรียน: ถอดตัวฟังเหตุการณ์ออกก่อนสลับหน้า
          if (data.current.container && data.current.container.__courseCtl) data.current.container.__courseCtl.dispose();
          if (data.current.container && data.current.container.__videosCtl) data.current.container.__videosCtl.dispose();
          if (data.current.container && data.current.container.__settingsCtl) data.current.container.__settingsCtl.dispose();
          gsap.killTweensOf([
            data.current.container,
            '#mainBlueBg',
            '.header-bg-shell'
          ]);

          // ปิดและลบ Modal ดาว หากค้างอยู่ใน body เมื่อเปลี่ยนหน้า
          const starModal = document.getElementById('star-info-modal');
          if (starModal && starModal.parentElement === document.body) {
            starModal.remove();
          }

          // เฟดหน้าเก่าออกอย่างนุ่มนวล
          return gsap.to(data.current.container, {
            opacity: 0,
            y: -10,
            duration: 0.2,
            ease: "power2.inOut",
            onComplete: () => {
              if (data.current.container) {
                data.current.container.style.display = 'none';
              }
            }
          });
        },
        beforeEnter(data) {
          const activeContainer = data.next.container;
          gsap.set(activeContainer, { opacity: 0, y: 10 });

          // จัดลำดับ DOM ให้ activeContainer อยู่ก่อน #bottom-navbar และอยู่หลัง #shared-top-header เสมอ
          const bottomNav = document.getElementById('bottom-navbar');
          if (bottomNav && activeContainer.nextElementSibling !== bottomNav) {
            bottomNav.parentNode.insertBefore(activeContainer, bottomNav);
          }

          const ns = data.next.namespace || getNamespaceFromHref(data.next.url.path);

          // อัปเดตชื่อหน้าและ Badge ใน Shared Header นิ่งๆ ไร้การเลื่อนตำแหน่ง
          updateSharedHeader(ns);

          // ==========================================
          // 🚀 จัดการพื้นที่โค้งสีฟ้า (Hook: beforeEnter)
          // Duration: 0.5s, Easing: "power3.inOut" (ตามที่กำหนดใน Reference)
          // ==========================================
          const blueBg = document.getElementById('mainBlueBg') || document.querySelector('.header-bg-shell');
          if (blueBg) {
            let targetHeight = headerHeightFor(ns);
            let bgSpeed = 0.5;
            gsap.to(blueBg, {
              height: targetHeight,
              duration: bgSpeed,
              ease: "power3.inOut"
            });
          }

          currentNamespace = ns;
          updateActiveNav(ns);
          updateSettingsLink(ns);
          window.scrollTo(0, 0);
        },
        async enter(data) {
          initPageFeatures(data.next.container, data.next.url.href);

          // 🛡️ Request Auth ยืนยันตัวตนกับ Backend ทุกครั้งที่มีการเปลี่ยนหน้าภายในเว็บ (Strict Route Guard)
          if (window.StudyAuth) {
            try {
              const user = await window.StudyAuth.requireAuth(true);
              if (user) {
                renderUserProfileUI(user);
              } else {
                failAuthGuardClosed('no verified session (redirecting to login, or the session check failed)');
              }
            } catch (err) {
              console.error('[StudyAuth] Transition auth check failed:', err);
            }
          }

          // เฟดหน้าใหม่เข้ามาอย่างนุ่มนวล
          return gsap.to(data.next.container, {
            opacity: 1,
            y: 0,
            duration: 0.25,
            ease: "power2.out"
          });
        }
      }]
    });
  }
});
