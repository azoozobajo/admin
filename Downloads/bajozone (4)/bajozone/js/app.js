/* ================================================================
   BajoZone — Main Application Engine  v3.0
   5 updates: book pages, remove visits stat, editable ticker,
   popup banner, rich about page
   ================================================================ */
'use strict';

/* ── CMS ─────────────────────────────────────── */
const CMS = {
  db: null, LS_KEY: 'bz_db_v6',
  async init() {
    const s = localStorage.getItem(this.LS_KEY);
    if (s) {
      try { this.db = JSON.parse(s); } catch(e) { this.db = null; }
    }
    if (!this.db) {
      try {
        const r = await fetch('data/db.json?t=' + Date.now());
        if (!r.ok) throw 0;
        this.db = await r.json();
        localStorage.setItem(this.LS_KEY, JSON.stringify(this.db));
      } catch(_) {
        // fallback to previously loaded data if parse succeeded
      }
    }
    return !!this.db;
  },
  s(k, fb) { return this.db?.settings?.[k] ?? fb ?? ''; },
  list(k)  { return this.db?.[k] ?? []; }
};

/* ── Lang ────────────────────────────────────── */
const Lang = {
  cur: localStorage.getItem('bz_lang') || 'ar',
  str(o, fb = '') { if (!o) return fb; return o[this.cur] || o.ar || o.en || fb; },
  t(k) { return (i18n[this.cur] || i18n.ar)[k] || i18n.ar[k] || k; },
  toggle() {
    this.cur = this.cur === 'ar' ? 'en' : 'ar';
    localStorage.setItem('bz_lang', this.cur);
    applyLang();
    Router.go(Router.cur, false);
    renderNav(); renderFooter();
  }
};

/* ── i18n ────────────────────────────────────── */
const i18n = {
  ar: {
    home:'الرئيسية', articles:'المقالات', books:'الكتب', about:'تعرف علي',
    buyNow:'اشتر الآن', downloadFree:'تحميل مجاني', readMore:'اقرأ المزيد',
    latestArticles:'آخر المقالات', ourBooks:'مكتبتنا', aboutUs:'تعرف علي',
    eyebrow:'منصة علم المواهب الكروية',
    h1_1:'اكتشف', h1_2:'المواهب', h1_3:'الحقيقية',
    heroSub:'منصة متخصصة تجمع العلم والميدان في اكتشاف وتطوير المواهب الكروية — من الناشئين حتى الاحتراف',
    exploreBtn:'استكشف المقالات', booksBtn:'مكتبتنا',
    aboutLabel:'عبدالعزيز باجخيف', viewAll:'عرض الكل',
    noArticles:'لا توجد مقالات حتى الآن', noBooks:'لا توجد كتب حتى الآن',
    back:'← العودة للمقالات', backBooks:'← العودة للكتب',
    contactUs:'تواصل معنا', rights:'جميع الحقوق محفوظة',
    s_art:'مقال متخصص', s_bks:'كتاب منشور',
    all:'الكل', comingSoon:'قريباً', onAmazon:'على أمازون',
    whatsapp:'واتساب', email:'البريد الإلكتروني', phone:'هاتف',
    snapchat:'سناب شات', tiktok:'تيك توك', facebook:'فيسبوك',
    instagram:'إنستقرام', twitter:'تويتر / X',
    close:'إغلاق', bookDetails:'تفاصيل الكتاب',
    ticker_default:'اكتشاف المواهب ✦ تطوير اللاعبين ✦ كشافة كرة القدم ✦ علوم الرياضة ✦ BajoZone'
  },
  en: {
    home:'Home', articles:'Articles', books:'Books', about:'Meet Abdulaziz',
    buyNow:'Buy Now', downloadFree:'Free Download', readMore:'Read More',
    latestArticles:'Latest Articles', ourBooks:'Our Books', aboutUs:'Meet Abdulaziz',
    eyebrow:'Football Talent Science Platform',
    h1_1:'Discover', h1_2:'Real', h1_3:'Talent',
    heroSub:'A specialized platform merging science and field expertise in football talent identification and development — from youth to professional level.',
    exploreBtn:'Explore Articles', booksBtn:'Our Books',
    aboutLabel:'Abdulaziz Bajkhaif', viewAll:'View All',
    noArticles:'No articles yet', noBooks:'No books yet',
    back:'← Back to Articles', backBooks:'← Back to Books',
    contactUs:'Contact Us', rights:'All Rights Reserved',
    s_art:'Articles', s_bks:'Published Books',
    all:'All', comingSoon:'Coming Soon', onAmazon:'On Amazon',
    whatsapp:'WhatsApp', email:'Email', phone:'Phone',
    snapchat:'Snapchat', tiktok:'TikTok', facebook:'Facebook',
    instagram:'Instagram', twitter:'Twitter / X',
    close:'Close', bookDetails:'Book Details',
    ticker_default:'Talent Identification ✦ Player Development ✦ Football Scouting ✦ Sports Science ✦ BajoZone'
  }
};

/* ── Analytics ───────────────────────────────── */
const Stats = {
  KEY: 'bz_analytics_v1',
  data: {
    sessions: 0,
    pageviews: 0,
    articleViews: {},
    bookDownloads: {},
    shareCounts: { whatsapp: 0, x: 0, instagram: 0, facebook: 0, linkedin: 0, copy: 0, pdf: 0 },
    articleShares: {},
    events: [],
    firstSeen: '',
    lastSeen: ''
  },
  load() {
    const raw = localStorage.getItem(this.KEY);
    if (!raw) return;
    try { const parsed = JSON.parse(raw); if (parsed && typeof parsed === 'object') this.data = { ...this.data, ...parsed }; } catch (_) {}
  },
  save() { localStorage.setItem(this.KEY, JSON.stringify(this.data)); },
  log(type, payload = {}) {
    if (!Array.isArray(this.data.events)) this.data.events = [];
    this.data.events.push({ type, at: new Date().toISOString(), ...payload });
    if (this.data.events.length > 1500) this.data.events = this.data.events.slice(-1500);
  },
  init() {
    this.load();
    if (!this.data.firstSeen) this.data.firstSeen = new Date().toISOString();
    if (!sessionStorage.getItem('bz_analytics_session')) {
      sessionStorage.setItem('bz_analytics_session', '1');
      this.data.sessions = (this.data.sessions || 0) + 1;
      this.log('session');
    }
    this.data.lastSeen = new Date().toISOString();
    this.save();
  },
  recordPageview() {
    this.data.pageviews = (this.data.pageviews || 0) + 1;
    this.data.lastSeen = new Date().toISOString();
    this.log('pageview', { path: Router?.cur || location.hash || '/' });
    this.save();
  },
  recordArticleView(id) {
    if (!id) return;
    this.data.articleViews[id] = (this.data.articleViews[id] || 0) + 1;
    this.log('article_view', { articleId: id });
    this.save();
  },
  recordBookDownload(id) {
    if (!id) return;
    if (!this.data.bookDownloads) this.data.bookDownloads = {};
    this.data.bookDownloads[id] = (this.data.bookDownloads[id] || 0) + 1;
    this.log('book_download', { bookId: id });
    this.save();
  },
  recordShare(channel, articleId) {
    if (!channel) return;
    this.data.shareCounts[channel] = (this.data.shareCounts[channel] || 0) + 1;
    if (articleId) {
      if (!this.data.articleShares) this.data.articleShares = {};
      if (!this.data.articleShares[articleId]) this.data.articleShares[articleId] = {};
      this.data.articleShares[articleId][channel] = (this.data.articleShares[articleId][channel] || 0) + 1;
    }
    this.log('share', { channel, articleId: articleId || '' });
    this.save();
  },
  totalShares() {
    return Object.values(this.data.shareCounts || {}).reduce((sum, value) => sum + (value || 0), 0);
  },
  getTopArticles(n = 5) {
    return Object.entries(this.data.articleViews || {}).sort(([,a], [,b]) => b - a).slice(0, n);
  }
};

/* ── Social SVG icons ────────────────────────── */
const SI = {
  whatsapp:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.18.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.44-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51-.17 0-.37-.01-.57-.01s-.52.07-.79.37c-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.19 1.87.12.57-.08 1.76-.72 2-1.41.25-.69.25-1.29.18-1.41-.07-.13-.27-.2-.57-.35zm-5.47 7.47C4.93 21.85 0 16.92 0 12 0 5.37 5.37 0 12 0s12 5.37 12 12-5.37 12-12 12zm0-22C5.93 1.85 1.85 5.93 1.85 12c0 2.23.65 4.31 1.77 6.07L2.5 21.5l3.55-1.1A10.15 10.15 0 0012 22.15c5.6 0 10.15-4.55 10.15-10.15S17.6 1.85 12 1.85z"/></svg>',
  email:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>',
  phone:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/></svg>',
  snapchat:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 0C8.96 0 6.33 2.63 6.33 5.67c0 .3.03.6.07.89L4.7 7.79c-.23.24-.23.61 0 .85l1.36 1.36c-.3.93-.48 1.93-.5 2.95-.6.19-1.19.48-1.7.89-.32.26-.4.71-.2 1.05.21.35.65.47 1.01.28.58-.31 1.21-.49 1.85-.54.54 1.06 1.67 1.77 2.91 1.77s2.37-.71 2.91-1.77c.64.05 1.27.23 1.85.54.36.19.8.07 1.01-.28.2-.34.12-.79-.2-1.05-.51-.41-1.1-.7-1.7-.89-.02-1.02-.2-2.02-.5-2.95l1.36-1.36c.23-.24.23-.61 0-.85l-1.7-1.23c.04-.29.07-.59.07-.89C17.67 2.63 15.04 0 12 0z"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.16 8.16 0 004.77 1.52V6.74a4.85 4.85 0 01-1-.05z"/></svg>',
  facebook:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.62 23.1 24 18.1 24 12.07z"/></svg>',
  instagram:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85 0 3.2-.01 3.58-.07 4.85-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07-3.2 0-3.58-.01-4.85-.07-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12c0-3.2.01-3.58.07-4.85C2.38 3.86 3.9 2.31 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zm0-2.16C8.74 0 8.33.01 7.05.07 2.7.27.27 2.7.07 7.05.01 8.33 0 8.74 0 12c0 3.26.01 3.67.07 4.95.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24c3.26 0 3.67-.01 4.95-.07 4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95 0-3.26-.01-3.67-.07-4.95-.2-4.35-2.62-6.78-6.98-6.98C15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 100 12.32A6.16 6.16 0 0012 5.84zM12 16a4 4 0 110-8 4 4 0 010 8zm6.4-11.85a1.44 1.44 0 100 2.88 1.44 1.44 0 000-2.88z"/></svg>',
  twitter:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24H16.17l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25H8.08l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z"/></svg>'
};

