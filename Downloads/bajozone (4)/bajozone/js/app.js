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

function initHeroMotion() {
  const scenes = document.querySelectorAll('[data-motion-scene]');
  scenes.forEach(scene => {
    if (scene.dataset.motionReady === 'true') return;
    scene.dataset.motionReady = 'true';
    scene.addEventListener('pointermove', e => {
      const r = scene.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const nx = px - 0.5;
      const ny = py - 0.5;
      const x = (px - 0.5) * 18;
      const y = (py - 0.5) * 18;
      scene.style.setProperty('--mx', `${x}px`);
      scene.style.setProperty('--my', `${y}px`);
      scene.style.setProperty('--nx', nx.toFixed(3));
      scene.style.setProperty('--ny', ny.toFixed(3));
      scene.style.setProperty('--rx', `${(0.5 - py) * 7}deg`);
      scene.style.setProperty('--ry', `${(px - 0.5) * 10}deg`);
      scene.style.setProperty('--card-rx', `${ny * -12}deg`);
      scene.style.setProperty('--card-ry', `${nx * 16}deg`);
      scene.style.setProperty('--deep-x', `${nx * 64}px`);
      scene.style.setProperty('--deep-y', `${ny * 48}px`);
      scene.style.setProperty('--spot-x', `${px * 100}%`);
      scene.style.setProperty('--spot-y', `${py * 100}%`);
    });
    scene.addEventListener('pointerleave', () => {
      scene.style.setProperty('--mx', '0px');
      scene.style.setProperty('--my', '0px');
      scene.style.setProperty('--nx', '0');
      scene.style.setProperty('--ny', '0');
      scene.style.setProperty('--rx', '0deg');
      scene.style.setProperty('--ry', '0deg');
      scene.style.setProperty('--card-rx', '0deg');
      scene.style.setProperty('--card-ry', '0deg');
      scene.style.setProperty('--deep-x', '0px');
      scene.style.setProperty('--deep-y', '0px');
      scene.style.setProperty('--spot-x', '50%');
      scene.style.setProperty('--spot-y', '50%');
    });

    const updateScrollDepth = () => {
      const r = scene.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 1;
      const raw = (vh - r.top) / (vh + r.height);
      const p = Math.max(0, Math.min(1, raw));
      scene.style.setProperty('--scroll-p', p.toFixed(3));
      scene.style.setProperty('--scroll-shift', `${(p - .5) * 120}px`);
      scene.style.setProperty('--ball-roll', `${p * 620}deg`);
    };
    updateScrollDepth();
    window.addEventListener('scroll', updateScrollDepth, { passive: true });
    window.addEventListener('resize', updateScrollDepth, { passive: true });
  });
}

function initScrollStory() {
  const items = document.querySelectorAll('.story-step, .story-panel, .story-card, .story-feature');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('in-view');
    });
  }, { threshold: 0.22, rootMargin: '0px 0px -10% 0px' });
  items.forEach((el, i) => {
    el.style.setProperty('--delay', `${Math.min(i % 5, 4) * 80}ms`);
    obs.observe(el);
  });

  const scrolly = document.querySelector('[data-scrolly-story]');
  if (!scrolly) return;
  const steps = [...scrolly.querySelectorAll('[data-scene]')];
  const setScene = scene => {
    scrolly.dataset.activeScene = scene;
    scrolly.querySelectorAll('[data-scene-layer]').forEach(layer => {
      layer.classList.toggle('active', layer.dataset.sceneLayer === scene);
    });
    steps.forEach(step => step.classList.toggle('active', step.dataset.scene === scene));
  };
  const sceneObs = new IntersectionObserver(entries => {
    const visible = entries
      .filter(e => e.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (visible) setScene(visible.target.dataset.scene);
  }, { threshold: [0.35, 0.55, 0.75], rootMargin: '-18% 0px -34% 0px' });
  steps.forEach(step => sceneObs.observe(step));
  setScene(steps[0]?.dataset.scene || 'problem');

  const updateProgress = () => {
    const r = scrolly.getBoundingClientRect();
    const total = Math.max(1, r.height - window.innerHeight);
    const progress = Math.min(1, Math.max(0, -r.top / total));
    const problem = Math.max(0, Math.min(1, 1 - progress * 2.65));
    const method = Math.max(0, Math.min(1, 1 - Math.abs(progress - .48) * 3.25));
    const content = Math.max(0, Math.min(1, (progress - .48) * 2.15));
    const active = progress < .32 ? 'problem' : progress < .66 ? 'method' : 'content';
    scrolly.style.setProperty('--scroll-progress', progress.toFixed(3));
    scrolly.style.setProperty('--problem-o', problem.toFixed(3));
    scrolly.style.setProperty('--method-o', method.toFixed(3));
    scrolly.style.setProperty('--content-o', content.toFixed(3));
    scrolly.style.setProperty('--scene-shift', `${(progress * 2 - 1).toFixed(3)}`);
    setScene(active);
    steps.forEach(step => {
      const sr = step.getBoundingClientRect();
      const center = sr.top + sr.height / 2;
      const local = 1 - Math.min(1, Math.abs(center - window.innerHeight / 2) / (window.innerHeight * .55));
      step.style.setProperty('--step-progress', Math.max(0, local).toFixed(3));
    });
  };
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateProgress();
      ticking = false;
    });
  };
  updateProgress();
  window.addEventListener('scroll', onScroll, { passive: true });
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