/* ── Router ──────────────────────────────────── */
const Router = {
  routes: {}, cur: '/',
  reg(p, fn) { this.routes[p] = fn; },
  go(path, push = true) {
    if (push) history.pushState({}, '', '#' + path);
    if (!path.startsWith('/article/')) document.body.classList.remove('focus-reading');
    this.cur = path;
    const parts = path.replace(/^\//, '').split('/');
    const base = '/' + (parts[0] || '');
    const param = parts[1] || null;
    (this.routes[base] || this.routes['/'])?.(param);
    document.querySelectorAll('.nav-links a, .mobile-nav a').forEach(a => {
      const h = (a.getAttribute('href') || '').replace('#', '');
      a.classList.toggle('active', h === base || (base === '/' && h === '/'));
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    Stats.recordPageview();
    updateNavLogoMode();
  },
  init() {
    window.addEventListener('popstate', () => this.go(location.hash.replace('#', '') || '/', false));
    this.go(location.hash.replace('#', '') || '/', false);
  }
};

/* ── Helpers ─────────────────────────────────── */
function fmtDate(s) {
  if (!s) return '';
  return new Date(s).toLocaleDateString(Lang.cur === 'ar' ? 'ar-SA' : 'en-GB',
    { year: 'numeric', month: 'long', day: 'numeric' });
}

let _revObs;
function initReveal() {
  if (_revObs) _revObs.disconnect();
  _revObs = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); _revObs.unobserve(e.target); } });
  }, { threshold: 0.08 });
  setTimeout(() => document.querySelectorAll('.reveal').forEach(el => _revObs.observe(el)), 80);
}

function applyLang() {
  document.documentElement.lang = Lang.cur;
  document.documentElement.dir  = Lang.cur === 'ar' ? 'rtl' : 'ltr';
  const btn = document.getElementById('lang-btn');
  if (btn) btn.textContent = Lang.cur === 'ar' ? 'EN' : 'عربي';
}
function showToast(msg) {
  const el = document.createElement('div');
  el.className = 'bz-toast';
  el.textContent = msg;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('visible'));
  setTimeout(() => { el.classList.remove('visible'); setTimeout(() => el.remove(), 300); }, 2800);
}
function hideBootLoader() {
  const el = document.getElementById('boot-loader');
  if (!el) return;
  el.classList.add('fade');
  setTimeout(() => el.remove(), 550);
}
function setMetaTag(name, content, property = false) {
  if (!content) return;
  const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
  let tag = document.head.querySelector(selector);
  if (!tag) {
    tag = document.createElement('meta');
    if (property) tag.setAttribute('property', name);
    else tag.setAttribute('name', name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}
function updatePageMeta(title, description, image, url) {
  document.title = title;
  setMetaTag('description', description);
  setMetaTag('og:title', title, true);
  setMetaTag('og:description', description, true);
  setMetaTag('og:image', image || CMS.s('logo', 'assets/images/logo-bajo.png'), true);
  setMetaTag('og:url', url || location.href, true);
  setMetaTag('twitter:card', 'summary_large_image');
  setMetaTag('twitter:title', title);
  setMetaTag('twitter:description', description);
  setMetaTag('twitter:image', image || CMS.s('logo', 'assets/images/logo-bajo.png'));
}
function copyTextToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      resolve();
    } catch (err) {
      reject(err);
    }
    ta.remove();
  });
}
function getShareUrl(id) {
  return `${location.origin}${location.pathname}#/article/${id}`;
}
function trackBookDownload(id) {
  Stats.recordBookDownload(id);
}
function toggleFocusReading() {
  document.body.classList.toggle('focus-reading');
}
function jsArg(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ');
}
function shareArticle(channel, id, title) {
  const url = getShareUrl(id);
  const text = `${title}\n${url}`;
  Stats.recordShare(channel, id);
  if (channel === 'whatsapp') {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    return;
  }
  if (channel === 'x') {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`, '_blank');
    return;
  }
  if (channel === 'instagram') {
    if (navigator.share) {
      navigator.share({ title, text, url }).catch(() => {
        copyTextToClipboard(url).then(() => showToast('Link copied to clipboard')); 
      });
    } else {
      copyTextToClipboard(url).then(() => showToast('Link copied to clipboard'));
    }
    return;
  }
  if (channel === 'facebook') {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
    return;
  }
  if (channel === 'linkedin') {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank');
    return;
  }
  if (channel === 'copy') {
    copyTextToClipboard(url).then(() => showToast(Lang.cur === 'ar' ? 'تم نسخ الرابط' : 'Link copied'));
    return;
  }
}
function downloadArticlePDF(id) {
  const a = CMS.list('articles').find(x => x.id === id || x.slug === id);
  if (!a) return;
  Stats.recordShare('pdf', a.id);
  const t = Lang.str({ ar: a.title_ar, en: a.title_en });
  const c = Lang.str({ ar: a.category_ar, en: a.category_en });
  const con = parseCallouts(Lang.str({ ar: a.content_ar, en: a.content_en }));
  const url = getShareUrl(id);
  const isAr = Lang.cur === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';
  const align = isAr ? 'right' : 'left';
  const author = isAr ? 'عبدالعزيز باجخيف' : 'Abdulaziz Bajkhaif';
  const authorLabel = isAr ? 'الكاتب' : 'Author';
  const dateLabel = isAr ? 'التاريخ' : 'Date';
  const sourceLabel = isAr ? 'المصدر' : 'Source';
  const siteUrl = 'www.bajozone.com';
  const logo = CMS.s('logo', 'assets/images/logo-bajo.png');
  const image = a.image ? `<img class="hero-img" src="${a.image}" alt="${t}">` : '';
  const html = `<!doctype html>
<html lang="${Lang.cur}" dir="${dir}">
<head>
  <meta charset="utf-8">
  <title>${t}</title>
  <style>
    @page { margin: 18mm 16mm 22mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: ${isAr ? "'Tajawal', 'Arial'" : "'Arial', 'Helvetica'"}, sans-serif;
      color: #111;
      background: #fff;
      direction: ${dir};
      text-align: ${align};
    }
    .pdf-page { max-width: 820px; margin: 0 auto; padding-bottom: 48px; }
    .pdf-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 24px;
      border-bottom: 2px solid #111;
      padding-bottom: 18px;
      margin-bottom: 28px;
    }
    [dir="rtl"] .pdf-head { flex-direction: row-reverse; }
    .pdf-logo {
      width: 58px;
      height: auto;
      object-fit: contain;
      flex: 0 0 auto;
    }
    .pdf-brand { font-size: 12px; letter-spacing: .18em; color: #8a6a2e; font-weight: 700; margin-bottom: 8px; }
    h1 {
      font-size: 34px;
      line-height: 1.25;
      margin: 0 0 14px;
      color: #111;
      font-weight: 800;
    }
    .pdf-meta {
      display: grid;
      gap: 6px;
      color: #555;
      font-size: 13px;
      line-height: 1.6;
    }
    .pdf-meta b { color: #111; }
    .hero-img {
      width: 100%;
      max-height: 420px;
      object-fit: cover;
      display: block;
      margin: 26px 0;
      border: 1px solid #ddd;
    }
    .content {
      margin-top: 22px;
      font-size: 16px;
      line-height: 1.9;
    }
    .content h2 { font-size: 24px; margin: 34px 0 12px; line-height: 1.35; }
    .content h3 { font-size: 19px; margin: 26px 0 10px; }
    .content p { margin: 0 0 14px; }
    .content ul, .content ol { margin: 0 0 16px; padding-inline-start: 24px; }
    .content li { margin-bottom: 6px; }
    .content img { max-width: 100%; height: auto; display: block; margin: 22px auto; border: 1px solid #ddd; }
    blockquote, .article-callout {
      border-inline-start: 4px solid #c8a86e;
      background: #f7f2e8;
      padding: 14px 18px;
      margin: 24px 0;
      color: #222;
    }
    iframe, video { max-width: 100%; }
    .pdf-footer {
      position: fixed;
      left: 16mm;
      right: 16mm;
      bottom: 8mm;
      border-top: 1px solid #ddd;
      padding-top: 8px;
      color: #666;
      font-size: 11px;
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    [dir="rtl"] .pdf-footer { flex-direction: row-reverse; }
    .pdf-footer strong { color: #111; }
  </style>
</head>
<body>
  <main class="pdf-page">
    <header class="pdf-head">
      <div>
        <div class="pdf-brand">BAJOZONE</div>
        <h1>${t}</h1>
        <div class="pdf-meta">
          <div><b>${authorLabel}:</b> ${author}</div>
          <div><b>${dateLabel}:</b> ${fmtDate(a.date)}</div>
          <div><b>${sourceLabel}:</b> ${siteUrl}</div>
          <div>${c}</div>
        </div>
      </div>
      <img class="pdf-logo" src="${logo}" alt="BajoZone">
    </header>
    ${image}
    <article class="content">${con}</article>
  </main>
  <footer class="pdf-footer">
    <span><strong>BAJOZONE</strong> — ${siteUrl}</span>
    <span>${url}</span>
  </footer>
</body>
</html>`;
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 500);
}
function updateNavLogoMode() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  nav.classList.toggle('dark-logo', Router.cur === '/' && window.scrollY < 60);
}
/* ── Nav ─────────────────────────────────────── */
function renderNav() {
  applyLang();
  const ne = document.getElementById('nav-brand-name');
  if (ne) ne.textContent = CMS.s('site_name_en', 'BajoZone');
  const li = document.getElementById('nav-logo');
  if (li) li.src = CMS.s('logo', 'assets/images/logo-bajo.png');
  const ul = document.getElementById('nav-links');
  if (ul) ul.innerHTML = `
    <li><a href="#/" onclick="Router.go('/')">${Lang.t('home')}</a></li>
    <li><a href="#/articles" onclick="Router.go('/articles')">${Lang.t('articles')}</a></li>
    <li><a href="#/books" onclick="Router.go('/books')">${Lang.t('books')}</a></li>
    <li><a href="#/about" onclick="Router.go('/about')">${Lang.t('about')}</a></li>`;
  const mob = document.getElementById('mobile-links');
  if (mob) mob.innerHTML = `
    <li><a href="#/" onclick="document.getElementById('mobile-nav').classList.remove('open');Router.go('/')">${Lang.t('home')}</a></li>
    <li><a href="#/articles" onclick="document.getElementById('mobile-nav').classList.remove('open');Router.go('/articles')">${Lang.t('articles')}</a></li>
    <li><a href="#/books" onclick="document.getElementById('mobile-nav').classList.remove('open');Router.go('/books')">${Lang.t('books')}</a></li>
    <li><a href="#/about" onclick="document.getElementById('mobile-nav').classList.remove('open');Router.go('/about')">${Lang.t('about')}</a></li>`;
}

/* ── Footer ──────────────────────────────────── */
function renderFooter() {
  const soc = CMS.s('social', {});
  const year = new Date().getFullYear();
  const SM = [
    { key:'whatsapp', href: v => `https://wa.me/${v.replace(/\D/g,'')}` },
    { key:'email',    href: v => `mailto:${v}` },
    { key:'phone',    href: v => `tel:${v}` },
    { key:'snapchat', href: v => `https://snapchat.com/add/${v}` },
    { key:'tiktok',   href: v => `https://tiktok.com/@${v.replace('@','')}` },
    { key:'facebook', href: v => v.startsWith('http') ? v : `https://facebook.com/${v}` },
    { key:'instagram',href: v => `https://instagram.com/${v.replace('@','')}` },
    { key:'twitter',  href: v => `https://x.com/${v.replace('@','')}` }
  ];
  const active = SM.filter(s => soc[s.key]?.visible && soc[s.key]?.value);
  const nameEn = CMS.s('site_name_en', 'BajoZone');
  const desc = Lang.cur === 'ar' ? CMS.s('about_ar', '') : CMS.s('about_en', '');
  const cats = CMS.list('categories');
  document.getElementById('site-footer').innerHTML = `
    <footer>
      <div class="container">
        <div class="footer-grid">
          <div>
            <img class="footer-brand-logo" src="${CMS.s('logo','assets/images/logo-bajo.png')}" alt="${nameEn}" onerror="this.style.display='none'">
            <div class="footer-brand-name">${nameEn}</div>
            <p class="footer-brand-desc">${desc}</p>
          </div>
          <div>
            <div class="footer-col-title">${Lang.t('articles')}</div>
            <ul class="footer-nav">
              ${cats.map(c => `<li><a href="#/articles" onclick="Router.go('/articles')">${Lang.str({ar:c.name_ar,en:c.name_en})}</a></li>`).join('')}
            </ul>
          </div>
          <div>
            <div class="footer-col-title">${Lang.t('contactUs')}</div>
            ${active.length
              ? `<div class="social-bar">${active.map(s => `<a class="social-btn" href="${s.href(soc[s.key].value)}" target="_blank" rel="noopener" title="${Lang.t(s.key)}">${SI[s.key]||'•'}</a>`).join('')}</div>`
              : `<p style="font-size:.8rem;color:var(--warm-dark);">${Lang.cur==='ar'?'أضف وسائل تواصلك من لوحة التحكم':'Add social links from admin panel.'}</p>`}
          </div>
        </div>
        <div class="footer-bottom">
          <span class="footer-copy">© ${year} ${nameEn} — ${Lang.t('rights')}</span>
          <span class="footer-mark">BajoZone</span>
        </div>
      </div>
    </footer>`;
}

/* ── Popup Banner ────────────────────────────── */
function maybeShowPopup() {
  const popup = CMS.s('popup', null);
  if (!popup?.enabled) return;
  // Show once per session
  if (sessionStorage.getItem('bz_popup_shown')) return;
  sessionStorage.setItem('bz_popup_shown', '1');
  const delay = (popup.delay || 2) * 1000;
  setTimeout(() => {
    const msg = Lang.cur === 'ar' ? (popup.message_ar || '') : (popup.message_en || '');
    const img = popup.image || '';
    const el = document.createElement('div');
    el.id = 'bz-popup';
    el.style.cssText = 'position:fixed;inset:0;z-index:8000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.82);backdrop-filter:blur(10px);animation:fadein .4s ease;';
    el.innerHTML = `
      <div style="background:#141414;border:1px solid rgba(255,255,255,.1);max-width:520px;width:100%;position:relative;overflow:hidden;">
        ${img ? `<img src="${img}" style="width:100%;max-height:280px;object-fit:cover;display:block;filter:grayscale(.3);">` : ''}
        <div style="padding:28px 32px 24px;">
          <div style="font-family:var(--ff-mono);font-size:.65rem;letter-spacing:.3em;color:var(--gold);text-transform:uppercase;margin-bottom:12px;">BajoZone</div>
          <div style="color:var(--paper);font-size:1.05rem;line-height:1.8;">${msg}</div>
          <button onclick="document.getElementById('bz-popup').remove()" style="margin-top:22px;background:var(--paper);color:var(--ink);border:none;padding:10px 28px;font-weight:700;cursor:pointer;font-size:.88rem;">${Lang.t('close')} ×</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', e => { if (e.target === el) el.remove(); });
  }, delay);
}

function maybeShowNewArticleBar() {
  const cfg = CMS.s('new_article_bar', { enabled: true });
  if (cfg?.enabled === false) return;
  if (sessionStorage.getItem('bz_new_bar_closed')) return;
  if (document.getElementById('new-article-bar')) return;
  const article = CMS.list('articles').find(a => a.is_new === true);
  if (!article) return;
  const title = Lang.str({ ar: article.title_ar, en: article.title_en });
  const el = document.createElement('div');
  el.id = 'new-article-bar';
  el.className = 'new-article-bar';
  el.innerHTML = `
    <button type="button" class="new-bar-close" aria-label="${Lang.cur === 'ar' ? 'إغلاق' : 'Close'}">×</button>
    <button type="button" class="new-bar-link">
      <span>${Lang.cur === 'ar' ? 'مقال جديد' : 'New article'}</span>
      <strong>${title}</strong>
    </button>`;
  document.body.prepend(el);
  document.body.classList.add('has-new-bar');
  el.querySelector('.new-bar-link')?.addEventListener('click', () => Router.go(`/article/${article.id}`));
  el.querySelector('.new-bar-close')?.addEventListener('click', () => {
    sessionStorage.setItem('bz_new_bar_closed', '1');
    document.body.classList.remove('has-new-bar');
    el.remove();
  });
}

/* ── Ticker text ─────────────────────────────── */
function getTickerText() {
  const custom = Lang.cur === 'ar'
    ? CMS.s('ticker_ar', '')
    : CMS.s('ticker_en', '');
  return custom || Lang.t('ticker_default');
}

function stripHtml(html = '') {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function readingMinutes(a) {
  const explicit = Number(a.read_time || a.reading_time || a.reading_minutes || 0);
  if (explicit > 0) return Math.max(1, Math.round(explicit));
  const content = Lang.str({ ar: a.content_ar, en: a.content_en }, '');
  const words = stripHtml(content).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / (Lang.cur === 'ar' ? 180 : 220)));
}

function readingLabel(a) {
  const n = readingMinutes(a);
  return Lang.cur === 'ar' ? `${n} د قراءة` : `${n} min read`;
}

function levelLabel(a) {
  const raw = String(a.level || a.difficulty || '').toLowerCase();
  const map = {
    beginner: { ar: 'مبتدئ', en: 'Beginner' },
    basic: { ar: 'مبتدئ', en: 'Beginner' },
    intermediate: { ar: 'متوسط', en: 'Intermediate' },
    medium: { ar: 'متوسط', en: 'Intermediate' },
    advanced: { ar: 'متقدم', en: 'Advanced' },
    expert: { ar: 'متخصص', en: 'Expert' },
    specialized: { ar: 'متخصص', en: 'Expert' }
  };
  const value = map[raw] || { ar: 'متوسط', en: 'Intermediate' };
  return Lang.cur === 'ar' ? value.ar : value.en;
}

function articleCategories(a, limit = 2) {
  const ids = Array.isArray(a.category_ids) ? a.category_ids : (a.category_id ? [a.category_id] : []);
  const fromIds = ids.map(id => CMS.list('categories').find(c => c.id === id)).filter(Boolean)
    .map(c => Lang.str({ ar: c.name_ar, en: c.name_en }));
  const fallback = Lang.str({ ar: a.category_ar, en: a.category_en }, '');
  return (fromIds.length ? fromIds : [fallback]).filter(Boolean).slice(0, limit);
}

function categoryChips(a, limit = 2) {
  return articleCategories(a, limit).map(c => `<span class="cat-chip">${c}</span>`).join('');
}

function parseCallouts(html = '') {
  return String(html)
    .replace(/<p>\s*:::callout\s*<\/p>([\s\S]*?)<p>\s*:::\s*<\/p>/g, (_, body) => {
      const clean = body.trim();
      return `<aside class="article-callout">${clean}</aside>`;
    })
    .replace(/:::callout\s*([\s\S]*?):::/g, (_, body) => {
    const clean = body
      .replace(/^(<br\s*\/?>|\s)+/i, '')
      .replace(/(<br\s*\/?>|\s)+$/i, '')
      .trim();
    return `<aside class="article-callout">${clean}</aside>`;
  });
}

/* ── Book card (grid) ────────────────────────── */
function bkCard(b) {
  const t = Lang.str({ ar: b.title_ar, en: b.title_en });
  const s = Lang.str({ ar: b.subtitle_ar, en: b.subtitle_en });
  let badge = '';
  if (b.amazon_url && b.available) badge = `<div class="amazon-tag"><svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor"><path d="M13.23 10.56v-.45c-.96.1-2.13.16-3.13.16-2.56 0-4.7-.61-4.7-3.08 0-2.51 2.28-3.6 5.46-3.6.95 0 1.97.1 2.93.31l.36.08v-.42c0-1.31-.72-1.97-2.13-1.97-1.18 0-2.08.23-3.08.6l-.36.13-.52-1.6.31-.12c1.21-.47 2.33-.7 3.58-.7 2.53 0 3.93 1.37 3.93 3.81v7.22h-2.65zm0-1.64l-.35-.09c-.65-.16-1.44-.26-2.31-.26-1.67 0-2.77.49-2.77 1.7 0 1.14 1 1.57 2.63 1.57 1 0 1.94-.13 2.8-.37v-2.55zm8.78 4.74c-1.83 1.25-3.75 1.78-5.7 1.78-2.94 0-5.44-1.12-7.37-2.93l-.46-.43.73-.89.44.41c1.74 1.63 3.93 2.59 6.52 2.59 1.64 0 3.26-.43 4.82-1.42l.65-.39.44.73-.47.55z"/></svg> Amazon</div>`;
  else if (b.external_url && b.available) badge = `<div class="amazon-tag" style="background:var(--gold);color:#111;">↓ FREE</div>`;
  return `
    <div class="book-card reveal" onclick="Router.go('/book/${b.id}')" style="cursor:pointer;" role="button" tabindex="0" onkeydown="if(event.key==='Enter')Router.go('/book/${b.id}')">
      <div class="book-cover-wrap">
        ${b.cover
          ? `<img class="book-cover" src="${b.cover}" alt="${t}" loading="lazy" onerror="this.style.display='none'">`
          : `<div class="book-cover-ph"><span class="icon">📚</span><span class="name">${t}</span></div>`}
        ${badge}
      </div>
      <div class="book-info">
        <h3 class="book-title">${t}</h3>
        <p class="book-sub">${s}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:16px;border-top:1px solid var(--line-s);">
          <span style="font-family:var(--ff-mono);font-size:.68rem;color:var(--warm-dark);">${b.price||''}</span>
          <span style="font-family:var(--ff-mono);font-size:.72rem;color:var(--gold);">${Lang.t('readMore')} →</span>
        </div>
      </div>
    </div>`;
}

/* ── Book single page ────────────────────────── */
function renderBookSingle(id) {
  const b = CMS.list('books').find(x => x.id === id);
  if (!b) { Router.go('/books'); return; }
  const t = Lang.str({ ar: b.title_ar, en: b.title_en });
  const s = Lang.str({ ar: b.subtitle_ar, en: b.subtitle_en });
  const d = Lang.str({ ar: b.description_ar, en: b.description_en });
  let cta = '';
  if (b.amazon_url && b.available) {
    cta = `<a class="book-buy" href="${b.amazon_url}" target="_blank" rel="noopener" onclick="trackBookDownload('${b.id}')" style="display:inline-flex;align-items:center;gap:8px;margin-top:4px;">
      <span class="amz-pill">a</span>${Lang.t('buyNow')}${b.price ? ' — ' + b.price : ''}
    </a>`;
  } else if (b.external_url && b.available) {
    cta = `<a class="book-buy" href="${b.external_url}" target="_blank" rel="noopener" download onclick="trackBookDownload('${b.id}')" style="display:inline-flex;align-items:center;gap:8px;background:var(--gold);color:var(--ink);margin-top:4px;">
      ↓ ${Lang.t('downloadFree')}
    </a>`;
  } else {
    cta = `<span style="color:var(--warm-dark);font-family:var(--ff-mono);font-size:.84rem;">${Lang.t('comingSoon')}</span>`;
  }
  document.getElementById('app').innerHTML = `
    <div style="max-width:900px;margin:0 auto;padding:130px 40px 100px;">
      <div class="art-back" onclick="Router.go('/books')" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-family:var(--ff-mono);font-size:.72rem;letter-spacing:.12em;color:var(--warm-mid);margin-bottom:36px;transition:color .3s;" onmouseover="this.style.color='var(--paper)'" onmouseout="this.style.color='var(--warm-mid)'">${Lang.t('backBooks')}</div>
      <div style="display:grid;grid-template-columns:280px 1fr;gap:56px;align-items:start;">
        <div style="position:sticky;top:100px;">
          ${b.cover
            ? `<img src="${b.cover}" alt="${t}" style="width:100%;display:block;filter:grayscale(.3);border:1px solid var(--line);">`
            : `<div style="width:100%;aspect-ratio:2/3;background:linear-gradient(160deg,var(--gold-dim),rgba(255,255,255,.02));display:flex;align-items:center;justify-content:center;font-size:4rem;opacity:.3;border:1px solid var(--line);">📚</div>`}
        </div>
        <div>
          <div class="art-eyebrow">${Lang.t('books')}</div>
          <h1 style="font-family:var(--ff-display);font-size:clamp(1.8rem,4vw,3rem);font-weight:900;color:var(--paper);line-height:1.1;margin-bottom:10px;">${t}</h1>
          <p style="font-size:1rem;color:var(--warm-mid);margin-bottom:28px;line-height:1.6;">${s}</p>
          <div style="border-top:1px solid var(--line);padding-top:28px;margin-bottom:28px;">
            <div style="color:var(--off-white);font-size:1.03rem;line-height:1.95;">${d}</div>
          </div>
          ${b.price ? `<div style="font-family:var(--ff-mono);font-size:1.4rem;color:var(--gold);margin-bottom:20px;">${b.price}</div>` : ''}
          ${cta}
        </div>
      </div>
    </div>`;
}

/* ── Article card ────────────────────────────── */
function artCard(a) {
  const t  = Lang.str({ ar: a.title_ar, en: a.title_en });
  const ex = Lang.str({ ar: a.excerpt_ar, en: a.excerpt_en });
  return `
    <article class="card reveal" onclick="Router.go('/article/${a.id}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter')Router.go('/article/${a.id}')">
      ${a.image
        ? `<img class="card-thumb" src="${a.image}" alt="${t}" loading="lazy" onerror="this.style.display='none'">`
        : `<div class="card-thumb-ph">✍</div>`}
      <div class="card-body">
        <div class="card-cats">${categoryChips(a, 2)}</div>
        <h3 class="card-title">${t}</h3>
        <div class="card-meta-line">
          <span>${readingLabel(a)}</span>
          <span>${levelLabel(a)}</span>
        </div>
        <p class="card-excerpt">${ex}</p>
        <div class="card-foot">
          <span class="card-date">${fmtDate(a.date)}</span>
          <div class="card-arrow">→</div>
        </div>
      </div>
    </article>`;
}

/* ── HERO CINEMA V3 ─────────────────────────────── */
function initHeroCinema() {
  const wrapper = document.getElementById('hc-wrapper');
  if (!wrapper) return;
  const hero = document.getElementById('hero-cinema');
  const videos = [...wrapper.querySelectorAll('[data-hc-video]')];
  const copies = [...wrapper.querySelectorAll('[data-hc-copy]')];
  const progressFill = document.getElementById('hc-progress-fill');
  const progressText = document.getElementById('hc-progress-text');
  const sceneLabel = document.getElementById('hc-scene-label');
  const hint = document.getElementById('hc-scroll-hint');
  const zoneCount = videos.length;
  let activeVideoIndex = 0;
  let sceneProgress = 0;
  let targetProgress = 0;
  let lastScrollProgress = 0;
  let scrollOverrideUntil = 0;

  videos.forEach(video => {
    video.muted = true;
    video.playsInline = true;
    video.loop = false;
    video.setAttribute('preload', 'auto');
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.load();
    video.addEventListener('loadedmetadata', () => {
      const target = Number(video.dataset.targetTime || 0);
      if (Number.isFinite(target)) video.currentTime = target;
    }, { once: true });
    video.addEventListener('loadeddata', () => {
      if (!video.dataset.targetTime) video.currentTime = 0.001;
    }, { once: true });
    video.addEventListener('ended', () => {
      const index = videos.indexOf(video);
      if (index !== activeVideoIndex) return;
      const nextIndex = (index + 1) % zoneCount;
      targetProgress = nextIndex / zoneCount;
      sceneProgress = targetProgress;
      updateScene(sceneProgress);
      setActiveVideo(nextIndex);
    });
  });

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const smoothstep = value => value * value * (3 - 2 * value);
  const fadeWidth = 0.085;

  const setVideoTarget = (video, localProgress) => {
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const safeTime = duration > 0 ? clamp(localProgress, 0, 1) * Math.max(duration - 0.04, 0) : 0;
    video.dataset.targetTime = String(safeTime);
  };

  const setActiveVideo = index => {
    activeVideoIndex = index;
    videos.forEach((video, i) => {
      if (i === index) {
        if (video.ended || video.currentTime >= Math.max((video.duration || 0) - 0.05, 0)) video.currentTime = 0.001;
        const attempt = video.play();
        if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
      } else {
        video.pause();
      }
    });
  };

  let scrubRaf = 0;
  const smoothVideoTick = () => {
    videos.forEach((video, index) => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      if (!duration) return;
      const target = Number(video.dataset.targetTime || 0);
      if (!Number.isFinite(target)) return;
      const diff = target - video.currentTime;
      const isActive = index === activeVideoIndex;
      const shouldScrub = isActive && performance.now() < scrollOverrideUntil;

      if (shouldScrub && Math.abs(diff) > 1.15) {
        video.currentTime = target;
      } else if (shouldScrub && Math.abs(diff) > 0.006) {
        const viscosity = 0.18;
        video.currentTime += diff * viscosity;
      }

      if (isActive && video.paused) {
        const attempt = video.play();
        if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
      }
    });
    scrubRaf = requestAnimationFrame(smoothVideoTick);
  };
  scrubRaf = requestAnimationFrame(smoothVideoTick);

  const updateScene = progress => {
    progress = clamp(progress, 0, 1);
    const percent = Math.round(progress * 100);
    const activeIndex = clamp(Math.floor(progress * zoneCount), 0, zoneCount - 1);

    if (activeIndex !== activeVideoIndex) {
      setActiveVideo(activeIndex);
    }

    if (progressFill) progressFill.style.transform = `scaleX(${progress})`;
    if (progressText) progressText.textContent = `${String(percent).padStart(2, '0')}%`;
    if (sceneLabel) sceneLabel.textContent = `0${activeIndex + 1} / 04`;
    if (hint) hint.style.opacity = progress > 0.025 ? '0' : '1';

    videos.forEach((video, index) => {
      const start = index / zoneCount;
      const end = (index + 1) / zoneCount;
      const local = clamp((progress - start) / (end - start), 0, 1);
      const fadeIn = smoothstep(clamp((progress - (start - fadeWidth)) / fadeWidth, 0, 1));
      const fadeOut = smoothstep(clamp(((end + fadeWidth) - progress) / fadeWidth, 0, 1));
      const opacity = index === 0 && progress <= fadeWidth ? 1 : Math.min(fadeIn, fadeOut);

      video.style.opacity = opacity.toFixed(4);
      video.style.zIndex = String(index === activeIndex ? 3 : 2);
      if (opacity > 0.01) {
        setVideoTarget(video, local);
      }
    });

    copies.forEach((copy, index) => {
      copy.classList.toggle('is-active', index === activeIndex);
    });
  };

  const autoplayTick = () => {
    const now = performance.now();
    const isScrollDriving = now < scrollOverrideUntil;
    if (!isScrollDriving) {
      const activeVideo = videos[activeVideoIndex];
      const duration = Number.isFinite(activeVideo?.duration) ? activeVideo.duration : 0;
      if (duration > 0) {
        const localProgress = clamp(activeVideo.currentTime / duration, 0, 1);
        targetProgress = clamp((activeVideoIndex + localProgress) / zoneCount, 0, 0.9999);
      } else {
        targetProgress += 0.00034;
        if (targetProgress > 1) targetProgress = 0;
      }
    }
    sceneProgress += (targetProgress - sceneProgress) * (isScrollDriving ? 0.16 : 0.28);
    if (Math.abs(targetProgress - sceneProgress) < 0.0003) sceneProgress = targetProgress;
    updateScene(sceneProgress);
    requestAnimationFrame(autoplayTick);
  };

  const updateMouse = e => {
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    const px = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const py = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    const mx = px - 0.5;
    const my = py - 0.5;
    hero.style.setProperty('--hc-mx', mx.toFixed(4));
    hero.style.setProperty('--hc-my', my.toFixed(4));
    hero.style.setProperty('--hc-pointer-x', `${px * 100}%`);
    hero.style.setProperty('--hc-pointer-y', `${py * 100}%`);
  };
  hero?.addEventListener('pointermove', updateMouse);
  hero?.addEventListener('pointerleave', () => {
    hero.style.setProperty('--hc-mx', '0');
    hero.style.setProperty('--hc-my', '0');
    hero.style.setProperty('--hc-pointer-x', '50%');
    hero.style.setProperty('--hc-pointer-y', '50%');
  });

  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.getAll().forEach(t => {
      if (t.vars && t.vars.id === 'hero-cinema-scroll') t.kill();
    });

    const state = { progress: 0 };
    gsap.to(state, {
      progress: 1,
      ease: 'none',
      scrollTrigger: {
      id: 'hero-cinema-scroll',
      trigger: '#hc-wrapper',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.2,
      invalidateOnRefresh: true
    },
    onUpdate() {
      if (Math.abs(state.progress - lastScrollProgress) > 0.0002) {
        targetProgress = state.progress;
        scrollOverrideUntil = performance.now() + 90;
        lastScrollProgress = state.progress;
      }
    }
  });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  } else {
    console.warn('GSAP/ScrollTrigger not loaded; using vanilla hero scrub fallback.');
    let raf = 0;
    const updateFromScroll = () => {
      raf = 0;
      const rect = wrapper.getBoundingClientRect();
      const max = Math.max(1, rect.height - window.innerHeight);
      const progress = clamp(-rect.top / max, 0, 1);
      if (Math.abs(progress - lastScrollProgress) > 0.0002) {
        targetProgress = progress;
        scrollOverrideUntil = performance.now() + 90;
        lastScrollProgress = progress;
      }
    };
    const requestUpdate = () => {
      if (!raf) raf = requestAnimationFrame(updateFromScroll);
    };
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    requestUpdate();
  }

  updateScene(0);
  setActiveVideo(0);
  autoplayTick();
}

function initVideoDividers() {
  const dividers = [...document.querySelectorAll('[data-video-divider]')];
  if (!dividers.length) return;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  dividers.forEach((divider, index) => {
    const video = divider.querySelector('[data-divider-video]');
    const sticky = divider.querySelector('.vd-sticky');
    const copy = divider.querySelector('.vd-copy');
    if (!video || !sticky) return;

    video.muted = true;
    video.playsInline = true;
    video.autoplay = false;
    video.loop = false;
    video.disablePictureInPicture = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('preload', 'auto');
    video.load();
    let visibleEnough = false;

    const playDivider = () => {
      if (!visibleEnough || divider.classList.contains('missing-video')) return;
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      if (duration && video.currentTime >= duration - 0.08) {
        try { video.currentTime = 0.02; } catch (_) {}
      }
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
    };

    const pauseDivider = () => {
      if (!video.paused) video.pause();
    };

    const render = progress => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      if (!duration) {
        video.dataset.pendingProgress = String(progress);
        sticky.style.setProperty('--vd-progress', progress.toFixed(4));
        sticky.style.setProperty('--vd-opacity', '0');
        return;
      }
      const opacity = Math.min(1, Math.max(0, Math.sin(progress * Math.PI) * 1.35));
      visibleEnough = opacity > 0.22;
      sticky.style.setProperty('--vd-progress', progress.toFixed(4));
      sticky.style.setProperty('--vd-opacity', opacity.toFixed(4));
      if (copy) copy.style.opacity = String(Math.min(1, Math.max(0, Math.sin(progress * Math.PI))));
      if (copy) copy.style.transform = `translate3d(0, ${Math.cos(progress * Math.PI) * 18}px, 0)`;
      if (visibleEnough) playDivider();
      else pauseDivider();
    };

    video.addEventListener('loadedmetadata', () => {
      divider.classList.add('has-video');
      try { video.currentTime = 0.02; } catch (_) {}
      render(Number(video.dataset.pendingProgress || 0));
    }, { once: true });
    video.addEventListener('canplay', () => {
      render(Number(video.dataset.pendingProgress || 0));
    }, { once: true });
    video.addEventListener('error', () => {
      divider.classList.add('missing-video');
      sticky.style.setProperty('--vd-opacity', '0');
    }, { once: true });
    video.addEventListener('ended', () => {
      if (visibleEnough) {
        try { video.currentTime = Math.max(0, video.duration - 0.05); } catch (_) {}
      }
    });

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        visibleEnough = entry.isIntersecting && entry.intersectionRatio > 0.28;
        if (visibleEnough) playDivider();
        else pauseDivider();
      });
    }, { threshold: [0, .15, .28, .45, .7] });
    observer.observe(divider);

    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.getAll().forEach(trigger => {
        if (trigger.vars && trigger.vars.id === `video-divider-${index}`) trigger.kill();
      });

      const state = { progress: 0 };
      gsap.to(state, {
        progress: 1,
        ease: 'none',
        scrollTrigger: {
          id: `video-divider-${index}`,
          trigger: divider,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1,
          invalidateOnRefresh: true
        },
        onUpdate() { render(state.progress); }
      });
    } else {
      let raf = 0;
      const update = () => {
        raf = 0;
        const rect = divider.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        render(clamp((vh - rect.top) / (vh + rect.height), 0, 1));
      };
      const request = () => {
        if (!raf) raf = requestAnimationFrame(update);
      };
      window.addEventListener('scroll', request, { passive: true });
      window.addEventListener('resize', request, { passive: true });
      request();
    }
  });

  if (typeof ScrollTrigger !== 'undefined') requestAnimationFrame(() => ScrollTrigger.refresh());
}