/* ── HOME ────────────────────────────────────── */
function renderHome() {
  const feat   = CMS.list('articles').filter(a => a.featured).slice(0, 3);
  const bks    = CMS.list('books').slice(0, 3);
  const artN   = CMS.list('articles').length;
  const bkN    = CMS.list('books').length;
  const sub    = Lang.cur === 'ar' ? CMS.s('tagline_ar', Lang.t('heroSub')) : CMS.s('tagline_en', Lang.t('heroSub'));
  const abt    = Lang.cur === 'ar' ? CMS.s('about_ar', '') : CMS.s('about_en', '');
  const abtImg = CMS.s('about_image', '');
  const nameAr = CMS.s('site_name_ar', 'باجوزون');
  const nameEn = CMS.s('site_name_en', 'BajoZone');
  const ticker = getTickerText();

  document.getElementById('app').innerHTML = `
    <section class="hero">
      <div class="hero-bg"></div><div class="hero-grid"></div>
      <div class="container"><div class="hero-layout">
        <div class="hero-inner">
          <div class="hero-eyebrow">${Lang.t('eyebrow')}</div>
          <h1 class="hero-h1">${Lang.t('h1_1')}<br><em>${Lang.t('h1_2')}</em><br>${Lang.t('h1_3')}</h1>
          <p class="hero-sub">${sub}</p>
          <div class="hero-actions">
            <a class="btn btn-fill" href="#/articles" onclick="Router.go('/articles')">${Lang.t('exploreBtn')} →</a>
            <a class="btn btn-ghost" href="#/books" onclick="Router.go('/books')">${Lang.t('booksBtn')}</a>
          </div>
        </div>
        <div class="hero-visual" data-motion-scene aria-hidden="true">
          <video class="hero-video" autoplay muted loop playsinline poster="assets/images/logo-bajo.png">
            <source src="assets/videos/hero-football.mp4" type="video/mp4">
          </video>
          <div class="hero-film">
            <div class="pitch-lines"></div>
            <div class="scan-line"></div>
            <div class="talent-beam"></div>
            <div class="scout-path path-a"></div>
            <div class="scout-path path-b"></div>
            <span class="player-dot p1"></span>
            <span class="player-dot p2"></span>
            <span class="player-dot p3 selected"></span>
            <span class="player-dot p4"></span>
            <span class="target-ring"></span>
            <span class="talent-tag">TALENT LOCK</span>
            <span class="metric m1">SPD 8.7</span>
            <span class="metric m2">U17</span>
            <span class="metric m3">POT 92</span>
            <div class="scout-card">
              <span>SCOUT REPORT</span>
              <strong>U17 WINGER</strong>
              <small>Decision speed + spatial awareness</small>
            </div>
            <div class="radar-widget">
              <i></i><b></b><em></em>
            </div>
          </div>
        </div>
      </div></div>
      <div class="hero-scroll"><span>SCROLL</span><div class="scroll-bar"></div></div>
    </section>

    <div class="ticker" aria-hidden="true">
      <div class="ticker-track">
        ${Array(4).fill(`<span class="ticker-item">${ticker}</span>`).join('')}
      </div>
    </div>

    <section style="background:rgba(255,255,255,.018);border-block:1px solid var(--line);">
      <div class="container">
        <div class="about-wrap">
          <div class="about-img-col reveal">
            <div class="about-img-frame"></div>
            ${abtImg
              ? `<img class="about-img" src="${abtImg}" alt="${nameAr}">`
              : `<div class="home-talent-panel" data-motion-scene>
                  <div class="talent-panel-grid"></div>
                  <div class="talent-panel-mark">BAJOZONE</div>
                  <div class="talent-player-card">
                    <span>${Lang.cur === 'ar' ? 'ملف موهبة' : 'Talent File'}</span>
                    <strong>${Lang.cur === 'ar' ? 'لاعب ناشئ' : 'Youth Player'}</strong>
                    <p>${Lang.cur === 'ar' ? 'قراءة الأداء، السلوك، النمو، والبيئة قبل الحكم على الموهبة.' : 'Reading performance, behavior, growth, and environment before judging potential.'}</p>
                  </div>
                  <div class="talent-map">
                    <span class="map-dot d1"></span>
                    <span class="map-dot d2"></span>
                    <span class="map-dot d3"></span>
                    <span class="map-ring"></span>
                  </div>
                  <div class="talent-panel-stats">
                    <span>ID 91</span><span>DEV 84</span><span>CARE 88</span>
                  </div>
                </div>`}
          </div>
          <div class="reveal">
            <div class="section-label">${Lang.t('aboutLabel')}</div>
            <h2 class="section-title">${Lang.cur === 'ar' ? nameAr : nameEn}</h2>
            <p style="color:var(--warm-mid);font-size:1.02rem;line-height:1.9;margin-bottom:0;">${abt}</p>
            <div class="stats-row">
              <div class="stat-item"><div class="stat-num">${artN}+</div><div class="stat-label">${Lang.t('s_art')}</div></div>
              <div class="stat-item"><div class="stat-num">${bkN}</div><div class="stat-label">${Lang.t('s_bks')}</div></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section>
      <div class="container">
        <div class="section-header">
          <div>
            <div class="section-label">${Lang.t('articles')}</div>
            <h2 class="section-title" style="margin-bottom:0;">${Lang.t('latestArticles')}</h2>
          </div>
          <a class="btn btn-ghost" href="#/articles" onclick="Router.go('/articles')" style="padding:9px 22px;font-size:.8rem;">${Lang.t('viewAll')}</a>
        </div>
        <div class="cards-grid">
          ${feat.length ? feat.map(a => artCard(a)).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}
        </div>
      </div>
    </section>

    <section style="background:rgba(255,255,255,.012);border-block:1px solid var(--line);">
      <div class="container">
        <div class="section-header">
          <div>
            <div class="section-label">${Lang.t('books')}</div>
            <h2 class="section-title" style="margin-bottom:0;">${Lang.t('ourBooks')}</h2>
          </div>
          <a class="btn btn-ghost" href="#/books" onclick="Router.go('/books')" style="padding:9px 22px;font-size:.8rem;">${Lang.t('viewAll')}</a>
        </div>
        <div class="books-grid">
          ${bks.length ? bks.map(b => bkCard(b)).join('') : `<div class="empty-state" style="grid-column:1/-1;">${Lang.t('noBooks')}</div>`}
        </div>
      </div>
    </section>`;

  initReveal();
  initHeroMotion();
  maybeShowPopup();
  updatePageMeta(
    `${Lang.t('home')} — ${CMS.s('site_name_en', 'BajoZone')}`,
    Lang.cur === 'ar' ? CMS.s('tagline_ar', Lang.t('heroSub')) : CMS.s('tagline_en', Lang.t('heroSub')),
    CMS.s('logo', 'assets/images/logo-bajo.png'),
    location.origin + location.pathname + '#/'
  );
}