function videoDivider({ file, label, text }) {
  return `
    <section class="video-divider" data-video-divider>
      <div class="vd-sticky">
        <video class="vd-video" data-divider-video src="assets/videos/${file}" muted playsinline preload="auto"></video>
        <div class="vd-vignette" aria-hidden="true"></div>
        <div class="vd-copy" dir="rtl" aria-hidden="true">
          <span>${label}</span>
          <strong>${text}</strong>
        </div>
      </div>
    </section>`;
}

function renderHomeStory() {
  const isAr    = Lang.cur === 'ar';
  const articles = CMS.list('articles');
  const featured = articles.filter(a => a.featured).slice(0, 3);
  const latest   = articles.slice(0, 6);
  const books    = CMS.list('books').slice(0, 3);
  const heroSlides = isAr ? [
    ['BAJOZONE / 01', 'منصة علم المواهب الكروية', 'قراءة عربية عميقة لاكتشاف وتطوير لاعبي كرة القدم.'],
    ['ANALYTICS / 02', 'نحلل الموهبة بلغة الأرقام', 'حيث يلتقي الشغف بالذكاء الاصطناعي وفهم الأداء.'],
    ['SCOUTING / 03', 'عين خبيرة ومراقبة دقيقة', 'لا نترك اكتشاف الموهبة للصدفة أو الانطباع السريع.'],
    ['RESEARCH / 04', 'مرجعيتنا العلم', 'أحدث الدراسات العالمية لدعم رحلة اللاعب الموهوب.']
  ] : [
    ['BAJOZONE / 01', 'The Science of Football Talent', 'An editorial platform for identifying and developing football players with depth.'],
    ['ANALYTICS / 02', 'Reading Talent Through Data', 'Where football passion meets artificial intelligence and performance insight.'],
    ['SCOUTING / 03', 'Expert Eyes. Precise Observation.', 'Talent discovery should not be left to chance or first impressions.'],
    ['RESEARCH / 04', 'Science Is Our Reference', 'Global research and evidence to support the journey of talented players.']
  ];
  const dividerLabels = isAr
    ? ['عدسة الموهبة', 'ملاحظات الميدان', 'رف البحث']
    : ['Talent Lens', 'Field Notes', 'Research Shelf'];

  document.getElementById('app').innerHTML = `
    <div id="hc-wrapper">
      <div id="hero-cinema" style="--hc-mx:0;--hc-my:0;--hc-pointer-x:50%;--hc-pointer-y:50%;">
        <div class="hc-video-stack" aria-hidden="true">
          <video class="hc-video" data-hc-video src="assets/videos/scene1.mp4" muted playsinline autoplay preload="auto"></video>
          <video class="hc-video" data-hc-video src="assets/videos/scene2.mp4" muted playsinline preload="auto"></video>
          <video class="hc-video" data-hc-video src="assets/videos/scene3.mp4" muted playsinline preload="auto"></video>
          <video class="hc-video" data-hc-video src="assets/videos/scene4.mp4" muted playsinline preload="auto"></video>
        </div>
        <div class="hc-vignette" aria-hidden="true"></div>
        <div class="hc-grain" aria-hidden="true"></div>
        <div class="hc-brand-mark">BAJOZONE</div>
        <div class="hc-copy-wrap" dir="${isAr ? 'rtl' : 'ltr'}">
          ${heroSlides.map(([label, title, sub], i) => `
            <article class="hc-copy ${i === 0 ? 'is-active' : ''}" data-hc-copy>
              <span class="hc-label">${label}</span>
              <h1 class="hc-h1">${title}</h1>
              <p class="hc-sub">${sub}</p>
            </article>`).join('')}
        </div>
        <div class="hc-hud" aria-hidden="true">
          <span id="hc-scene-label">01 / 04</span>
          <span id="hc-progress-text">00%</span>
        </div>
        <div class="hc-progress-bar"><div id="hc-progress-fill"></div></div>
        <div class="hc-scroll-hint" id="hc-scroll-hint">
          <span>SCROLL</span>
          <div class="hc-scroll-line"></div>
        </div>
      </div>
    </div>
    ${videoDivider({
      file: 'divider_hero_to_select.mp4',
      label: dividerLabels[0],
      text: ''
    })}
    <section class="home-editorial-after" id="home-selections">
      <div class="container">
        <div class="section-header"><div><div class="section-label">${isAr ? 'مختارات للقراءة' : 'Selected Reading'}</div><h2 class="section-title">${isAr ? 'ابدأ من هنا' : 'Start Here'}</h2></div><a class="btn btn-ghost" href="#/articles" onclick="Router.go('/articles')">${Lang.t('viewAll')}</a></div>
        <div class="story-feature-grid">${featured.length ? featured.map(a => `<div class="story-feature">${artCard(a)}</div>`).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}</div>
      </div>
    </section>
    ${videoDivider({
      file: 'divider_select_to_articles.mp4',
      label: dividerLabels[1],
      text: ''
    })}
    <section class="home-editorial-after compact" id="home-articles">
      <div class="container">
        <div class="section-header"><div><div class="section-label">${Lang.t('articles')}</div><h2 class="section-title">${Lang.t('latestArticles')}</h2></div><a class="btn btn-ghost" href="#/articles" onclick="Router.go('/articles')">${Lang.t('viewAll')}</a></div>
        <div class="cards-grid">${latest.length ? latest.map(a => artCard(a)).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}</div>
      </div>
    </section>
    ${videoDivider({
      file: 'divider_articles_to_books.mp4',
      label: dividerLabels[2],
      text: ''
    })}
    <section class="home-editorial-after compact" id="home-library">
      <div class="container">
        <div class="section-header"><div><div class="section-label">${Lang.t('books')}</div><h2 class="section-title">${isAr ? 'كتب ومراجع قابلة للتحميل' : 'Books and Downloadable References'}</h2></div><a class="btn btn-ghost" href="#/books" onclick="Router.go('/books')">${Lang.t('viewAll')}</a></div>
        <div class="books-grid">${books.length ? books.map(b => bkCard(b)).join('') : `<div class="empty-state" style="grid-column:1/-1;">${Lang.t('noBooks')}</div>`}</div>
      </div>
    </section>`;

  initHeroCinema();
  initVideoDividers();
  initReveal();
  maybeShowPopup();
  updatePageMeta(
    `${Lang.t('home')} — ${CMS.s('site_name_en', 'BajoZone')}`,
    isAr ? CMS.s('tagline_ar', 'منصة عربية لاكتشاف وتطوير المواهب الكروية.') : CMS.s('tagline_en', 'A football talent identification and development platform.'),
    CMS.s('logo', 'assets/images/logo-bajo.png'),
    location.origin + location.pathname + '#/'
  );
}

function renderArticles() {
  const arts = CMS.list('articles');
  const cats = CMS.list('categories');
  document.getElementById('app').innerHTML = `
    <div class="page-header"><div class="container">
      <div class="section-label">${Lang.t('articles')}</div>
      <h1 class="section-title">${Lang.t('latestArticles')}</h1>
    </div></div>
    <section><div class="container">
      <div class="article-search-wrap">
        <input id="article-search" class="article-search" type="search" autocomplete="off"
          placeholder="${Lang.cur === 'ar' ? 'ابحث في المقالات بالعنوان أو الموضوع أو الكلمة المفتاحية...' : 'Search articles by title, topic, or keyword...'}"
          oninput="applyArticleFilters()">
      </div>
      <div class="filter-bar" id="filter-bar">
        <button class="filter-btn on" data-cat="all" onclick="filterArts('all',this)">${Lang.t('all')}</button>
        ${cats.map(c => `<button class="filter-btn" data-cat="${c.id}" onclick="filterArts('${c.id}',this)">${Lang.str({ar:c.name_ar,en:c.name_en})}</button>`).join('')}
      </div>
      <div class="cards-grid" id="art-grid">
        ${arts.length ? arts.map(a => artCard(a)).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}
      </div>
    </div></section>`;
  window._artCache = arts;
  window._artCat = 'all';
  initReveal();
  updatePageMeta(
    `${Lang.t('articles')} — ${CMS.s('site_name_en', 'BajoZone')}`,
    Lang.cur === 'ar'
      ? `اكتشف أحدث المقالات عن اكتشاف وتطوير المواهب في كرة القدم.`
      : `Explore the latest articles on football talent identification and development.`,
    CMS.s('logo', 'assets/images/logo-bajo.png'),
    location.origin + location.pathname + '#/articles'
  );
}