function renderHomePremium() {
  const isAr = Lang.cur === 'ar';
  const feat = CMS.list('articles').filter(a => a.featured).slice(0, 3);
  const latest = CMS.list('articles').slice(0, 6);
  const bks = CMS.list('books').slice(0, 3);
  const artN = CMS.list('articles').length;
  const bkN = CMS.list('books').length;
  const sub = isAr ? CMS.s('tagline_ar', Lang.t('heroSub')) : CMS.s('tagline_en', Lang.t('heroSub'));
  const about = isAr ? CMS.s('about_ar', '') : CMS.s('about_en', '');
  const ticker = getTickerText();
  const topics = isAr ? [
    ['Talent Identification', 'قراءة المؤشرات المبكرة للموهبة بعيداً عن الانطباع السريع.'],
    ['Youth Development', 'مسارات نمو اللاعب الناشئ وما يحتاجه في كل مرحلة.'],
    ['Football Scouting', 'أدوات الملاحظة، التقرير، والقرار الكشفي المنهجي.'],
    ['Performance Analysis', 'تحويل الأداء والسلوك والبيانات إلى معرفة قابلة للفعل.'],
    ['Sports Science', 'ربط علوم الحركة والنمو بالأداء داخل الملعب.'],
    ['Research Notes', 'ملاحظات وقراءات مبنية على مراجع وتجارب ميدانية.'],
    ['Saudi Football Development', 'نظرة تحليلية لتطوير المواهب في البيئة السعودية.']
  ] : [
    ['Talent Identification', 'Reading early indicators of potential beyond first impressions.'],
    ['Youth Development', 'Player growth pathways and what each stage requires.'],
    ['Football Scouting', 'Observation tools, reporting, and systematic scouting decisions.'],
    ['Performance Analysis', 'Turning performance, behavior, and data into usable knowledge.'],
    ['Sports Science', 'Connecting movement, growth, and development to the game.'],
    ['Research Notes', 'Field-informed notes built on references and lived experience.'],
    ['Saudi Football Development', 'An analytical lens on talent development in Saudi football.']
  ];
  const projects = isAr ? [
    ['Saudi Football Model', 'تصور تحليلي لتطوير المواهب السعودية عبر مسارات أوضح بين الاكتشاف والرعاية والتدرج.'],
    ['TeamAssist', 'أفكار وأدوات تساعد فرق العمل الرياضية على تنظيم المعرفة والمتابعة واتخاذ القرار.'],
    ['Scouting Reports', 'نماذج تقارير وملاحظات تهدف لتحويل المشاهدة إلى حكم أكثر دقة وإنصافاً.']
  ] : [
    ['Saudi Football Model', 'An analytical view of Saudi talent development through clearer pathways from identification to care.'],
    ['TeamAssist', 'Ideas and tools for organizing sport knowledge, follow-up, and decision-making.'],
    ['Scouting Reports', 'Report models that turn observation into more accurate and fair judgement.']
  ];

  document.getElementById('app').innerHTML = `
    <section class="hero portfolio-hero">
      <div class="hero-bg"></div><div class="hero-grid"></div>
      <div class="container"><div class="hero-layout">
        <div class="hero-inner">
          <div class="hero-eyebrow">${isAr ? 'ملف شخصي تحليلي في كرة القدم' : 'Personal Football Research Portfolio'}</div>
          <h1 class="hero-h1">BajoZone<br><em>Football Intelligence</em></h1>
          <p class="hero-sub">${isAr
            ? 'المساحة الشخصية لعبدالعزيز باجخيف في اكتشاف المواهب، تطوير اللاعبين، علوم الرياضة، والتحليل البحثي لكرة القدم.'
            : 'The personal football scouting, talent development, and research portfolio of Abdulaziz Bajkhaif.'}</p>
          <p class="hero-thesis">${sub}</p>
          <div class="hero-actions">
            <a class="btn btn-fill" href="#/articles" onclick="Router.go('/articles')">${isAr ? 'اقرأ المقالات' : 'Read Essays'} →</a>
            <a class="btn btn-ghost" href="#/about" onclick="Router.go('/about')">${isAr ? 'إعرف عني' : 'About Bajo'}</a>
          </div>
          <div class="hero-proof">
            <span><b>${artN}+</b>${Lang.t('s_art')}</span>
            <span><b>${bkN}</b>${Lang.t('s_bks')}</span>
            <span><b>ID</b>Talent Science</span>
          </div>
        </div>
        <div class="hero-visual" data-motion-scene aria-hidden="true">
          <div class="hero-film">
            <div class="pitch-lines"></div>
            <div class="scan-line"></div>
            <div class="talent-beam"></div>
            <div class="scout-path path-a"></div>
            <div class="scout-path path-b"></div>
            <span class="player-dot p1"></span>
            <span class="player-dot p2"></span>
            <span class="player-dot p3 selected"></span>
            <span class="player-dot p4"></span>
            <span class="target-ring"></span>
            <span class="talent-tag">TALENT LOCK</span>
            <span class="metric m1">SPD 8.7</span>
            <span class="metric m2">U17</span>
            <span class="metric m3">POT 92</span>
            <div class="scout-card">
              <span>SCOUT REPORT</span>
              <strong>U17 WINGER</strong>
              <small>Decision speed + spatial awareness</small>
            </div>
            <div class="radar-widget"><i></i><b></b><em></em></div>
          </div>
        </div>
      </div></div>
      <div class="hero-scroll"><span>SCROLL</span><div class="scroll-bar"></div></div>
    </section>

    <div class="ticker" aria-hidden="true"><div class="ticker-track">${Array(4).fill(`<span class="ticker-item">${ticker}</span>`).join('')}</div></div>

    <section class="identity-section editorial-band">
      <div class="container">
        <div class="identity-grid">
          <div class="story-reveal">
            <div class="section-label">${isAr ? 'الهوية' : 'Identity'}</div>
            <h2 class="section-title">${isAr ? 'كتابة كروية تقف بين المختبر والملعب.' : 'Football writing between the lab and the pitch.'}</h2>
            <p class="identity-lead">${about}</p>
            <a class="text-link" href="#/about" onclick="Router.go('/about')">${isAr ? 'اقرأ قصة عبدالعزيز' : 'Read Abdulaziz’s story'} →</a>
          </div>
          <div class="research-board story-reveal" data-motion-scene>
            <div class="board-grid"></div>
            <div class="board-note note-a">${isAr ? 'ملاحظة كشاف' : 'Scout Note'}<b>U17 / Potential</b></div>
            <div class="board-note note-b">${isAr ? 'نمو اللاعب' : 'Development'}<b>LTAD · FTEM</b></div>
            <div class="board-chart"><span></span><span></span><span></span><span></span></div>
            <div class="board-path"><i></i><i></i><i></i></div>
          </div>
        </div>
      </div>
    </section>

    <section class="featured-editorial">
      <div class="container">
        <div class="section-header story-reveal">
          <div><div class="section-label">${isAr ? 'مختارات' : 'Featured'}</div><h2 class="section-title" style="margin-bottom:0;">${isAr ? 'مقالات تقرأ الموهبة بعمق' : 'Essays That Read Talent Deeply'}</h2></div>
          <a class="btn btn-ghost" href="#/articles" onclick="Router.go('/articles')" style="padding:9px 22px;font-size:.8rem;">${Lang.t('viewAll')}</a>
        </div>
        <div class="editorial-grid">${feat.length ? feat.map((a, i) => editorialArticleCard(a, i)).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}</div>
      </div>
    </section>

    <section class="expertise-section editorial-band">
      <div class="container">
        <div class="section-header story-reveal"><div><div class="section-label">${isAr ? 'خريطة التخصص' : 'Topics Map'}</div><h2 class="section-title" style="margin-bottom:0;">${isAr ? 'مجالات التفكير والبحث' : 'Fields of Thinking and Research'}</h2></div></div>
        <div class="expertise-map">
          ${topics.map(([title, text], i) => `<article class="expertise-node" style="--i:${i}"><span>${String(i + 1).padStart(2, '0')}</span><h3>${title}</h3><p>${text}</p></article>`).join('')}
        </div>
      </div>
    </section>

    <section class="projects-section">
      <div class="container">
        <div class="section-header story-reveal"><div><div class="section-label">${isAr ? 'عمل مختار' : 'Selected Work'}</div><h2 class="section-title" style="margin-bottom:0;">${isAr ? 'مشاريع وأفكار قيد البناء' : 'Projects and Working Ideas'}</h2></div></div>
        <div class="projects-grid">
          ${projects.map(([title, text], i) => `<article class="project-panel" style="--i:${i}"><div class="project-visual"><span></span><span></span><span></span></div><div><small>${String(i + 1).padStart(2, '0')} / BAJOZONE</small><h3>${title}</h3><p>${text}</p></div></article>`).join('')}
        </div>
      </div>
    </section>

    <section class="latest-section editorial-band">
      <div class="container">
        <div class="section-header story-reveal">
          <div><div class="section-label">${Lang.t('articles')}</div><h2 class="section-title" style="margin-bottom:0;">${Lang.t('latestArticles')}</h2></div>
          <a class="btn btn-ghost" href="#/articles" onclick="Router.go('/articles')" style="padding:9px 22px;font-size:.8rem;">${Lang.t('viewAll')}</a>
        </div>
        <div class="cards-grid refined-grid">${latest.length ? latest.map(a => artCard(a)).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}</div>
      </div>
    </section>

    <section class="books-showcase">
      <div class="container">
        <div class="section-header story-reveal">
          <div><div class="section-label">${Lang.t('books')}</div><h2 class="section-title" style="margin-bottom:0;">${isAr ? 'كتب ومراجع' : 'Books and References'}</h2></div>
          <a class="btn btn-ghost" href="#/books" onclick="Router.go('/books')" style="padding:9px 22px;font-size:.8rem;">${Lang.t('viewAll')}</a>
        </div>
        <div class="books-grid">${bks.length ? bks.map(b => bkCard(b)).join('') : `<div class="empty-state" style="grid-column:1/-1;">${Lang.t('noBooks')}</div>`}</div>
      </div>
    </section>

    <section class="contact-finale">
      <div class="container">
        <div class="contact-finale-inner story-reveal">
          <div>
            <div class="section-label">${isAr ? 'تواصل' : 'Contact'}</div>
            <h2>${isAr ? 'لنتحدث عن الموهبة، الكشافين، وتطوير اللاعب.' : 'Let’s talk talent, scouting, and player development.'}</h2>
            <p>${isAr ? 'للمحاضرات، التعاون، أو النقاشات البحثية حول كرة القدم والفئات السنية.' : 'For lectures, collaborations, or research conversations around football and youth development.'}</p>
          </div>
          <a class="btn btn-fill" href="mailto:Abdulaziz.bajkhaif@hotmail.com">Abdulaziz.bajkhaif@hotmail.com</a>
        </div>
      </div>
    </section>`;

  initReveal();
  initHeroMotion();
  initStoryMotion();
  maybeShowPopup();
  updatePageMeta(
    `${Lang.t('home')} — ${CMS.s('site_name_en', 'BajoZone')}`,
    isAr ? CMS.s('tagline_ar', Lang.t('heroSub')) : CMS.s('tagline_en', Lang.t('heroSub')),
    CMS.s('logo', 'assets/images/logo-bajo.png'),
    location.origin + location.pathname + '#/'
  );
}