window.filterArts = function(catId, btn) {
  window._artCat = catId;
  document.querySelectorAll('#filter-bar .filter-btn').forEach(b => b.classList.toggle('on', b === btn));
  applyArticleFilters();
};

function articleSearchText(a) {
  return [
    a.title_ar, a.title_en, a.excerpt_ar, a.excerpt_en, a.content_ar, a.content_en,
    a.category_ar, a.category_en, a.keywords_ar, a.keywords_en,
    Array.isArray(a.keywords) ? a.keywords.join(' ') : ''
  ].filter(Boolean).join(' ').replace(/<[^>]+>/g, ' ').toLowerCase();
}

function applyArticleFilters() {
  const arts = window._artCache || CMS.list('articles');
  const catId = window._artCat || 'all';
  const q = (document.getElementById('article-search')?.value || '').trim().toLowerCase();
  const fil = arts.filter(a => {
    const catOk = catId === 'all' || a.category_id === catId;
    const qOk = !q || articleSearchText(a).includes(q);
    return catOk && qOk;
  });
  const g = document.getElementById('art-grid');
  if (g) { g.innerHTML = fil.length ? fil.map(a => artCard(a)).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`; initReveal(); }
}

/* ── ARTICLE SINGLE ──────────────────────────── */
function renderArticleSingle(id) {
  const a = CMS.list('articles').find(x => x.id === id || x.slug === id);
  if (!a) { Router.go('/articles'); return; }
  const t   = Lang.str({ ar: a.title_ar, en: a.title_en });
  const c   = Lang.str({ ar: a.category_ar, en: a.category_en });
  const con = parseCallouts(Lang.str({ ar: a.content_ar, en: a.content_en }));
  const titleArg = jsArg(t);
  let related = CMS.list('articles')
    .filter(x => x.id !== a.id)
    .filter(x => {
      const aCats = new Set(Array.isArray(a.category_ids) ? a.category_ids : [a.category_id].filter(Boolean));
      const xCats = Array.isArray(x.category_ids) ? x.category_ids : [x.category_id].filter(Boolean);
      return xCats.some(id => aCats.has(id)) || x.category_id === a.category_id;
    })
    .slice(0, 3);
  if (!related.length) related = CMS.list('articles').filter(x => x.id !== a.id).slice(0, 3);
  Stats.recordArticleView(a.id);
  const views = Stats.data.articleViews[a.id] || 1;
  document.getElementById('app').innerHTML = `
    <div class="article-page">
      <div class="art-back" onclick="Router.go('/articles')">${Lang.t('back')}</div>
      <div class="art-eyebrow">${c}</div>
      <h1 class="art-h1">${t}</h1>
      <div class="article-detail-panel">
        <div class="article-detail-cats">${categoryChips(a, 4)}</div>
        <div class="article-detail-grid">
          <span>${fmtDate(a.date)}</span>
          <span>${readingLabel(a)}</span>
          <span>${Lang.cur === 'ar' ? 'المستوى' : 'Level'}: ${levelLabel(a)}</span>
          <span>${Lang.cur === 'ar' ? 'مشاهدات' : 'Views'} ${views}</span>
        </div>
        <button type="button" class="focus-toggle" onclick="toggleFocusReading()">${Lang.cur === 'ar' ? 'وضع القراءة المركزة' : 'Focus reading'}</button>
      </div>
      <div class="art-meta">
        <div class="art-meta-info"><span>${readingLabel(a)}</span><span>${levelLabel(a)}</span></div>
        <div class="meta-share" aria-label="${Lang.cur === 'ar' ? 'مشاركة المقال' : 'Share article'}">
          <span class="meta-share-label">${Lang.cur === 'ar' ? 'مشاركة' : 'Share'}</span>
          <button type="button" class="share-btn instagram" title="Instagram" aria-label="Instagram" onclick="shareArticle('instagram','${a.id}','${titleArg}')">${SI.instagram}</button>
          <button type="button" class="share-btn x" title="X" aria-label="X" onclick="shareArticle('x','${a.id}','${titleArg}')">${SI.twitter}</button>
          <button type="button" class="share-btn whatsapp" title="WhatsApp" aria-label="WhatsApp" onclick="shareArticle('whatsapp','${a.id}','${titleArg}')">${SI.whatsapp}</button>
          <button type="button" class="share-btn facebook" title="Facebook" aria-label="Facebook" onclick="shareArticle('facebook','${a.id}','${titleArg}')">${SI.facebook}</button>
          <button type="button" class="share-btn linkedin" title="LinkedIn" aria-label="LinkedIn" onclick="shareArticle('linkedin','${a.id}','${titleArg}')">in</button>
          <button type="button" class="share-btn copy" title="${Lang.cur === 'ar' ? 'نسخ الرابط' : 'Copy link'}" aria-label="${Lang.cur === 'ar' ? 'نسخ الرابط' : 'Copy link'}" onclick="shareArticle('copy','${a.id}','${titleArg}')">⧉</button>
          <button type="button" class="share-btn pdf" title="PDF" aria-label="PDF" onclick="downloadArticlePDF('${a.id}')">PDF</button>
        </div>
      </div>
      ${a.image ? `<img class="art-hero" src="${a.image}" alt="${t}">` : ''}
      <div class="art-body">${con}</div>
      ${related.length ? `
        <section class="related-articles">
          <div class="related-title">${Lang.cur === 'ar' ? 'مقالات ذات صلة' : 'Related Articles'}</div>
          <div class="related-grid">
            ${related.map(r => artCard(r)).join('')}
          </div>
        </section>` : ''}
      <button type="button" class="focus-exit" onclick="toggleFocusReading()">${Lang.cur === 'ar' ? 'الخروج من وضع القراءة' : 'Exit focus mode'}</button>
    </div>`;
  initReveal();
  updatePageMeta(
    `${t} — ${CMS.s('site_name_en', 'BajoZone')}`,
    con.replace(/<[^>]+>/g, '').slice(0, 140),
    a.image || CMS.s('logo', 'assets/images/logo-bajo.png'),
    getShareUrl(a.id)
  );
}

/* ── BOOKS LIST ──────────────────────────────── */
function renderBooks() {
  const bks = CMS.list('books');
  document.getElementById('app').innerHTML = `
    <div class="page-header"><div class="container">
      <div class="section-label">${Lang.t('books')}</div>
      <h1 class="section-title">${Lang.t('ourBooks')}</h1>
    </div></div>
    <section><div class="container">
      <div class="books-grid">
        ${bks.length ? bks.map(b => bkCard(b)).join('') : `<div class="empty-state" style="grid-column:1/-1;">${Lang.t('noBooks')}</div>`}
      </div>
    </div></section>`;
  initReveal();
  updatePageMeta(
    `${Lang.t('books')} — ${CMS.s('site_name_en', 'BajoZone')}`,
    Lang.cur === 'ar'
      ? `تعرّف على كتبنا المتخصصة في علم اكتشاف وتطوير المواهب الكروية.`
      : `Discover our books on football talent identification and development.`,
    CMS.s('logo', 'assets/images/logo-bajo.png'),
    location.origin + location.pathname + '#/books'
  );
}

/* ── ABOUT BAJO ─────────────────────────────── */
function renderAbout() {
  const isAr = Lang.cur === 'ar';
  const abtImg = CMS.s('about_image', '');
  const gallery = CMS.s('about_gallery', []);
  const articlesCount = CMS.list('articles').length;
  const booksCount = CMS.list('books').length;
  const profile = isAr ? {
    eyebrow: 'إعرف عني',
    name: 'عبدالعزيز باجخيف',
    title: 'أقرأ كرة القدم بعين العلم والميدان',
    lead: 'باحث وممارس في علوم الرياضة وكرة القدم، مهتم باكتشاف المواهب وتطوير اللاعبين في الفئات السنية. BajoZone ليست صفحة تعريف تقليدية، بل دفتر ميدان أترجم فيه الزيارات والمعايشات والدورات والمحاضرات وتجارب التأليف والعمل الرياضي إلى معرفة قابلة للتطبيق.',
    quote: 'الموهبة لا تكفي أن تُرى. يجب أن تُفهم، تُقاس، تُرعى، ثم تُمنح البيئة التي تجعلها تكبر.',
    emailLabel: 'تواصل معي',
    email: 'Abdulaziz.bajkhaif@hotmail.com',
    stats: [
      ['علوم الرياضة', 'خلفية أكاديمية في الحركة والأداء وفهم اللاعب'],
      ['الفئات السنية', 'تركيز على القرارات التي تصنع مسار اللاعب مبكراً'],
      ['كتاب مؤلف', 'تحويل التجربة والمعرفة إلى مرجع يمكن العودة له'],
      ['محاضرات وفعاليات', 'مشاركة وتنظيم ومساهمة داخل بيئات رياضية متنوعة']
    ],
    lensesTitle: 'العدسات التي أكتب من خلالها',
    lenses: [
      ['Talent ID', 'كيف نميز الموهبة بعيداً عن الانطباع السريع؟'],
      ['Player Development', 'كيف يتحول اللاعب الواعد إلى مشروع قابل للنمو؟'],
      ['Recruitment Analysis', 'كيف تُقرأ البيانات والسلوك قبل قرار الاختيار؟'],
      ['Player Care', 'كيف نحمي اللاعب نفسياً وتعليمياً وبيئياً؟']
    ],
    journeyTitle: 'محطات صنعت النظرة',
    journeySub: 'ليست سيرة ذاتية مرتبة على الورق. هذه محطات تراكمت حتى صنعت طريقة تفكير مختلفة في اللاعب والموهبة.',
    journey: [
      ['البداية من الشغف', 'كرة القدم كانت المدخل الأول لفهم الإنسان داخل الملعب: قراره، خوفه، جرأته، ونموه.'],
      ['علوم الحركة والرياضة', 'دراسة أكاديمية في Movement and Sports Sciences منحتني لغة أدق لقراءة الأداء والتطور.'],
      ['زيارات ومعايشات ميدانية', 'الاحتكاك بالبيئات الرياضية يعلّم ما لا تقوله الشرائح: كيف تُدار الحصة، كيف يُلاحظ اللاعب، وكيف تُبنى الثقافة.'],
      ['دورات ودبلومات ومحاضرات', 'كل دورة أو محاضرة كانت إضافة عملية: فكرة، أداة تقييم، أو زاوية جديدة في التعامل مع الفئات السنية.'],
      ['تأليف ومشاركة', 'الكتاب والفعاليات والمحاضرات ليست نهاية الرحلة، بل طريقة لتنظيم المعرفة ومشاركتها مع مجتمع كرة القدم.']
    ],
    albumTitle: 'ألبوم التجارب',
    albumSub: 'هنا مساحة الصور والقصص: زيارة، معايشة، دورة، محاضرة، فعالية، أو لحظة ميدانية تستحق أن تُروى.',
    emptyAlbum: [
      ['صورة زيارة أو معايشة', 'أضف من لوحة التحكم صورة من تجربة ميدانية، ثم اكتب القصة: ماذا رأيت؟ ما المشكلة التي لاحظتها؟ وماذا تعلمت؟'],
      ['صورة محاضرة أو فعالية', 'وثّق لحظة مشاركة أو تنظيم أو إلقاء، واجعل التعليق يشرح القيمة وليس فقط المكان.'],
      ['صورة من كتاب أو مشروع', 'اعرض مشروعك أو كتابك مع نبذة قصيرة تجعل الزائر يفهم لماذا يستحق القراءة.']
    ],
    whyTitle: 'لماذا تستحق BajoZone أن تُقرأ؟',
    whyText: 'لأنها لا تكتفي بالكلام العام عن كرة القدم. هنا أحاول أن أجمع بين العلم، الملاحظة، والتجربة الشخصية لأكتب محتوى يخدم المدرب والكشاف وولي الأمر وصاحب الأكاديمية وكل من يريد أن يفهم اللاعب الناشئ بعمق.',
    ctaTitle: 'هل لديك تجربة، أكاديمية، أو فكرة تستحق النقاش؟',
    ctaText: 'يسعدني التواصل حول المواهب، الفئات السنية، تطوير اللاعبين، المحاضرات، أو التعاون في محتوى يخدم كرة القدم العربية.'
  } : {
    eyebrow: 'About Bajo',
    name: 'Abdulaziz Bajkhaif',
    title: 'Reading football through science and the field',
    lead: 'A sports science and football practitioner focused on talent identification, youth player development, recruitment analysis, academy environments, and player care. BajoZone is not a formal CV page. It is a field journal that turns visits, shadowing experiences, courses, lectures, authoring, and sport projects into practical knowledge.',
    quote: 'Talent should not only be seen. It should be understood, measured, supported, and placed in an environment where it can grow.',
    emailLabel: 'Contact me',
    email: 'Abdulaziz.bajkhaif@hotmail.com',
    stats: [
      ['Sports Science', 'An academic lens for movement, performance, and player growth'],
      ['Youth Football', 'A focus on early decisions that shape long-term pathways'],
      ['Author', 'Turning experience and research into references people can use'],
      ['Events & Lectures', 'Speaking, organizing, and contributing across sport settings']
    ],
    lensesTitle: 'The Lenses Behind My Writing',
    lenses: [
      ['Talent ID', 'How do we identify potential beyond first impressions?'],
      ['Player Development', 'How does a promising player become a growth project?'],
      ['Recruitment Analysis', 'How do data, behavior, and context inform decisions?'],
      ['Player Care', 'How do we protect the player psychologically, educationally, and socially?']
    ],
    journeyTitle: 'Milestones That Shaped The View',
    journeySub: 'This is not a conventional resume. These are the moments that shaped how I read players, environments, and potential.',
    journey: [
      ['The first spark', 'Football became the entry point to understanding the human inside the game: decisions, fear, courage, and growth.'],
      ['Movement and Sports Sciences', 'Academic study gave me a more precise language for performance, development, and observation.'],
      ['Visits and field shadowing', 'Sport environments teach what slides cannot: how sessions are run, how players are noticed, and how culture is built.'],
      ['Courses, diplomas, and lectures', 'Every learning stop added a tool, a question, or a better way to work with youth players.'],
      ['Writing and contribution', 'Books, lectures, and events are not the end of the journey. They are a way to organize knowledge and share it.']
    ],
    albumTitle: 'Experience Album',
    albumSub: 'A space for photos and stories: visits, shadowing, courses, lectures, events, and field moments worth documenting.',
    emptyAlbum: [
      ['Visit or shadowing photo', 'Add a field photo from the admin panel, then write the story: what did you see, what problem did it reveal, and what did it teach you?'],
      ['Lecture or event photo', 'Document a speaking, organizing, or contribution moment, and let the caption explain the value behind it.'],
      ['Book or project photo', 'Show your book or project with a short note that makes visitors understand why it matters.']
    ],
    whyTitle: 'Why BajoZone Is Worth Reading',
    whyText: 'Because it goes beyond generic football talk. Here I connect science, field observation, and lived experience to create useful content for coaches, scouts, parents, academy people, and anyone who wants to understand youth players deeply.',
    ctaTitle: 'Have an academy, idea, or experience worth discussing?',
    ctaText: 'I am open to conversations around talent, youth football, player development, lectures, and Arabic football knowledge.'
  };

  const albumItems = Array.isArray(gallery) && gallery.length ? gallery.map(item => ({
    image: item.image || '',
    title: Lang.str({ ar: item.title_ar, en: item.title_en }, profile.albumTitle),
    story: Lang.str({ ar: item.story_ar, en: item.story_en }, '')
  })) : profile.emptyAlbum.map(item => ({ image: '', title: item[0], story: item[1] }));

  document.getElementById('app').innerHTML = `
    <section class="bajo-about-hero">
      <div class="about-field-grid"></div>
      <div class="container">
        <div class="bajo-about-hero-grid">
          <div class="bajo-about-copy reveal">
            <div class="section-label">${profile.eyebrow}</div>
            <h1>${profile.name}</h1>
            <p class="about-kicker">${profile.title}</p>
            <p class="about-lead">${profile.lead}</p>
            <blockquote>${profile.quote}</blockquote>
            <div class="about-hero-actions">
              <a class="btn btn-fill" href="mailto:${profile.email}">${profile.emailLabel}</a>
              <a class="btn btn-ghost" href="#about-album">${isAr ? 'شاهد التجارب' : 'View Album'}</a>
            </div>
          </div>
          <div class="bajo-portrait reveal">
            <div class="portrait-card">
              ${abtImg
                ? `<img src="${abtImg}" alt="${profile.name}" loading="eager">`
                : `<div class="portrait-placeholder"><span>BAJO</span><strong>${profile.name}</strong><small>${isAr ? 'أضف صورتك من لوحة التحكم' : 'Add your photo from admin'}</small></div>`}
              <div class="portrait-strip">
                <span>Sports Science</span><span>Talent ID</span><span>Youth Football</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="about-stat-band">
      <div class="container">
        <div class="about-stat-grid">
          ${profile.stats.map(([title, text]) => `<article class="about-stat-card reveal"><strong>${title}</strong><p>${text}</p></article>`).join('')}
          <article class="about-stat-card reveal"><strong>${articlesCount}+</strong><p>${isAr ? 'مقالات منشورة في BajoZone' : 'Published articles on BajoZone'}</p></article>
          <article class="about-stat-card reveal"><strong>${booksCount}</strong><p>${isAr ? 'كتب ومراجع ضمن المكتبة' : 'Books and references in the library'}</p></article>
        </div>
      </div>
    </section>

    <section class="about-lenses-section">
      <div class="container">
        <div class="section-header">
          <div>
            <div class="section-label">${isAr ? 'منهجيتي' : 'Method'}</div>
            <h2 class="section-title" style="margin-bottom:0;">${profile.lensesTitle}</h2>
          </div>
        </div>
        <div class="about-lenses">
          ${profile.lenses.map(([title, text], idx) => `<article class="about-lens reveal"><span>0${idx + 1}</span><h3>${title}</h3><p>${text}</p></article>`).join('')}
        </div>
      </div>
    </section>

    <section class="about-journey-section">
      <div class="container">
        <div class="about-journey-head reveal">
          <div class="section-label">${isAr ? 'محطات' : 'Milestones'}</div>
          <h2 class="section-title">${profile.journeyTitle}</h2>
          <p class="section-sub">${profile.journeySub}</p>
        </div>
        <div class="about-journey">
          ${profile.journey.map(([title, text], idx) => `<article class="journey-node reveal">
            <div class="journey-index">${String(idx + 1).padStart(2, '0')}</div>
            <div><h3>${title}</h3><p>${text}</p></div>
          </article>`).join('')}
        </div>
      </div>
    </section>

    <section class="about-why-section">
      <div class="container">
        <div class="about-why-card reveal">
          <div class="section-label">${isAr ? 'الفكرة' : 'The Idea'}</div>
          <h2>${profile.whyTitle}</h2>
          <p>${profile.whyText}</p>
        </div>
      </div>
    </section>

    <section class="about-gallery-section" id="about-album">
      <div class="container">
        <div class="section-header">
          <div>
            <div class="section-label">${isAr ? 'صور وقصص' : 'Photos & Stories'}</div>
            <h2 class="section-title" style="margin-bottom:0;">${profile.albumTitle}</h2>
            <p class="section-sub" style="margin-top:16px;">${profile.albumSub}</p>
          </div>
        </div>
        <div class="about-gallery-grid">
          ${albumItems.map((item, idx) => `<article class="about-memory reveal">
            ${item.image ? `<img src="${item.image}" alt="${item.title}" loading="lazy">` : `<div class="about-memory-ph"><span>${String(idx + 1).padStart(2, '0')}</span></div>`}
            <div class="about-memory-body">
              <h3>${item.title}</h3>
              <p>${item.story}</p>
            </div>
          </article>`).join('')}
        </div>
      </div>
    </section>

    <section class="about-cta-section">
      <div class="container">
        <div class="about-cta reveal">
          <div>
            <h2>${profile.ctaTitle}</h2>
            <p>${profile.ctaText}</p>
          </div>
          <a class="btn btn-fill" href="mailto:${profile.email}">${profile.email}</a>
        </div>
      </div>
    </section>`;
  initReveal();
  updatePageMeta(
    `${profile.name} — ${CMS.s('site_name_en', 'BajoZone')}`,
    profile.lead,
    CMS.s('about_image', CMS.s('logo', 'assets/images/logo-bajo.png')),
    location.origin + location.pathname + '#/about'
  );
}

/* ── Boot ────────────────────────────────────── */
(async function boot() {
  const ok = await CMS.init();
  if (!ok) {
    document.getElementById('app').innerHTML = `<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;color:var(--warm-dark);font-family:var(--ff-mono);font-size:.8rem;letter-spacing:.2em;">DATABASE NOT FOUND</div>`;
    hideBootLoader();
    return;
  }
  applyLang();
  Stats.init();
  const nav = document.querySelector('.nav');
  window.addEventListener('scroll', () => {
    nav?.classList.toggle('scrolled', window.scrollY > 60);
    updateNavLogoMode();
  }, { passive: true });
  document.getElementById('hamburger')?.addEventListener('click', () => document.getElementById('mobile-nav')?.classList.toggle('open'));
  document.getElementById('lang-btn')?.addEventListener('click', () => Lang.toggle());
  Router.reg('/',        ()  => renderHomeStory());
  Router.reg('/articles',()  => renderArticles());
  Router.reg('/article', id  => renderArticleSingle(id));
  Router.reg('/books',   ()  => renderBooks());
  Router.reg('/book',    id  => renderBookSingle(id));
  Router.reg('/about',   ()  => renderAbout());
  renderNav(); renderFooter(); Router.init();
  maybeShowNewArticleBar();
  setTimeout(hideBootLoader, 180);
})();