function renderHomeStory() {
  const isAr = Lang.cur === 'ar';
  const articles = CMS.list('articles');
  const featured = articles.filter(a => a.featured).slice(0, 3);
  const latest = articles.slice(0, 6);
  const books = CMS.list('books').slice(0, 3);
  const ticker = getTickerText();
  const lead = isAr
    ? 'منصة عربية لفهم اكتشاف وتطوير المواهب الكروية عبر العلم، الميدان، والتحليل.'
    : 'An Arabic knowledge platform for football talent identification and development through science, field observation, and analysis.';
  const problems = isAr ? [
    ['الحكم السريع', 'موهبة تُختزل في مباراة واحدة أو لقطة عابرة.'],
    ['خلط المفاهيم', 'الأداء الحالي ليس دائماً دليلاً كافياً على الإمكانات المستقبلية.'],
    ['غياب البيئة', 'لاعب واعد بلا متابعة ورعاية قد يفقد مساره قبل أن يكتمل.']
  ] : [
    ['Fast judgement', 'A player reduced to one match or one isolated moment.'],
    ['Confused signals', 'Current performance is not always enough to predict future potential.'],
    ['Missing environment', 'A promising player without follow-up and care can lose the pathway.']
  ];
  const methods = isAr ? [
    ['العلم', 'النمو، التعلم الحركي، النفسية، والفسيولوجيا.'],
    ['الميدان', 'مشاهدة اللاعب داخل السياق: المنافس، الدور، البيئة، والضغط.'],
    ['التطوير', 'خطة، متابعة، رعاية، وقرارات تساعد اللاعب على النمو.']
  ] : [
    ['Science', 'Growth, motor learning, psychology, and physiology.'],
    ['The Field', 'Reading the player in context: opponent, role, environment, and pressure.'],
    ['Development', 'Planning, follow-up, care, and decisions that help players grow.']
  ];
  const contentTypes = isAr ? [
    ['مقالات تحليلية', 'قراءات عميقة في الكشف، التطوير، والبيئة.'],
    ['دراسات ومراجع', 'تلخيص وربط المعرفة العلمية بسياق كرة القدم.'],
    ['كتب ومحتوى قابل للتحميل', 'مراجع عملية تساعد المدرب والكشاف والمهتم.'],
    ['أدوات وملاحظات كشفية', 'نماذج تفكير وتقرير ومتابعة للاعبين.']
  ] : [
    ['Analytical Essays', 'Deep notes on scouting, development, and player environments.'],
    ['Studies & References', 'Connecting research knowledge to football contexts.'],
    ['Books & Downloads', 'Practical references for coaches, scouts, and learners.'],
    ['Scouting Tools', 'Thinking models, reports, and player follow-up notes.']
  ];
  const heroTitle = isAr ? ['الموهبة لا تضيع لأنها نادرة،', 'بل لأنها تُقرأ بطريقة ناقصة.'] : ['Talent is not lost because it is rare,', 'but because it is read poorly.'];

  document.getElementById('app').innerHTML = `
    <section class="story-hero">
      <div class="story-bg"></div>
      <div class="story-grid-bg"></div>
      <div class="container">
        <div class="story-hero-layout">
          <div class="story-hero-copy">
            <div class="hero-eyebrow">${isAr ? 'BajoZone / علم المواهب الكروية' : 'BajoZone / Football Talent Science'}</div>
            <h1 class="story-h1">${heroTitle[0]}<br><em>${heroTitle[1]}</em></h1>
            <p class="story-lead">${lead}</p>
            <div class="hero-actions">
              <a class="btn btn-fill" href="#/articles" onclick="Router.go('/articles')">${isAr ? 'ابدأ القراءة' : 'Start Reading'} →</a>
              <a class="btn btn-ghost" href="#/books" onclick="Router.go('/books')">${isAr ? 'الكتب والمراجع' : 'Books & References'}</a>
            </div>
          </div>
          <div class="story-visual" data-motion-scene aria-hidden="true">
            <div class="story-pitch">
              <img class="hero-scene-image" src="assets/images/story/scouting-player.webp" alt="" loading="eager">
              <div class="hero-scene-shade"></div>
              <div class="hero-depth-layer hero-depth-analysis">
                <img src="assets/images/story/method-lenses.webp" alt="" loading="eager">
                <span>${isAr ? 'منهج القراءة' : 'Reading Method'}</span>
              </div>
              <div class="hero-depth-layer hero-depth-desk">
                <img src="assets/images/story/research-desk.webp" alt="" loading="eager">
                <span>${isAr ? 'دفتر وتحليل' : 'Notes & Reports'}</span>
              </div>
              <div class="hero-depth-layer hero-depth-report">
                <div class="mini-report-lines"><i></i><i></i><i></i><b></b></div>
                <span>${isAr ? 'تقرير لاعب' : 'Player File'}</span>
              </div>
              <div class="hero-football" aria-hidden="true"><i></i><b></b></div>
              <div class="hero-runner-shadow" aria-hidden="true">
                <span class="runner-head"></span><span class="runner-body"></span><span class="runner-leg a"></span><span class="runner-leg b"></span>
              </div>
              <div class="pitch-lines"></div>
              <div class="scan-line"></div>
              <div class="talent-beam"></div>
              <span class="player-dot p1"></span>
              <span class="player-dot p2"></span>
              <span class="player-dot p3 selected"></span>
              <span class="player-dot p4"></span>
              <span class="target-ring"></span>
              <span class="metric m1">ID 91</span>
              <span class="metric m2">DEV 84</span>
              <span class="metric m3">CARE 88</span>
              <div class="scout-card">
                <span>${isAr ? 'ملاحظة كشاف' : 'SCOUT NOTE'}</span>
                <strong>${isAr ? 'قراءة السياق قبل الحكم' : 'Context Before Judgement'}</strong>
                <small>${isAr ? 'الأداء، السلوك، النمو، والبيئة.' : 'Performance, behavior, growth, and environment.'}</small>
              </div>
              <div class="hero-report-card">
                <span>${isAr ? 'تقرير لاعب' : 'PLAYER REPORT'}</span>
                <strong>Potential 92</strong>
                <small>${isAr ? 'قرار · نمو · بيئة' : 'Decision · Growth · Context'}</small>
              </div>
              <div class="hero-field-note">BAJOZONE FIELD NOTES</div>
            </div>
          </div>
        </div>
      </div>
      <div class="hero-scroll"><span>SCROLL</span><div class="scroll-bar"></div></div>
    </section>

    <div class="ticker" aria-hidden="true"><div class="ticker-track">${Array(4).fill(`<span class="ticker-item">${ticker}</span>`).join('')}</div></div>

    <section class="scrolly-story" data-scrolly-story data-active-scene="problem">
      <div class="container">
        <div class="scrolly-layout">
          <div class="scrolly-visual" data-motion-scene>
            <div class="interactive-frame">
              <div class="cinematic-grain"></div>
              <div class="story-scroll-meter"><span></span></div>
              <div class="scene-layer active" data-scene-layer="problem">
                <div class="scene-photo problem-photo">
                  <img class="scene-image" src="assets/images/story/scouting-player.webp" alt="" loading="lazy">
                  <div class="photo-spotlight"></div>
                  <div class="analysis-line l1"></div>
                  <div class="analysis-line l2"></div>
                  <div class="judgement-card">${isAr ? 'حكم سريع من لقطة واحدة' : 'One-moment judgement'}</div>
                </div>
              </div>
              <div class="scene-layer" data-scene-layer="method">
                <div class="scene-photo method-photo">
                  <img class="scene-image" src="assets/images/story/method-lenses.webp" alt="" loading="lazy">
                  <div class="method-lens lens-a">${isAr ? 'العلم' : 'Science'}</div>
                  <div class="method-lens lens-b">${isAr ? 'الميدان' : 'Field'}</div>
                  <div class="method-lens lens-c">${isAr ? 'التطوير' : 'Development'}</div>
                </div>
              </div>
              <div class="scene-layer" data-scene-layer="content">
                <div class="scene-photo content-photo">
                  <img class="scene-image" src="assets/images/story/research-desk.webp" alt="" loading="lazy">
                  <div class="content-sheet s1">${isAr ? 'مقال تحليلي' : 'Essay'}</div>
                  <div class="content-sheet s2">${isAr ? 'دراسة' : 'Study'}</div>
                  <div class="content-sheet s3">${isAr ? 'كتاب' : 'Book'}</div>
                  <div class="content-sheet s4">${isAr ? 'تقرير كشاف' : 'Scout Report'}</div>
                </div>
              </div>
              <div class="scene-caption">
                <span>BAJOZONE FIELD NOTES</span>
                <strong>${isAr ? 'المشهد يتغير مع السكروول' : 'The scene changes with scroll'}</strong>
              </div>
            </div>
          </div>
          <div class="scrolly-copy">
            <article class="scrolly-step story-step active" data-scene="problem">
              <span>01 / ${isAr ? 'المشكلة' : 'The Problem'}</span>
              <h2>${isAr ? 'لماذا نحتاج طريقة أعمق لقراءة اللاعب؟' : 'Why do we need a deeper way to read players?'}</h2>
              <p>${isAr ? 'BajoZone يبدأ من سؤال بسيط: كيف نمنح اللاعب حكماً أكثر عدلاً من الانطباع السريع؟ لأن الموهبة قد تضيع عندما تُختزل في مباراة واحدة أو لقطة واحدة.' : 'BajoZone starts with a simple question: how do we give players a fairer reading than a quick impression? Talent can be lost when it is reduced to one match or one moment.'}</p>
              <div class="mini-problems">
                ${problems.map(([title]) => `<b>${title}</b>`).join('')}
              </div>
            </article>
            <article class="scrolly-step story-step" data-scene="method">
              <span>02 / ${isAr ? 'المنهج' : 'The Method'}</span>
              <h2>${isAr ? 'كيف يقرأ BajoZone الموهبة؟' : 'How BajoZone Reads Talent'}</h2>
              <p>${isAr ? 'الفكرة ليست رأياً سريعاً، بل قراءة بثلاث عدسات: العلم، الميدان، والتطوير. كل عدسة تكشف جزءاً من اللاعب وسياقه ومساره.' : 'The idea is not a quick opinion, but a three-lens reading: science, field observation, and development. Each lens reveals part of the player, context, and pathway.'}</p>
              <div class="mini-problems">
                ${methods.map(([title]) => `<b>${title}</b>`).join('')}
              </div>
            </article>
            <article class="scrolly-step story-step" data-scene="content">
              <span>03 / ${isAr ? 'المحتوى' : 'The Content'}</span>
              <h2>${isAr ? 'ماذا ستجد هنا؟' : 'What You Will Find Here'}</h2>
              <p>${isAr ? 'مقالات تحليلية، دراسات ومراجع، كتب، وأدوات كشفية تساعد القارئ العربي على فهم اكتشاف وتطوير المواهب بطريقة أعمق وأكثر عملية.' : 'Analytical essays, studies, references, books, and scouting tools that help Arabic readers understand talent identification and development more deeply and practically.'}</p>
              <div class="mini-problems">
                ${contentTypes.map(([title]) => `<b>${title}</b>`).join('')}
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>

    <section class="story-section featured-section">
      <div class="container">
        <div class="section-header story-panel">
          <div>
            <div class="section-label">${isAr ? 'مختارات BajoZone' : 'Featured BajoZone'}</div>
            <h2 class="section-title" style="margin-bottom:0;">${isAr ? 'ابدأ بهذه القراءات' : 'Start With These Readings'}</h2>
          </div>
          <a class="btn btn-ghost" href="#/articles" onclick="Router.go('/articles')" style="padding:9px 22px;font-size:.8rem;">${Lang.t('viewAll')}</a>
        </div>
        <div class="story-feature-grid">
          ${featured.length ? featured.map((a, i) => `<div class="story-feature">${artCard(a)}</div>`).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}
        </div>
      </div>
    </section>

    <section class="story-section latest-section">
      <div class="container">
        <div class="section-header story-panel">
          <div>
            <div class="section-label">${Lang.t('articles')}</div>
            <h2 class="section-title" style="margin-bottom:0;">${Lang.t('latestArticles')}</h2>
          </div>
          <a class="btn btn-ghost" href="#/articles" onclick="Router.go('/articles')" style="padding:9px 22px;font-size:.8rem;">${Lang.t('viewAll')}</a>
        </div>
        <div class="cards-grid">
          ${latest.length ? latest.map(a => artCard(a)).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}
        </div>
      </div>
    </section>

    <section class="story-section books-section">
      <div class="container">
        <div class="section-header story-panel">
          <div>
            <div class="section-label">${Lang.t('books')}</div>
            <h2 class="section-title" style="margin-bottom:0;">${isAr ? 'كتب ومراجع تساعدك على التعمق' : 'Books and References for Deeper Reading'}</h2>
          </div>
          <a class="btn btn-ghost" href="#/books" onclick="Router.go('/books')" style="padding:9px 22px;font-size:.8rem;">${Lang.t('viewAll')}</a>
        </div>
        <div class="books-grid">
          ${books.length ? books.map(b => bkCard(b)).join('') : `<div class="empty-state" style="grid-column:1/-1;">${Lang.t('noBooks')}</div>`}
        </div>
      </div>
    </section>

    <section class="story-cta-section">
      <div class="container">
        <div class="story-cta story-panel">
          <h2>${isAr ? 'إذا كنت مدرباً، كشافاً، ولي أمر، أو مهتماً بتطوير اللاعبين، فهذا الموقع لك.' : 'If you are a coach, scout, parent, or player-development thinker, this site is for you.'}</h2>
          <div class="hero-actions">
            <a class="btn btn-fill" href="#/articles" onclick="Router.go('/articles')">${isAr ? 'ابدأ القراءة' : 'Start Reading'}</a>
            <a class="btn btn-ghost" href="#/about" onclick="Router.go('/about')">${isAr ? 'تعرف علي' : 'Meet Abdulaziz'}</a>
          </div>
        </div>
      </div>
    </section>`;

  initReveal();
  initHeroMotion();
  initScrollStory();
  maybeShowPopup();
  updatePageMeta(
    `${Lang.t('home')} — ${CMS.s('site_name_en', 'BajoZone')}`,
    lead,
    CMS.s('logo', 'assets/images/logo-bajo.png'),
    location.origin + location.pathname + '#/'
  );
}

/* ── ARTICLES ────────────────────────────────── */
function initBajoCinemaHome() {
  const home = document.querySelector('[data-bajo-cinema]');
  if (!home) return;
  const stage = home.querySelector('[data-cinema-stage]');
  const steps = [...home.querySelectorAll('[data-cinema-step]')];
  const shots = [...home.querySelectorAll('[data-cinema-shot]')];
  const copies = [...home.querySelectorAll('[data-cinema-copy]')];
  const setActive = idx => {
    home.dataset.scene = String(idx);
    shots.forEach(el => el.classList.toggle('active', Number(el.dataset.cinemaShot) === idx));
    copies.forEach(el => el.classList.toggle('active', Number(el.dataset.cinemaCopy) === idx));
    steps.forEach(el => el.classList.toggle('active', Number(el.dataset.cinemaStep) === idx));
  };
  const update = () => {
    const rect = home.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const total = Math.max(1, rect.height - vh);
    const raw = Math.min(1, Math.max(0, -rect.top / total));
    const sceneFloat = raw * (steps.length - 1);
    const idx = Math.min(steps.length - 1, Math.max(0, Math.round(sceneFloat)));
    const local = sceneFloat - Math.floor(sceneFloat);
    home.style.setProperty('--cinema-p', raw.toFixed(4));
    home.style.setProperty('--scene-p', local.toFixed(4));
    home.style.setProperty('--ball-spin', `${raw * 1620}deg`);
    home.style.setProperty('--scene-x', `${(raw - .5) * 160}px`);
    home.style.setProperty('--scene-y', `${Math.sin(raw * Math.PI) * -70}px`);
    setActive(idx);
  };
  const move = e => {
    const r = stage.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const nx = px - .5;
    const ny = py - .5;
    home.style.setProperty('--mx', nx.toFixed(4));
    home.style.setProperty('--my', ny.toFixed(4));
    home.style.setProperty('--tilt-x', `${ny * -8}deg`);
    home.style.setProperty('--tilt-y', `${nx * 10}deg`);
    home.style.setProperty('--pointer-x', `${px * 100}%`);
    home.style.setProperty('--pointer-y', `${py * 100}%`);
  };
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerleave', () => {
    home.style.setProperty('--mx', '0');
    home.style.setProperty('--my', '0');
    home.style.setProperty('--tilt-x', '0deg');
    home.style.setProperty('--tilt-y', '0deg');
    home.style.setProperty('--pointer-x', '50%');
    home.style.setProperty('--pointer-y', '50%');
  });
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
}

function renderHomeStory() {
  const isAr = Lang.cur === 'ar';
  const articles = CMS.list('articles');
  const featured = articles.filter(a => a.featured).slice(0, 3);
  const latest = articles.slice(0, 6);
  const books = CMS.list('books').slice(0, 3);
  const scenes = isAr ? [
    ['01', 'الملعب ليس لقطة، بل قصة بيانات وسياق.', 'BajoZone يبدأ من لحظة الملاحظة: لاعب يتحرك، كرة تتدحرج، كشاف يراقب، وسؤال أهم من النتيجة: ماذا نرى فعلاً؟'],
    ['02', 'الدفتر يحول المشاهدة إلى معرفة.', 'نقرأ اللاعب عبر ملاحظات منظمة: سلوك، قرار، نمو، بيئة، وأدلة تساعد على فهم الموهبة قبل الحكم عليها.'],
    ['03', 'البيانات لا تلغي العين، بل تنظّمها.', 'الأرقام، الرسوم، ومؤشرات الأداء تصبح لغة ثانية تساعد المدرب والكشاف على رؤية الأنماط الخفية.'],
    ['04', 'المكتبة هي الذاكرة العلمية للميدان.', 'كتب، دراسات، ومراجع تُسحب من الرف لتصبح محتوى عربي عميق عن اكتشاف وتطوير المواهب.'],
    ['05', 'اقرأ، طبّق، ثم عد للملعب بعين أعمق.', 'هنا مقالات، كتب، وملاحظات بحثية تساعدك على قضاء وقت أطول في قراءة كرة القدم بوعي وتحليل.']
  ] : [
    ['01', 'The pitch is not a moment. It is context in motion.', 'BajoZone begins with observation: a player moves, the ball rolls, a scout watches, and one question matters: what are we really seeing?'],
    ['02', 'The notebook turns watching into knowledge.', 'Player reading becomes organized notes: behavior, decision, growth, environment, and evidence before judgement.'],
    ['03', 'Data does not replace the eye. It sharpens it.', 'Numbers, charts, and performance signals become a second language for coaches and scouts.'],
    ['04', 'The library is the scientific memory of the field.', 'Books, studies, and references leave the shelf and become Arabic knowledge for talent identification and development.'],
    ['05', 'Read, apply, then return to the pitch with a deeper eye.', 'Essays, books, and research notes built for people who want to understand football development seriously.']
  ];

  document.getElementById('app').innerHTML = `
    <main class="bz-cinema-home" data-bajo-cinema data-scene="0" style="--mx:0;--my:0;--tilt-x:0deg;--tilt-y:0deg;--pointer-x:50%;--pointer-y:50%;--cinema-p:0;--scene-p:0;--ball-spin:0deg;--scene-x:0px;--scene-y:0px;">
      <section class="bz-cinema-stage" data-cinema-stage>
        <div class="bz-cinema-bg"></div>
        <div class="bz-cinema-grid"></div>
        <div class="bz-logo-ghost">BAJOZONE</div>
        <div class="bz-scene-wrap">
          <div class="bz-shot bz-shot-field active" data-cinema-shot="0">
            <div class="bz-stadium-light"></div>
            <div class="bz-3d-pitch">
              <span class="field-line line-a"></span><span class="field-line line-b"></span><span class="field-circle"></span>
              <div class="bz-runner"><i></i><b></b><em></em><strong></strong><span></span></div>
              <div class="bz-ball"><i></i><b></b><em></em></div>
              <div class="bz-scout"><i></i><b></b><span></span></div>
              <div class="bz-scan-rings"><span></span><span></span><span></span></div>
            </div>
          </div>
          <div class="bz-shot bz-shot-notes" data-cinema-shot="1">
            <div class="bz-notebook"><div class="page page-a"><span></span><span></span><span></span><span></span></div><div class="page page-b"><span></span><span></span><span></span><span></span></div></div>
            <div class="bz-pen"><i></i><b></b></div>
            <div class="written-lines"><span></span><span></span><span></span></div>
          </div>
          <div class="bz-shot bz-shot-data" data-cinema-shot="2">
            <div class="bz-laptop"><div class="screen"><div class="data-bars"><span></span><span></span><span></span><span></span><span></span></div><div class="data-radar"><i></i><b></b><em></em></div><strong>Potential 92</strong></div><div class="keyboard"></div></div>
            <div class="floating-stats"><span>xG</span><span>DEV</span><span>ID</span><span>CARE</span></div>
          </div>
          <div class="bz-shot bz-shot-library" data-cinema-shot="3">
            <div class="library-shelf"><i></i><i></i><i></i><i class="pulled"></i><i></i><i></i><i></i></div>
            <div class="library-hand"></div>
            <div class="floating-book"><span>Research Notes</span><b></b><b></b><b></b></div>
          </div>
          <div class="bz-shot bz-shot-final" data-cinema-shot="4">
            <div class="final-orbit"><span></span><span></span><span></span></div>
            <div class="final-mark"><img src="${CMS.s('logo', 'assets/images/logo-bajo.png')}" alt=""></div>
          </div>
        </div>
        <div class="bz-cinema-copy">
          <div class="cinema-kicker">BAJOZONE / ${isAr ? 'علم اكتشاف وتطوير المواهب' : 'Talent Identification & Development'}</div>
          ${scenes.map((s, i) => `<article class="cinema-copy ${i === 0 ? 'active' : ''}" data-cinema-copy="${i}"><span>${s[0]}</span><h1>${s[1]}</h1><p>${s[2]}</p></article>`).join('')}
          <div class="cinema-actions">
            <a class="btn btn-fill" href="#/articles" onclick="Router.go('/articles')">${isAr ? 'ابدأ القراءة' : 'Start Reading'}</a>
            <a class="btn btn-ghost" href="#/books" onclick="Router.go('/books')">${isAr ? 'الكتب والمراجع' : 'Books & References'}</a>
          </div>
        </div>
        <div class="cinema-progress"><span></span></div>
      </section>
      <div class="cinema-steps" aria-hidden="true">
        ${scenes.map((s, i) => `<div class="cinema-step ${i === 0 ? 'active' : ''}" data-cinema-step="${i}">${s[0]}</div>`).join('')}
      </div>
    </main>

    <section class="home-editorial-after">
      <div class="container">
        <div class="section-header"><div><div class="section-label">${isAr ? 'مختارات للقراءة' : 'Selected Reading'}</div><h2 class="section-title">${isAr ? 'ابدأ من هنا' : 'Start Here'}</h2></div><a class="btn btn-ghost" href="#/articles" onclick="Router.go('/articles')">${Lang.t('viewAll')}</a></div>
        <div class="story-feature-grid">${featured.length ? featured.map(a => `<div class="story-feature">${artCard(a)}</div>`).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}</div>
      </div>
    </section>
    <section class="home-editorial-after compact">
      <div class="container">
        <div class="section-header"><div><div class="section-label">${Lang.t('articles')}</div><h2 class="section-title">${Lang.t('latestArticles')}</h2></div><a class="btn btn-ghost" href="#/articles" onclick="Router.go('/articles')">${Lang.t('viewAll')}</a></div>
        <div class="cards-grid">${latest.length ? latest.map(a => artCard(a)).join('') : `<div class="empty-state">${Lang.t('noArticles')}</div>`}</div>
      </div>
    </section>
    <section class="home-editorial-after compact">
      <div class="container">
        <div class="section-header"><div><div class="section-label">${Lang.t('books')}</div><h2 class="section-title">${isAr ? 'كتب ومراجع قابلة للتحميل' : 'Books and Downloadable References'}</h2></div><a class="btn btn-ghost" href="#/books" onclick="Router.go('/books')">${Lang.t('viewAll')}</a></div>
        <div class="books-grid">${books.length ? books.map(b => bkCard(b)).join('') : `<div class="empty-state" style="grid-column:1/-1;">${Lang.t('noBooks')}</div>`}</div>
      </div>
    </section>`;

  initBajoCinemaHome();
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
