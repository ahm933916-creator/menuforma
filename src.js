
import { createClient } from '@supabase/supabase-js';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import './style.css';

const env = import.meta.env;

const supabase =
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
    : null;

const managerWhatsApp = (env.VITE_MANAGER_WHATSAPP || '').replace(/\D/g, '');

const themes = {
  green: {
    primary: '#19784d',
    primaryDark: '#12643e',
    primaryLight: '#e5f2e9',
    secondary: '#75a98b',
    bg: '#f5f7f2',
    surface: '#ffffff',
    text: '#20352a',
    muted: '#75877b',
    border: '#e3e9e1'
  },
  blue: {
    primary: '#244f78',
    primaryDark: '#193d60',
    primaryLight: '#e3edf5',
    secondary: '#7895ae',
    bg: '#e9eff5',
    surface: '#ffffff',
    text: '#203247',
    muted: '#64798a',
    border: '#d6e0e8'
  },
  brown: {
    primary: '#765139',
    primaryDark: '#5b3e2d',
    primaryLight: '#f1e8dc',
    secondary: '#b69a7e',
    bg: '#f8f3ea',
    surface: '#ffffff',
    text: '#49382c',
    muted: '#877767',
    border: '#e8dfd3'
  },
  gold: {
    primary: '#c7a44b',
    primaryDark: '#a98a39',
    primaryLight: '#3a3425',
    secondary: '#806b3e',
    bg: '#191919',
    surface: '#292929',
    text: '#f4e6bd',
    muted: '#c4b995',
    border: '#4a4638'
  },
  pink: {
    primary: '#d62d83',
    primaryDark: '#ae1f68',
    primaryLight: '#f8d6e7',
    secondary: '#e99abb',
    bg: '#fce4ed',
    surface: '#ffffff',
    text: '#63304a',
    muted: '#a56e89',
    border: '#efd2df'
  }
};

const defaults = {
  settings: {
    store_name: 'Smart Catalog',
    description: 'اكتشف منتجاتنا واختر ما يناسبك',
    cover_url: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1800&q=85',
    theme: 'green',
    currency: 'ل.س',
    manager_whatsapp: '',
    contact_phone: '',
    contact_address: '',
    contact_email: ''
  },
  categories: [
    { id: 'cat1', name: 'الهواتف', image_url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=500&q=80' },
    { id: 'cat2', name: 'الحواسيب', image_url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80' },
    { id: 'cat3', name: 'الشاشات', image_url: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=500&q=80' },
    { id: 'cat4', name: 'الصوتيات', image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=500&q=80' }
  ],
  products: [
    {
      id: 'p1001',
      category_id: 'cat1',
      name: 'Galaxy S25 Ultra',
      description: 'هاتف رائد بكاميرا عالية الدقة وشاشة Dynamic AMOLED.',
      image_url: '/products/phone.jpg',
      price: 950,
      is_offer: false
    },
    {
      id: 'p1002',
      category_id: 'cat1',
      name: 'iPhone 16 Pro',
      description: 'تصميم متين، أداء سريع، ونظام كاميرا احترافي.',
      image_url: '/products/iphone.jpg',
      price: 1100,
      is_offer: false
    },
    {
      id: 'p1003',
      category_id: 'cat3',
      name: 'Smart TV 55',
      description: 'شاشة 4K ذكية لتجربة مشاهدة واضحة وغنية.',
      image_url: '/products/tv.jpg',
      price: 620,
      is_offer: false
    },
    {
      id: 'p1004',
      category_id: 'cat2',
      name: 'Laptop Pro',
      description: 'حاسوب محمول عملي للعمل والدراسة.',
      image_url: '/products/laptop.jpg',
      price: 780,
      is_offer: false
    },
    {
      id: 'p1005',
      category_id: 'cat1',
      name: 'Xiaomi Note Pro',
      description: 'هاتف بشاشة كبيرة وبطارية تدوم طوال اليوم.',
      image_url: '/products/xiaomi.jpg',
      price: 540,
      is_offer: true,
      offer_price: 495
    },
    {
      id: 'p1006',
      category_id: 'cat4',
      name: 'سماعات لاسلكية',
      description: 'صوت واضح واتصال لاسلكي مريح للاستخدام اليومي.',
      image_url: '/products/headphones.jpg',
      price: 210,
      is_offer: false
    }
  ],
  customers: [],
  orders: []
};

let db;
let settings;
let categories = [];
let products = [];
let customers = [];
let orders = [];
let cart = [];
let admin = false;
let section = 'overview';
let currentUser = null;
let editingProductId = null;
let editingCategoryId = null;
let customerPage = 'home';
let activeCategory = 'all';
let searchQuery = '';
let favoriteIds = [];
let currentCustomer = null;
let bulkOfferDraft = null;

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '').replace(/^00/, '');
}

async function hashPassword(password) {
  const bytes = new TextEncoder().encode(String(password));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function loadCustomerSession() {
  try {
    currentCustomer = JSON.parse(localStorage.getItem('talabati-current-customer') || 'null');
  } catch {
    currentCustomer = null;
  }

  favoriteIds = currentCustomer?.favorite_ids
    ? currentCustomer.favorite_ids
    : JSON.parse(localStorage.getItem('talabati-favorites') || '[]');

  try {
    cart = JSON.parse(localStorage.getItem(currentCustomer
      ? `talabati-cart-${normalizePhone(currentCustomer.phone)}`
      : 'talabati-cart') || '[]');
  } catch {
    cart = [];
  }
}

const app = document.querySelector('#app');

const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);

const money = n =>
  `${Number(n || 0).toLocaleString('ar')} ${esc(settings.currency || 'ل.س')}`;

function openDB() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('TalabatiLocalDB', 1);

    r.onupgradeneeded = () => {
      const d = r.result;

      ['meta', 'categories', 'products', 'customers', 'orders'].forEach(s => {
        if (!d.objectStoreNames.contains(s)) {
          d.createObjectStore(s, { keyPath: 'id' });
        }
      });
    };

    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function req(store, mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const st = tx.objectStore(store);
    let result;

    try {
      result = fn(st);
    } catch (e) {
      reject(e);
      return;
    }

    tx.oncomplete = () => resolve(result?.result);
    tx.onerror = () => reject(tx.error);
  });
}

async function all(store) {
  return new Promise((resolve, reject) => {
    const r = db.transaction(store).objectStore(store).getAll();

    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function put(store, row) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');

    tx.objectStore(store).put(row);

    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function del(store, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');

    tx.objectStore(store).delete(id);

    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

function fileToImageData(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      return reject(new Error('يرجى اختيار ملف صورة'));
    }

    const reader = new FileReader();

    reader.onerror = () => reject(reader.error);

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error('تعذر قراءة الصورة'));

      img.onload = () => {
        const max = 1400;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');

        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        canvas.getContext('2d').drawImage(
          img,
          0,
          0,
          canvas.width,
          canvas.height
        );

        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}

async function imageFromForm(form, name, oldValue = '') {
  const file = form.querySelector(`[name="${name}_file"]`)?.files?.[0];

  return file
    ? await fileToImageData(file)
    : (
        form.querySelector(`[name="${name}_remove"]`)?.checked
          ? ''
          : oldValue
      );
}

function productMedia(product) {
  if (Array.isArray(product?.media) && product.media.length) {
    return product.media.filter(item => item?.url && ['image', 'video'].includes(item.type));
  }

  return product?.image_url
    ? [{ type: 'image', url: product.image_url, name: product.name || '' }]
    : [];
}

async function mediaFromForm(form, product) {
  const removed = new Set(
    [...new FormData(form).getAll('remove_media')].map(Number)
  );
  const media = productMedia(product).filter((_, index) => !removed.has(index));
  const files = [...(form.querySelector('[name="media_files"]')?.files || [])];

  for (const file of files) {
    if (file.type.startsWith('image/')) {
      media.push({ type: 'image', url: await fileToImageData(file), name: file.name });
    } else if (file.type.startsWith('video/')) {
      if (file.size > 8 * 1024 * 1024) {
        throw new Error('حجم الفيديو الواحد يجب ألا يتجاوز 8 ميغابايت');
      }

      const url = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      media.push({ type: 'video', url, name: file.name });
    }
  }

  return media;
}

async function seed() {
  const existing = await all('meta');

  if (!existing.length) {
    await put('meta', { id: 'settings', ...defaults.settings });

    for (const c of defaults.categories) {
      await put('categories', c);
    }

    for (const p of defaults.products) {
      await put('products', p);
    }
  }
}

async function load() {
  if (supabase) {
    db = await openDB();

    const [s, c, p] = await Promise.all([
      supabase.from('store_settings').select('*').eq('id', true).maybeSingle(),
      supabase.from('categories').select('*').eq('active', true).order('sort_order'),
      supabase.from('products').select('*').eq('active', true).order('sort_order')
    ]);

    settings = {
      ...defaults.settings,
      ...(s.data || {}),
      cover_url: s.data?.cover_url || defaults.settings.cover_url
    };
    categories = (c.data || []).map(category => ({
      ...category,
      image_url: category.image_url || defaults.categories.find(item =>
        item.name === category.name
      )?.image_url || ''
    }));
    products = p.data || [];
    [customers, orders] = await Promise.all([
      all('customers'),
      all('orders')
    ]);
  } else {
    db = await openDB();

    await seed();

    const [m, c, p, cu, o] = await Promise.all([
      new Promise(res => {
        const r = db.transaction('meta').objectStore('meta').get('settings');
        r.onsuccess = () => res(r.result);
      }),
      all('categories'),
      all('products'),
      all('customers'),
      all('orders')
    ]);

    settings = { ...defaults.settings, ...(m || {}) };
    categories = c.map(category => ({
      ...category,
      image_url: category.image_url || defaults.categories.find(item =>
        item.name === category.name
      )?.image_url || ''
    }));
    products = p;
    customers = cu;
    orders = o;
  }

  loadCustomerSession();
  applyTheme();
  render();
}

function managerNumber() {
  return String(settings.manager_whatsapp || managerWhatsApp)
    .replace(/\D/g, '')
    .replace(/^00/, '');
}

function applyTheme() {
  const theme = themes[settings.theme] || themes.green;
  const root = document.documentElement;

  Object.entries(theme).forEach(([key, value]) => {
    const cssKey = key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
    root.style.setProperty('--' + cssKey, value);
  });

  root.style.setProperty('--page-bg', theme.bg);
  root.style.setProperty('--card-bg', theme.surface);
  root.style.setProperty('--text-main', theme.text);
  root.style.setProperty('--text-muted', theme.muted);
  root.style.setProperty('--border-color', theme.border);

  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = theme.primary;
}

function render() {
  if (!currentUser || !admin) {
    app.innerHTML = customerView();
    bindCustomer();
    document.querySelector('#loginBtn')?.addEventListener('click', () => {
      if (currentCustomer) logoutCustomer();
      else loginDialog();
    });
    document.querySelector('#favoriteBtn')?.addEventListener('click', () => {
      if (!currentCustomer) {
        loginDialog();
        return;
      }
      document.querySelector('[data-page="favorites"]')?.click();
    });
    return;
  }

  app.innerHTML = `
    <header class="top">
      <div class="brand">
        <div class="logo">
          ${settings.logo_url
            ? `<img src="${esc(settings.logo_url)}">`
            : 'ط'}
        </div>

        <div>
          <b>${esc(settings.store_name)}</b>
          <small>
            ${currentUser
              ? (admin ? 'مدير النظام' : 'حساب زبون')
              : 'المنيو الإلكتروني'}
          </small>
        </div>
      </div>

      <div class="head-actions">
        <button class="outline" id="switchView">عرض المتجر</button>
        <button class="outline" id="logout">خروج</button>
      </div>
    </header>

    <main class="shell">
      <div id="mainView">
        ${adminView()}
      </div>
    </main>

    <footer>
      طلباتي · ${supabase
        ? 'قاعدة بيانات سحابية'
        : 'قاعدة بيانات محلية على هذا الجهاز'}
    </footer>
  `;

  document.querySelector('#logout')?.addEventListener('click', () => {
    currentUser = null;
    admin = false;
    render();
  });

  document.querySelector('#switchView')?.addEventListener('click', () => {
    currentUser = null;
    admin = false;
    render();
  });

  bindAdmin();
}

function customerView() {
  return `
    <div class="storefront">
      <header class="store-header">
        <div class="store-brand">
          <span class="store-mark">${settings.logo_url
            ? `<img src="${esc(settings.logo_url)}" alt="">`
            : '▦'}</span>
          <span class="store-brand-copy">
            <b>${esc(settings.store_name)}</b>
            <small>${esc(settings.description || 'اكتشف منتجاتنا')}</small>
          </span>
        </div>
        <div class="store-header-actions">
          <button class="main-menu-trigger" id="mainMenuToggle" aria-label="القائمة الرئيسية" title="القائمة الرئيسية"><span aria-hidden="true">☰</span></button>
          <button class="favorite-header-button" id="favoriteBtn" aria-label="المنتجات المفضلة" title="المفضلة">♡</button>
          ${currentCustomer ? `<span class="customer-greeting">اهلا وسهلا ${esc(currentCustomer.full_name)}</span>` : ''}
          <button class="manager-entry ${currentCustomer ? 'logout-entry' : ''}" id="loginBtn" aria-label="${currentCustomer ? 'تسجيل خروج الزبون' : 'تسجيل دخول الزبون'}" title="${currentCustomer ? 'تسجيل خروج' : 'تسجيل دخول'}">${currentCustomer ? 'تسجيل خروج' : 'تسجيل دخول'}</button>
        </div>
      </header>

      <main class="store-content">
        <section class="catalog-hero" aria-label="صورة المتجر">
          ${settings.cover_url
            ? `<img class="catalog-hero-image" src="${esc(settings.cover_url)}" alt="${esc(settings.store_name)}" fetchpriority="high">`
            : ''}
        </section>

        <div class="catalog-search">
          <input
            id="productSearch"
            type="search"
            placeholder="ابحث عن منتج أو كود..."
            aria-label="ابحث عن المنتجات"
          >
          <span class="search-icon" aria-hidden="true">⌕</span>
        </div>

        <section class="catalog-section">
          <div class="section-title" id="categorySection">
            <div><h2>التصنيفات</h2><p>عرض المنتجات حسب النوع</p></div>
          </div>
          <div class="categorybar catalog-chips">
            <button class="category-card active" data-cat="all" aria-label="عرض جميع البيانات">
              <span class="category-image"><span aria-hidden="true">▦</span></span>
              <span>جميع البيانات</span>
            </button>
            <button class="category-card featured-offers" data-cat="offers" aria-label="عرض العروض المميزة">
              <span class="category-image"><span aria-hidden="true">★</span></span>
              <span>عروض مميزة</span>
            </button>
            ${categories.map(category => `
              <button class="category-card" data-cat="${esc(category.id)}" aria-label="عرض ${esc(category.name)}">
                <span class="category-image">
                  ${category.image_url
                    ? `<img src="${esc(category.image_url)}" alt="" loading="lazy">`
                    : '<span aria-hidden="true">▦</span>'}
                </span>
                <span>${esc(category.name)}</span>
              </button>
            `).join('')}
          </div>
        </section>

        <section class="catalog-section product-section" id="products">
          <div class="section-title product-title">
            <h2>المنتجات</h2>
            <span class="muted" id="productCount">${products.length} منتج</span>
          </div>
          <div class="products catalog-products" id="productGrid">
            ${productCards(products)}
          </div>
        </section>
      </main>

      <footer class="store-contact" id="contact">
        <div class="store-contact-inner">
          <div>
            <p class="contact-kicker">نحن هنا لمساعدتك</p>
            <h2>تواصل معنا</h2>
          </div>
          <div class="contact-details">
            ${(settings.contact_phone || settings.manager_whatsapp) ? `
              <a href="tel:${esc(String(settings.contact_phone || settings.manager_whatsapp).replace(/[^\d+]/g, ''))}">${esc(settings.contact_phone || settings.manager_whatsapp)}</a>
            ` : ''}
            ${settings.contact_address ? `<span>${esc(settings.contact_address)}</span>` : ''}
            ${settings.contact_email ? `<a href="mailto:${esc(settings.contact_email)}">${esc(settings.contact_email)}</a>` : ''}
            ${!(settings.contact_phone || settings.manager_whatsapp || settings.contact_address || settings.contact_email)
              ? '<span>بيانات التواصل غير متوفرة حالياً</span>'
              : ''}
          </div>
          <small class="store-copyright">© ${new Date().getFullYear()} ${esc(settings.store_name)}</small>
        </div>
      </footer>

      <nav class="bottom-nav" aria-label="التنقل الرئيسي">
        ${[
          ['home', '⌂', 'الرئيسية'],
          ['categories', '▤', 'التصنيفات'],
          ['favorites', '♡', 'المفضلة'],
          ['orders', '☷', 'طلباتي'],
          ['cart', '🛒', 'السلة']
        ].map(([page, symbol, label]) => `
          <button class="nav-item ${page === 'home' ? 'active' : ''}" data-page="${page}">
            <span class="nav-symbol" aria-hidden="true">${symbol}</span><span>${label}</span>
            ${page === 'cart' ? `<b class="cart-count">${cart.reduce((sum, item) => sum + item.quantity, 0)}</b>` : ''}
          </button>
        `).join('')}
      </nav>
      <div class="main-menu-layer" id="mainMenuLayer" hidden>
        <button class="main-menu-backdrop" id="mainMenuClose" aria-label="إغلاق القائمة"></button>
        <aside class="main-menu-drawer" aria-label="القائمة الرئيسية">
          <div class="main-menu-heading">
            <h2>القائمة الرئيسية</h2>
            <button type="button" class="main-menu-x" id="mainMenuX" aria-label="إغلاق القائمة">×</button>
          </div>
          <button class="main-menu-link" data-menu-action="home">الرئيسية</button>
          <button class="main-menu-link" data-menu-action="categories">التصنيفات</button>
          <button class="main-menu-link" data-menu-action="offers">العروض</button>
          ${categories.map(category => `
            <button class="main-menu-link main-menu-category" data-menu-category="${esc(category.id)}">
              ${category.image_url ? `<img src="${esc(category.image_url)}" alt="" loading="lazy">` : ''}
              <span>${esc(category.name)}</span>
            </button>
          `).join('')}
          <a class="main-menu-link" href="#contact" data-menu-action="contact">تواصل معنا</a>
        </aside>
      </div>
      <div class="nav-safe-space"></div>
      <div class="toast" id="storeToast" role="status" aria-live="polite"></div>
    </div>
  `;
}

function productCards(list) {
  return list.map(p => `
    <article class="product">
      <button class="favorite-toggle ${favoriteIds.includes(p.id) ? 'is-favorite' : ''}" data-favorite="${esc(p.id)}" aria-label="${favoriteIds.includes(p.id) ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}">${favoriteIds.includes(p.id) ? '♥' : '♡'}</button>
      <button class="foodpic product-image-button" data-open-product="${esc(p.id)}" aria-label="عرض ${esc(p.name)}">
        ${p.image_url
          ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`
          : '<span aria-hidden="true">▦</span>'}
        ${productMedia(p).length > 1 ? `<span class="media-count">${productMedia(p).length} وسائط</span>` : ''}
      </button>

      <div class="pbody">
        ${p.is_offer ? '<span class="offer">عرض خاص</span>' : '<span class="offer-slot" aria-hidden="true"></span>'}
        <button class="product-name" data-open-product="${esc(p.id)}">${esc(p.name)}</button>
        <small class="product-code">كود: ${esc(p.id)}</small>

        <div class="price">
          ${money(p.offer_price ?? p.price)}
          ${p.offer_price
            ? `<del>${money(p.price)}</del>`
            : ''}
        </div>

        <button class="wide add" data-id="${esc(p.id)}">
          أضف إلى السلة
        </button>
      </div>
    </article>
  `).join('') || '<p class="muted">لا توجد منتجات حالياً.</p>';
}

function total() {
  return cart.reduce((s, x) => s + x.price * x.quantity, 0);
}

function openProductGallery(productId) {
  const product = products.find(item => item.id === productId);
  if (!product) return;

  const media = productMedia(product);
  if (!media.length) return;

  const modal = document.createElement('div');
  modal.className = 'modal product-gallery-modal';
  modal.innerHTML = `
    <section class="product-gallery" role="dialog" aria-modal="true" aria-label="صور وفيديوهات ${esc(product.name)}" tabindex="-1">
      <header class="gallery-header">
        <div><h2>${esc(product.name)}</h2><span>${money(product.offer_price ?? product.price)}</span></div>
        <button type="button" class="gallery-close" aria-label="إغلاق المعرض">×</button>
      </header>
      <div class="gallery-viewer">
        <button type="button" class="gallery-arrow gallery-previous" aria-label="الوسيط السابق">‹</button>
        <div class="gallery-current"></div>
        <button type="button" class="gallery-arrow gallery-next" aria-label="الوسيط التالي">›</button>
      </div>
      <div class="gallery-footer">
        <span class="gallery-counter" aria-live="polite"></span>
        <button type="button" class="gallery-add">أضف إلى السلة</button>
      </div>
      <div class="gallery-thumbnails" aria-label="كل صور وفيديوهات المنتج"></div>
    </section>
  `;

  document.body.append(modal);
  const initialImageIndex = media.findIndex(item => item.url === product.image_url);
  let activeIndex = initialImageIndex >= 0 ? initialImageIndex : 0;
  const current = modal.querySelector('.gallery-current');

  const displayMedia = () => {
    const item = media[activeIndex];
    current.innerHTML = item.type === 'video'
      ? `<video src="${esc(item.url)}" controls playsinline preload="metadata" aria-label="${esc(item.name || product.name)}"></video>`
      : `<img src="${esc(item.url)}" alt="${esc(item.name || product.name)}">`;
    modal.querySelector('.gallery-counter').textContent = `${activeIndex + 1} / ${media.length}`;
    modal.querySelector('.gallery-previous').disabled = media.length < 2;
    modal.querySelector('.gallery-next').disabled = media.length < 2;
    modal.querySelectorAll('[data-gallery-index]').forEach(button => {
      button.classList.toggle('active', Number(button.dataset.galleryIndex) === activeIndex);
    });
  };

  modal.querySelector('.gallery-thumbnails').innerHTML = media.map((item, index) => `
    <button type="button" class="gallery-thumbnail" data-gallery-index="${index}" aria-label="${item.type === 'video' ? 'فيديو' : 'صورة'} ${index + 1}">
      ${item.type === 'video'
        ? `<video src="${esc(item.url)}#t=0.1" muted preload="metadata"></video><span aria-hidden="true">▶</span>`
        : `<img src="${esc(item.url)}" alt="">`}
    </button>
  `).join('');

  modal.querySelector('.gallery-previous').onclick = () => {
    activeIndex = (activeIndex - 1 + media.length) % media.length;
    displayMedia();
  };
  modal.querySelector('.gallery-next').onclick = () => {
    activeIndex = (activeIndex + 1) % media.length;
    displayMedia();
  };
  modal.querySelectorAll('[data-gallery-index]').forEach(button => {
    button.onclick = () => {
      activeIndex = Number(button.dataset.galleryIndex);
      displayMedia();
    };
  });
  modal.querySelector('.gallery-close').onclick = () => modal.remove();
  modal.querySelector('.gallery-add').onclick = () => {
    const line = cart.find(item => item.id === product.id);
    if (line) line.quantity++;
    else cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.offer_price ?? product.price),
      quantity: 1,
      image_url: product.image_url
    });
    refreshCart();
    modal.remove();
  };
  modal.onclick = event => {
    if (event.target === modal) modal.remove();
  };
  displayMedia();
  modal.querySelector('.product-gallery').focus();
}

function cartView() {
  return cart.length
    ? cart.map(x => `
        <div class="cartline">
          ${x.image_url
            ? `<img class="cartline-image" src="${esc(x.image_url)}" alt="${esc(x.name)}">`
            : '<span class="cartline-image cartline-placeholder" aria-hidden="true">▦</span>'}
          <div class="cartline-main">
            <b>${esc(x.name)}</b>
            <small>${money(x.price)} للقطعة</small>
          </div>
          <span class="cart-controls">
            <button class="tiny decrease" data-id="${x.id}" aria-label="تقليل الكمية">−</button>
            <b>${x.quantity}</b>
            <button class="tiny increase" data-id="${x.id}" aria-label="زيادة الكمية">+</button>
            <strong>${money(x.price * x.quantity)}</strong>
            <button class="tiny remove danger" data-id="${x.id}" aria-label="حذف المنتج">×</button>
          </span>
        </div>
      `).join('')
    : '<p class="muted">السلة فارغة حالياً.</p>';
}

function openCartDialog() {
  const modal = document.createElement('div');
  modal.className = 'modal cart-page-modal';
  modal.innerHTML = `
    <div class="dialog cart-page-dialog" role="dialog" aria-modal="true" aria-labelledby="cartTitle">
      <header class="cart-page-header">
        <button type="button" class="cart-back" id="closeCart" aria-label="العودة للمتجر">←</button>
        <h2 id="cartTitle">سلة المشتريات</h2>
        <span class="cart-header-mark" aria-hidden="true">▤</span>
      </header>
      <div id="cartItems">${cartView()}</div>
      <div class="cart-total-row">
        <b>الإجمالي النهائي</b>
        <strong id="total">${money(total())}</strong>
      </div>
      <form class="checkout-form" id="checkoutForm">
        <h3>بيانات العميل والتوصيل</h3>
        ${currentCustomer ? '' : '<button type="button" class="checkout-login" id="checkoutLogin">تسجيل دخول الزبون لملء البيانات تلقائيًا</button>'}
        <label class="checkout-field"><span aria-hidden="true">♙</span><span class="sr-only">اسم العميل</span><input name="full_name" placeholder="اسم العميل" autocomplete="name" value="${esc(currentCustomer?.full_name || '')}" required></label>
        <label class="checkout-field"><span aria-hidden="true">☎</span><span class="sr-only">رقم هاتف العميل</span><input name="phone" type="tel" inputmode="numeric" pattern="[0-9]{10}" maxlength="10" minlength="10" placeholder="رقم هاتف 10 خانات" autocomplete="tel" value="${esc(currentCustomer?.phone || '')}" required></label>
        <label class="checkout-field"><span aria-hidden="true">▦</span><span class="sr-only">المدينة والمنطقة</span><input name="region" placeholder="المدينة / المنطقة" autocomplete="address-level2" value="${esc(currentCustomer?.region || '')}" required></label>
        <label class="checkout-field checkout-field-large"><span aria-hidden="true">⌂</span><span class="sr-only">عنوان التوصيل بالتفصيل</span><textarea name="address_text" placeholder="عنوان التوصيل بالتفصيل" autocomplete="street-address" required>${esc(currentCustomer?.address_text || '')}</textarea></label>
        <label class="checkout-field checkout-field-large"><span aria-hidden="true">☰</span><span class="sr-only">ملاحظات إضافية اختيارية</span><textarea name="notes" placeholder="ملاحظات إضافية (اختياري)"></textarea></label>
        <button class="checkout-submit" type="submit" ${cart.length ? '' : 'disabled'}><span aria-hidden="true">▣</span> تأكيد الطلب وإنشاء الرسالة</button>
      </form>
    </div>
  `;

  document.body.append(modal);
  modal.querySelector('#closeCart').onclick = () => modal.remove();
  modal.querySelector('#checkoutLogin')?.addEventListener('click', () => {
    modal.remove();
    loginDialog();
  });
  modal.querySelector('#checkoutForm').onsubmit = event => {
    event.preventDefault();

    checkout(new FormData(event.currentTarget))
      .then(() => modal.remove())
      .catch(error => {
        alert('تعذر حفظ الطلب: ' + error.message);
      });
  };
  modal.onclick = event => {
    if (event.target === modal) modal.remove();
  };
  refreshCart();
}

function bindCustomer() {
  let active = activeCategory;
  let showFavorites = false;

  const show = () => {
    const q = (
      document.querySelector('#productSearch')?.value || ''
    ).trim().toLocaleLowerCase('ar');

    let list = showFavorites
      ? products.filter(product => favoriteIds.includes(product.id))
      : active === 'all'
      ? products
      : active === 'offers'
        ? products.filter(p => p.is_offer)
        : products.filter(p => p.category_id === active);

    if (q) {
      list = list.filter(p =>
        `${p.name} ${p.description || ''}`
          .toLocaleLowerCase('ar')
          .includes(q)
      );
    }

    document.querySelector('#productGrid').innerHTML = productCards(list);
    document.querySelector('#productCount').textContent = `${list.length} منتج`;
    bindAdds();

    document.querySelectorAll('[data-open-product]').forEach(button => {
      button.onclick = () => openProductGallery(button.dataset.openProduct);
    });

    document.querySelectorAll('[data-favorite]').forEach(button => {
      button.onclick = () => {
        const id = button.dataset.favorite;
        favoriteIds = favoriteIds.includes(id)
          ? favoriteIds.filter(favoriteId => favoriteId !== id)
          : [...favoriteIds, id];

        if (currentCustomer) {
          currentCustomer.favorite_ids = favoriteIds;
          localStorage.setItem('talabati-current-customer', JSON.stringify(currentCustomer));
          const customer = customers.find(item => normalizePhone(item.phone) === normalizePhone(currentCustomer.phone));
          if (customer) {
            customer.favorite_ids = favoriteIds;
            put('customers', customer).catch(() => {});
          }
        } else {
          localStorage.setItem('talabati-favorites', JSON.stringify(favoriteIds));
        }
        show();
      };
    });
  };

  document.querySelectorAll('[data-cat]').forEach(b => {
    b.onclick = () => {
      active = b.dataset.cat;
      activeCategory = active;
      showFavorites = false;

      document.querySelectorAll('[data-cat]').forEach(x => {
        x.classList.toggle('active', x === b);
      });

      show();
    };
  });

  document.querySelectorAll('[data-cat]').forEach(item => {
    item.classList.toggle('active', item.dataset.cat === active);
  });

  document.querySelector('#productSearch')?.addEventListener('input', show);

  const menuLayer = document.querySelector('#mainMenuLayer');
  const closeMenu = () => {
    menuLayer.hidden = true;
    document.body.classList.remove('menu-open');
  };

  document.querySelector('#mainMenuToggle').onclick = () => {
    menuLayer.hidden = false;
    document.body.classList.add('menu-open');
  };
  document.querySelectorAll('#mainMenuClose, #mainMenuX').forEach(button => {
    button.onclick = closeMenu;
  });

  document.querySelectorAll('[data-menu-category]').forEach(button => {
    button.onclick = () => {
      active = button.dataset.menuCategory;
      activeCategory = active;
      showFavorites = false;
      document.querySelectorAll('[data-cat]').forEach(item => {
        item.classList.toggle('active', item === document.querySelector(`[data-cat="${CSS.escape(active)}"]`));
      });
      show();
      closeMenu();
      document.querySelector('#products').scrollIntoView({ behavior: 'smooth' });
    };
  });

  document.querySelectorAll('[data-menu-action]').forEach(button => {
    button.onclick = event => {
      const action = button.dataset.menuAction;
      closeMenu();
      if (action === 'contact') {
        event.preventDefault();
        document.querySelector('#contact').scrollIntoView({ behavior: 'smooth' });
      } else if (action === 'categories') {
        document.querySelector('#categorySection').scrollIntoView({ behavior: 'smooth' });
      } else {
        active = action === 'offers' ? 'offers' : 'all';
        activeCategory = active;
        showFavorites = false;
        document.querySelectorAll('[data-cat]').forEach(item => {
          item.classList.toggle('active', item.dataset.cat === active);
        });
        show();
        if (action === 'offers') {
          document.querySelector('#products').scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    };
  });

  document.querySelectorAll('[data-page]').forEach(button => {
    button.onclick = () => {
      const page = button.dataset.page;
      document.querySelectorAll('[data-page]').forEach(item => {
        item.classList.toggle('active', item === button);
      });

      if (page === 'home') {
        active = 'all';
        activeCategory = active;
        showFavorites = false;
        show();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (page === 'categories') {
        document.querySelector('#categorySection').scrollIntoView({ behavior: 'smooth' });
      } else if (page === 'favorites') {
        activeCategory = 'favorites';
        showFavorites = true;
        show();
        document.querySelector('#products').scrollIntoView({ behavior: 'smooth' });
      } else if (page === 'cart') {
        openCartDialog();
      } else if (page === 'orders') {
        openCustomerOrders();
      }
    };
  });

  show();

  refreshCart();
}

async function openCustomerOrders() {
  orders = await all('orders');
  const phone = currentCustomer?.phone || prompt('أدخل رقم الهاتف المستخدم عند الطلب:');
  if (!phone) return;

  const digits = phone.replace(/\D/g, '');
  const matches = orders.filter(order =>
    String(order.customer_phone || '').replace(/\D/g, '') === digits
  ).sort((a, b) => {
    const needsEdit = item => item.status === 'يحتاج تعديل' ? 0 : 1;
    return needsEdit(a) - needsEdit(b) || new Date(b.created_at) - new Date(a.created_at);
  });
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="dialog orders-dialog" role="dialog" aria-modal="true" aria-labelledby="myOrdersTitle">
      <h2 id="myOrdersTitle">طلباتي</h2>
      <div class="my-orders-list">
        ${matches.map(order => `
          <article class="my-order">
            <b>طلب بتاريخ ${new Date(order.created_at).toLocaleString('ar')}</b>
            <span class="${order.status === 'يحتاج تعديل' ? 'order-needs-edit' : ''}">${esc(order.status || 'جديد')} · ${money(order.total)}</span>
            <small>${(order.items || []).map(item => `${esc(item.name)} × ${item.quantity}`).join('، ')}</small>
            <button type="button" class="secondary order-pdf-button" data-customer-pdf-order="${esc(order.id)}">فتح PDF</button>
            ${canEditOrder(order)
              ? `<button type="button" class="secondary order-edit-button" data-edit-order="${esc(order.id)}">تعديل الطلب</button>`
              : '<small class="order-locked">لا يمكن تعديل الطلب الآن، يرجى التواصل معنا.</small>'}
          </article>
        `).join('') || '<p class="muted">لا توجد طلبات مرتبطة بهذا الرقم.</p>'}
      </div>
      <button type="button" id="closeOrders">إغلاق</button>
    </div>
  `;
  document.body.append(modal);
  modal.querySelector('#closeOrders').onclick = () => modal.remove();
  modal.querySelectorAll('[data-edit-order]').forEach(button => {
    button.onclick = () => {
      const order = orders.find(item => item.id === button.dataset.editOrder);
      if (!order) return;
      modal.remove();
      openOrderEditDialog(order);
    };
  });
  modal.querySelectorAll('[data-customer-pdf-order]').forEach(button => {
    button.onclick = () => {
      const order = orders.find(item => item.id === button.dataset.customerPdfOrder);
      if (order) openOrderPdf(order);
    };
  });
  modal.onclick = event => {
    if (event.target === modal) modal.remove();
  };
}

function canEditOrder(order) {
  return ['جديد', 'قيد التجهيز'].includes(order.status || 'جديد');
}

function openOrderEditDialog(order) {
  if (!canEditOrder(order)) {
    alert('لا يمكن تعديل الطلب الآن، يرجى التواصل معنا.');
    return;
  }

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <form class="dialog order-edit-dialog" id="orderEditForm">
      <h2>تعديل الطلب</h2>
      <p class="muted">يمكنك تعديل الطلب لأنه ما زال «${esc(order.status || 'جديد')}».</p>
      <label>الاسم الكامل<input name="full_name" required value="${esc(order.customer_name)}"></label>
      <label>رقم الهاتف<input name="phone" required inputmode="numeric" value="${esc(order.customer_phone)}"></label>
      <label>المدينة / المنطقة<input name="region" required value="${esc(order.region)}"></label>
      <label>العنوان بالتفصيل<input name="address_text" required value="${esc(order.address_text)}"></label>
      <div class="order-edit-items">
        <b>المنتجات والكميات</b>
        ${order.items.map(item => `
          <label class="order-edit-item">
            <span>${esc(item.name)}<small>${money(item.price)} للقطعة</small></span>
            <input name="quantity_${esc(item.id)}" type="number" min="0" step="1" value="${Number(item.quantity) || 0}">
          </label>
        `).join('')}
      </div>
      <div class="actions">
        <button type="submit">حفظ التعديل</button>
        <button type="button" class="secondary" id="cancelOrderEdit">إلغاء</button>
      </div>
    </form>
  `;
  document.body.append(modal);
  modal.querySelector('#cancelOrderEdit').onclick = () => modal.remove();
  modal.onclick = event => { if (event.target === modal) modal.remove(); };
  modal.querySelector('#orderEditForm').onsubmit = async event => {
    event.preventDefault();
    if (!canEditOrder(order)) {
      modal.remove();
      return alert('لا يمكن تعديل الطلب الآن، يرجى التواصل معنا.');
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const phone = normalizePhone(data.get('phone'));
    if (!/^\d{10}$/.test(phone)) return alert('رقم الهاتف يجب أن يتكون من 10 خانات');

    const items = order.items.map(item => ({
      ...item,
      quantity: Math.max(0, Number(data.get(`quantity_${item.id}`)) || 0)
    })).filter(item => item.quantity > 0);
    if (!items.length) return alert('يجب أن يحتوي الطلب على منتج واحد على الأقل');

    order.customer_name = String(data.get('full_name') || '').trim();
    order.customer_phone = phone;
    order.region = String(data.get('region') || '').trim();
    order.address_text = String(data.get('address_text') || '').trim();
    order.items = items;
    order.total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    await put('orders', order);
    orders = await all('orders');
    modal.remove();
    alert('تم تعديل الطلب بنجاح');
    openCustomerOrders();
  };
}

function bindAdds() {
  document.querySelectorAll('.add').forEach(b => {
    b.onclick = () => {
      const p = products.find(x => x.id === b.dataset.id);
      if (!p) return;

      const line = cart.find(x => x.id === p.id);

      if (line) {
        line.quantity++;
      } else {
        cart.push({
          id: p.id,
          name: p.name,
          price: Number(p.offer_price ?? p.price),
          quantity: 1,
          image_url: p.image_url
        });
      }

      refreshCart();
    };
  });
}

function logoutCustomer() {
  localStorage.removeItem('talabati-current-customer');
  currentCustomer = null;
  currentUser = null;
  admin = false;
  favoriteIds = JSON.parse(localStorage.getItem('talabati-favorites') || '[]');
  cart = [];
  localStorage.removeItem('talabati-cart');
  render();
}

function refreshCart() {
  const cartKey = currentCustomer
    ? `talabati-cart-${normalizePhone(currentCustomer.phone)}`
    : 'talabati-cart';
  localStorage.setItem(cartKey, JSON.stringify(cart));

  const count = document.querySelector('.cart-count');
  if (count) {
    count.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  const box = document.querySelector('#cartItems');
  if (!box) return;

  box.innerHTML = cartView();

  document.querySelector('#total').textContent = money(total());

  document.querySelectorAll('.remove').forEach(b => {
    b.onclick = () => {
      cart = cart.filter(i => i.id !== b.dataset.id);
      refreshCart();
    };
  });

  document.querySelectorAll('.increase,.decrease').forEach(b => {
    b.onclick = () => {
      const x = cart.find(i => i.id === b.dataset.id);
      if (!x) return;

      x.quantity += b.classList.contains('increase') ? 1 : -1;

      if (x.quantity <= 0) {
        cart = cart.filter(i => i.id !== x.id);
      }

      refreshCart();
    };
  });
}

function loginDialog() {
  const m = document.createElement('div');
  m.className = 'modal';

  m.innerHTML = `
    <form class="dialog customer-auth-dialog" id="loginForm">
      <h2>${currentCustomer ? 'حسابي' : 'تسجيل الدخول'}</h2>

      ${currentCustomer ? `
        <div class="account-summary">
          <b>${esc(currentCustomer.full_name)}</b>
          <span>${esc(currentCustomer.phone)}</span>
          ${currentCustomer.address_text ? `<small>${esc(currentCustomer.address_text)}</small>` : ''}
        </div>
        <button type="button" class="danger" id="logoutCustomer">تسجيل خروج</button>
      ` : `
        <div class="auth-mode" id="authMode">
          <button type="button" class="selected" data-auth-mode="login">تسجيل دخول</button>
          <button type="button" data-auth-mode="register">تسجيل جديد</button>
        </div>

        <label>
          رقم الهاتف
          <input name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="رقم الهاتف 10 خانات" pattern="(?:[0-9]{10}|090000000000)" required>
        </label>

        <label id="fullNameField" hidden>
          الاسم الكامل
          <input name="full_name" autocomplete="name" placeholder="الاسم الكامل">
        </label>

        <label>
          كلمة المرور
          <input name="password" type="password" autocomplete="current-password" required>
        </label>

        <div id="registerFields" hidden>
          <label>
            تكرار كلمة المرور
            <input name="password_confirm" type="password" autocomplete="new-password">
          </label>
          <label>
            المنطقة
            <input name="region" placeholder="المنطقة أو الحي">
          </label>
          <button type="button" class="secondary location-button" id="pickLocation">تحديد موقع السكن على الخريطة</button>
          <input name="latitude" type="hidden">
          <input name="longitude" type="hidden">
        </div>

        <div class="actions">
          <button id="authSubmit">دخول</button>
        </div>

        <small class="muted" id="managerLoginHint">للدخول كمدير: رقم الهاتف 090000000000 وكلمة المرور 111</small>
      `}

      <button type="button" class="secondary" id="cancelLogin">إلغاء</button>
    </form>
  `;

  document.body.append(m);
  m.querySelector('#cancelLogin').onclick = () => m.remove();
  m.onclick = event => { if (event.target === m) m.remove(); };

  m.querySelector('#logoutCustomer')?.addEventListener('click', () => {
    m.remove();
    logoutCustomer();
  });

  if (!currentCustomer) {
    const form = m.querySelector('#loginForm');
    let mode = 'login';

    m.querySelectorAll('[data-auth-mode]').forEach(button => {
      button.onclick = () => {
        mode = button.dataset.authMode;
        m.querySelectorAll('[data-auth-mode]').forEach(item => item.classList.toggle('selected', item === button));
        m.querySelector('#fullNameField').hidden = mode !== 'register';
        m.querySelector('#registerFields').hidden = mode !== 'register';
        m.querySelector('#authSubmit').textContent = mode === 'register' ? 'تسجيل جديد' : 'دخول';
        form.elements.full_name.required = mode === 'register';
        form.elements.password_confirm.required = mode === 'register';
      };
    });

    m.querySelector('#pickLocation').onclick = () => {
      if (!navigator.geolocation) return alert('تحديد الموقع غير مدعوم على هذا الجهاز');
      navigator.geolocation.getCurrentPosition(position => {
        form.elements.latitude.value = position.coords.latitude;
        form.elements.longitude.value = position.coords.longitude;
        alert('تم تحديد موقع السكن بنجاح');
      }, () => alert('تعذر تحديد الموقع. يمكن المتابعة دون تحديده'), { enableHighAccuracy: true, timeout: 10000 });
    };

    form.onsubmit = async event => {
      event.preventDefault();
      const data = new FormData(form);
      const phone = normalizePhone(data.get('phone'));
      const password = String(data.get('password') || '');

      if (phone !== '090000000000' && phone.length !== 10) return alert('رقم الهاتف يجب أن يتكون من 10 خانات');

      const passwordHash = await hashPassword(password);

      if (mode === 'register') {
        if (password !== String(data.get('password_confirm') || '')) return alert('كلمتا المرور غير متطابقتين');

        const existing = customers.find(customer => normalizePhone(customer.phone) === phone);
        if (existing) return alert('رقم الهاتف مسجل مسبقاً');

        const customer = {
          id: crypto.randomUUID(),
          full_name: String(data.get('full_name') || '').trim(),
          phone,
          password_hash: passwordHash,
          region: String(data.get('region') || '').trim(),
          address_text: String(data.get('region') || '').trim(),
          latitude: data.get('latitude') ? Number(data.get('latitude')) : null,
          longitude: data.get('longitude') ? Number(data.get('longitude')) : null,
          favorite_ids: [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        await put('customers', customer);
        customers = await all('customers');
        currentCustomer = customer;
        favoriteIds = [];
      } else {
        if (phone === '090000000000' && password === '111') {
          currentUser = 'manager';
          admin = true;
          m.remove();
          render();
          return;
        }

        const customer = customers.find(item => normalizePhone(item.phone) === phone);
        if (!customer) return alert('رقم الهاتف غير مسجل');
        if (customer.password_hash && customer.password_hash !== passwordHash) return alert('كلمة المرور غير صحيحة');

        currentUser = 'customer';
        admin = false;
        currentCustomer = customer;
        favoriteIds = customer.favorite_ids || [];
      }

      localStorage.setItem('talabati-current-customer', JSON.stringify(currentCustomer));
      cart = JSON.parse(localStorage.getItem(`talabati-cart-${phone}`) || '[]');
      m.remove();
      render();
    };
  }
}

function showMessagePreview({ title, description, recipient, message, items = [], date }) {
  const modal = document.createElement('div');
  modal.className = 'modal message-preview-modal';
  modal.innerHTML = `
    <div class="dialog message-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="messagePreviewTitle">
      <div class="message-preview-status"><span aria-hidden="true">✓</span> تمت العملية بنجاح</div>
      <h2 id="messagePreviewTitle">${esc(title)}</h2>
      <p class="message-preview-description">${esc(description)}</p>
      <div class="message-recipient"><span>المستلم</span><b>${esc(recipient || 'غير محدد')}</b></div>
      <label class="message-preview-field">
        نص الرسالة
        <textarea id="messagePreviewText" readonly>${esc(message)}</textarea>
      </label>
      ${items.length ? `
        <div class="message-products">
          <b>صور المنتجات المرفقة</b>
          <div class="message-product-list">
            ${items.map(item => `
              <article class="message-product-item">
                ${item.image_url
                  ? `<img src="${esc(item.image_url)}" alt="${esc(item.name)}">`
                  : '<span class="message-product-placeholder" aria-hidden="true">▦</span>'}
                <div>
                  <strong>${esc(item.name)}</strong>
                  <small>الكمية: ${item.quantity} · ${money(item.price * item.quantity)}</small>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      ` : ''}
      <div class="actions message-preview-actions">
        <button type="button" id="sendWhatsApp">إرسال عبر واتساب</button>
        <button type="button" class="secondary" id="createPdf">إنشاء فاتورة PDF</button>
        <button type="button" class="secondary" id="closeMessagePreview">إغلاق</button>
      </div>
      <small class="muted">الإرسال المباشر يرسل نص الطلب، أو يمكنك إنشاء فاتورة PDF منسقة بالصور.</small>
    </div>
  `;
  document.body.append(modal);

  modal.querySelector('#closeMessagePreview').onclick = () => modal.remove();
  modal.querySelector('#sendWhatsApp').onclick = () => {
    const phone = managerNumber();
    if (!phone) {
      alert('أضف رقم واتساب المدير من إعدادات المتجر أولاً.');
      return;
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  };
  modal.querySelector('#createPdf').onclick = () => openPdfInvoice({ title, message, items, date });
  modal.onclick = event => { if (event.target === modal) modal.remove(); };
}

async function openPdfInvoice({ title, message, items, date, showTotal = true }) {
  const localProductImages = {
    p1001: '/products/phone.jpg', p1002: '/products/iphone.jpg', p1003: '/products/tv.jpg',
    p1004: '/products/laptop.jpg', p1005: '/products/xiaomi.jpg', p1006: '/products/headphones.jpg'
  };
  const pdfWindow = window.open('about:blank', '_blank');
  if (!pdfWindow) return alert('اسمح بفتح النوافذ المنبثقة لفتح ملف PDF.');

  const invoice = document.createElement('section');
  invoice.dir = 'rtl';
  invoice.style.cssText = 'position:fixed;left:-10000px;top:0;width:1120px;padding:26px;background:#fff;color:#20352a;font-family:Tajawal,Cairo,Arial,sans-serif;z-index:-1;box-sizing:border-box;';
  const customerLines = message
    .split(/\n\s*\n/)[0]
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('ملاحظات:') && !line.startsWith('طلب جديد'));
  invoice.innerHTML = `
    <header style="height:92px;display:flex;align-items:center;justify-content:space-between;padding:14px 22px;border-radius:14px;background:#19784d;color:#fff;">
      <img src="${esc(settings.logo_url || '/icon.svg')}" style="width:64px;height:64px;object-fit:contain;border-radius:12px;background:#fff" onerror="this.src='/icon.svg'">
      <div style="text-align:right"><h1 style="margin:0;font-size:32px">${esc(settings.store_name || title)}</h1><small style="display:block;margin-top:4px;font-size:16px">التاريخ: ${esc(date || new Date().toLocaleString('ar'))}</small></div>
    </header>
    <h2 style="margin:12px 0 7px;color:#12643e;font-size:24px">${esc(title)}</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;padding:8px 16px;border:1px solid #dce6df;border-radius:12px;background:#f7faf7;font-size:18px;line-height:1.45">
      ${customerLines.map(line => `<span>${esc(line)}</span>`).join('')}
    </div>
    <section style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:10px">
      ${items.map(item => `<article style="height:150px;display:flex;align-items:center;gap:12px;padding:10px;border-radius:12px;background:#e5f2e9;overflow:hidden">
        <img src="${esc(localProductImages[item.id] || item.image_url || '/icon.svg')}" style="width:118px;height:118px;flex:0 0 118px;object-fit:cover;border-radius:10px;background:#fff" onerror="this.src='/icon.svg'">
        <div style="display:grid;gap:5px;font-size:16px;min-width:0"><strong style="font-size:18px">${esc(item.name)}</strong><span>الكمية: ${item.quantity}</span><b>${money(item.price * item.quantity)}</b></div>
      </article>`).join('')}
    </section>
    ${showTotal ? `<div style="margin-top:16px;padding-top:10px;border-top:2px solid #19784d;font-size:22px;font-weight:800">الإجمالي: ${money(items.reduce((sum, item) => sum + item.price * item.quantity, 0))}</div>` : ''}
  `;
  document.body.append(invoice);

  const images = [...invoice.querySelectorAll('img')];
  await Promise.all(images.map(image => image.complete
    ? Promise.resolve()
    : new Promise(resolve => { image.onload = resolve; image.onerror = resolve; })));

  html2canvas(invoice, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
    .then(canvas => {
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pageWidth = 297;
      const pageHeight = 210;
      const margin = 8;
      const contentWidth = pageWidth - margin * 2;
      const contentHeight = pageHeight - margin * 2;
      const pagePixelHeight = Math.floor(canvas.width * contentHeight / contentWidth);
      let offset = 0;
      let pageIndex = 0;
      while (offset < canvas.height) {
        if (pageIndex > 0) pdf.addPage();
        const sliceHeight = Math.min(pagePixelHeight, canvas.height - offset);
        const slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = sliceHeight;
        slice.getContext('2d').drawImage(canvas, 0, offset, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
        const renderedHeight = sliceHeight / canvas.width * contentWidth;
        pdf.addImage(slice.toDataURL('image/jpeg', 0.95), 'JPEG', margin, margin, contentWidth, renderedHeight);
        offset += sliceHeight;
        pageIndex++;
      }
      const blobUrl = URL.createObjectURL(pdf.output('blob'));
      pdfWindow.location.href = blobUrl;
      document.body.removeChild(invoice);
    })
    .catch(() => {
      document.body.removeChild(invoice);
      pdfWindow.close();
      alert('تعذر إنشاء ملف PDF. حاول مرة أخرى.');
    });
}

async function shareMessageWithImages({ title, message, items, logoUrl }) {
  const canvas = document.createElement('canvas');
  const width = 1200;
  const itemRows = Math.max(1, Math.ceil(items.length / 3));
  const height = 300 + itemRows * 190 + Math.min(900, message.split('\n').length * 34);
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.fillStyle = '#f7f8f2';
  context.fillRect(0, 0, width, height);
  context.direction = 'rtl';
  context.textAlign = 'right';
  context.fillStyle = '#19784d';
  context.fillRect(0, 0, width, 118);
  context.fillStyle = '#ffffff';
  context.font = '800 42px Tajawal, Arial';
  context.fillText(title, width - 55, 72);
  const logo = await loadCanvasImage(logoUrl || '/icon.svg');
  if (logo) {
    context.save();
    context.beginPath();
    context.roundRect(45, 20, 78, 78, 16);
    context.clip();
    context.drawImage(logo, 45, 20, 78, 78);
    context.restore();
  } else {
    context.fillStyle = '#ffffff';
    context.font = '800 42px Tajawal, Arial';
    context.textAlign = 'left';
    context.fillText(String(settings.store_name || 'ط').slice(0, 1), 72, 75);
    context.textAlign = 'right';
  }
  context.fillStyle = '#20352a';
  context.font = '28px Tajawal, Arial';

  const lines = message.split('\n').slice(0, 24);
  lines.forEach((line, index) => context.fillText(line, width - 55, 175 + index * 34));

  const imageStartY = 205 + lines.length * 34;
  const cardWidth = 350;
  const cardHeight = 160;
  const gap = 22;
  const localProductImages = {
    p1001: '/products/phone.jpg',
    p1002: '/products/iphone.jpg',
    p1003: '/products/tv.jpg',
    p1004: '/products/laptop.jpg',
    p1005: '/products/xiaomi.jpg',
    p1006: '/products/headphones.jpg'
  };
  const images = await Promise.all(items.map(item =>
    loadCanvasImage(localProductImages[item.id], item.image_url)
  ));

  items.forEach((item, index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    const x = width - 55 - cardWidth - column * (cardWidth + gap);
    const y = imageStartY + row * (cardHeight + gap);
    context.fillStyle = '#ffffff';
    context.roundRect(x, y, cardWidth, cardHeight, 18);
    context.fill();
    context.fillStyle = '#e5f2e9';
    context.roundRect(x + cardWidth - 135, y + 15, 115, 115, 14);
    context.fill();
    if (images[index]) {
      context.save();
      context.beginPath();
      context.roundRect(x + cardWidth - 135, y + 15, 115, 115, 14);
      context.clip();
      context.drawImage(images[index], x + cardWidth - 135, y + 15, 115, 115);
      context.restore();
    } else {
      context.fillStyle = '#19784d';
      context.font = '800 22px Tajawal, Arial';
      context.textAlign = 'center';
      context.fillText('صورة المنتج', x + cardWidth - 77, y + 80);
      context.textAlign = 'right';
    }
    context.fillStyle = '#20352a';
    context.font = '800 23px Tajawal, Arial';
    context.fillText(String(item.name).slice(0, 17), x + cardWidth - 155, y + 57);
    context.fillStyle = '#75877b';
    context.font = '20px Tajawal, Arial';
    context.fillText(`الكمية: ${item.quantity}`, x + cardWidth - 155, y + 93);
    context.fillText(`${item.price * item.quantity} ${settings.currency}`, x + cardWidth - 155, y + 123);
  });

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('تعذر تجهيز صورة الرسالة');
  const file = new File([blob], 'talabati-order.png', { type: 'image/png' });

  if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
    await navigator.share({ title, text: message, files: [file] });
    return;
  }

  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = 'talabati-order.png';
  link.click();
  URL.revokeObjectURL(downloadUrl);
  const phone = managerNumber();
  if (phone) window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  alert('تم تنزيل صورة الرسالة. أرفقها في محادثة واتساب المدير المفتوحة.');
}

function loadCanvasImage(url, fallbackUrl) {
  if (!url && !fallbackUrl) return Promise.resolve(null);

  const sources = [
    url,
    fallbackUrl,
    fallbackUrl ? `https://images.weserv.nl/?url=${encodeURIComponent(fallbackUrl)}` : null
  ].filter(Boolean).filter((source, index, list) => list.indexOf(source) === index);

  return new Promise(resolve => {
    const trySource = index => {
      if (index >= sources.length) return resolve(null);
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.referrerPolicy = 'no-referrer';
      image.onload = () => resolve(image);
      image.onerror = () => trySource(index + 1);
      image.src = sources[index];
    };
    trySource(0);
  });
}

async function checkout(formData) {
  if (!cart.length) return alert('السلة فارغة');

  const full_name = String(formData.get('full_name') || '').trim();
  const phone = normalizePhone(formData.get('phone'));
  const region = String(formData.get('region') || '').trim();
  const address_text = String(formData.get('address_text') || '').trim();
  const notes = String(formData.get('notes') || '').trim();

  if (!/^\d{10}$/.test(normalizePhone(phone))) {
    throw new Error('رقم الهاتف يجب أن يتكون من 10 خانات');
  }

  const order = {
    id: crypto.randomUUID(),
    customer_name: full_name,
    customer_phone: phone,
    region,
    address_text,
    notes,
    latitude: null,
    longitude: null,
    total: total(),
    status: 'جديد',
    items: cart.map(x => ({ ...x })),
    created_at: new Date().toISOString()
  };

  if (supabase) {
    throw new Error('إتمام الطلب السحابي يحتاج إعداد وظيفة خادم آمنة.');
  }

  await put('orders', order);

  let customer = customers.find(c => c.phone === phone) || {
    id: crypto.randomUUID(),
    phone
  };

  customer.full_name = full_name;
  customer.address_text = `${region} - ${address_text}`;

  await put('customers', customer);

  cart = [];
  refreshCart();

  const msg = formatOrderMessage(order);

  await load();
  showMessagePreview({
    title: settings.store_name || 'اسم المتجر',
    description: 'تم حفظ الطلب وتجهيز الرسالة مع صور المنتجات.',
    recipient: managerNumber() || 'لم يتم تحديد رقم المدير',
    message: msg,
    items: order.items,
    date: new Date(order.created_at).toLocaleString('ar')
  });
}

function formatOrderMessage(order) {
  return `
طلب جديد ${order.id}
التاريخ: ${new Date(order.created_at).toLocaleString('ar')}
الاسم: ${order.customer_name}
الهاتف: ${order.customer_phone}
المدينة / المنطقة: ${order.region}
العنوان: ${order.address_text}
ملاحظات: ${order.notes || 'لا توجد'}

${(order.items || []).map(item =>
  `${item.name} × ${item.quantity} = ${item.price * item.quantity}`
).join('\n')}

الإجمالي: ${order.total} ${settings.currency}
`;
}

function openOrderPdf(order) {
  openPdfInvoice({
    title: settings.store_name || 'فاتورة الطلب',
    message: formatOrderMessage(order),
    items: order.items || [],
    date: new Date(order.created_at).toLocaleString('ar')
  });
}

function adminView() {
  return `
    <div class="adminlayout">
      <nav class="sidenav">
        ${[
          ['overview', 'الرئيسية'],
          ['products', 'المنتجات'],
          ['categories', 'الأصناف'],
          ['orders', 'الطلبات'],
          ['customers', 'الزبائن'],
          ['offers', 'رسائل العروض'],
          ['settings', 'الإعدادات']
        ].map(([k, v]) => `
          <button
            data-section="${k}"
            class="${section === k ? 'selected' : ''}"
          >
            ${v}
          </button>
        `).join('')}
      </nav>

      <section class="adminpanel">
        ${adminSection()}
      </section>
    </div>
  `;
}

function orderRecords(rows) {
  return [...rows].sort((a, b) => {
    const needsEdit = item => item.status === 'يحتاج تعديل' ? 0 : 1;
    return needsEdit(a) - needsEdit(b) || new Date(b.created_at) - new Date(a.created_at);
  }).map(o => `
    <article class="record">
      <b>${esc(o.customer_name)}</b> · ${esc(o.customer_phone)}

      ${o.status === 'يحتاج تعديل' ? '<strong class="order-needs-edit">يحتاج تعديل</strong>' : ''}

      <p>
        ${new Date(o.created_at).toLocaleString('ar')}
        · ${money(o.total)}
      </p>

      <p>
        ${(o.items || []).map(i =>
          `${esc(i.name)} × ${i.quantity}`
        ).join('، ')}
      </p>

      <p>${o.region ? `${esc(o.region)} · ` : ''}${esc(o.address_text || 'العنوان غير محدد')}</p>
      ${o.notes ? `<p>ملاحظات: ${esc(o.notes)}</p>` : ''}

      <label>
        حالة الطلب
        <select data-status="${o.id}">
          ${['يحتاج تعديل', 'جديد', 'قيد التجهيز', 'جاهز', 'تم التسليم', 'ملغي'].map(st => `
            <option ${o.status === st ? 'selected' : ''}>${st}</option>
          `).join('')}
        </select>
      </label>
      <button type="button" class="secondary order-pdf-button" data-pdf-order="${esc(o.id)}">فتح PDF</button>
    </article>
  `).join('') || '<p class="muted">لا توجد طلبات.</p>';
}

function adminSection() {
  if (section === 'overview') {
    const newOrders = orders.filter(o => ['جديد', 'new'].includes(o.status));
    const preparingOrders = orders.filter(o => ['قيد التجهيز'].includes(o.status));
    const readyOrders = orders.filter(o => ['جاهز'].includes(o.status));
    const recentOrders = [...orders]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 4);

    return `
      <h2>لوحة المدير</h2>
      <p class="admin-welcome">نظرة سريعة على أداء المتجر والطلبات الحالية.</p>

      <div class="stats">
        <div>المنتجات<b>${products.length}</b></div>
        <div>الطلبات<b>${orders.length}</b></div>
        <div>الزبائن<b>${customers.length}</b></div>

        <div>
          طلبات جديدة
          <b>${orders.filter(o => ['جديد', 'new'].includes(o.status)).length}</b>
        </div>

        <div>
          إجمالي المبيعات المسلّمة
          <b>
            ${money(
              orders
                .filter(o => ['تم التسليم', 'delivered'].includes(o.status))
                .reduce((n, o) => n + Number(o.total || 0), 0)
            )}
          </b>
        </div>
      </div>

      <div class="admin-shortcuts">
        <button data-section-link="orders"><span>▣</span> متابعة الطلبات</button>
        <button data-section-link="products"><span>＋</span> إضافة منتج</button>
        <button data-section-link="settings"><span>⚙</span> إعدادات المتجر</button>
      </div>

      <section class="dashboard-section">
        <div class="dashboard-section-title"><h3>حالة الطلبات</h3><button class="text-action" data-section-link="orders">عرض الكل</button></div>
        <div class="order-status-summary">
          <div><span class="status-dot status-new"></span>جديدة<b>${newOrders.length}</b></div>
          <div><span class="status-dot status-preparing"></span>قيد التجهيز<b>${preparingOrders.length}</b></div>
          <div><span class="status-dot status-ready"></span>جاهزة<b>${readyOrders.length}</b></div>
        </div>
      </section>

      <section class="dashboard-section recent-orders-section">
        <div class="dashboard-section-title"><h3>أحدث الطلبات</h3><button class="text-action" data-section-link="orders">إدارة الطلبات</button></div>
        ${recentOrders.length ? orderRecords(recentOrders) : '<p class="empty-state">ستظهر الطلبات الجديدة هنا.</p>'}
      </section>

      <div class="actions backup-actions">
        <button id="exportBackup">تصدير نسخة احتياطية</button>

        <button type="button" class="secondary" id="importBackupBtn">
          استعادة نسخة احتياطية
        </button>

        <input
          id="importBackup"
          type="file"
          accept="application/json,.json"
          hidden
        >
      </div>

      <p class="muted">
        البيانات محفوظة محلياً في هذا المتصفح.
        صدّر نسخة احتياطية بشكل دوري.
      </p>
    `;
  }

  if (section === 'settings') {
    return `
      <h2>إعدادات الهوية</h2>

      <form id="settingsForm">
        <label>
          اسم المنيو
          <input name="store_name" value="${esc(settings.store_name)}" required>
        </label>

        <label>
          الوصف
          <input name="description" value="${esc(settings.description || '')}">
        </label>

        <label>
          شعار المنيو
          <input type="file" name="logo_url_file" accept="image/*">

          <small class="muted">اختر صورة من جهازك</small>

          ${settings.logo_url
            ? `<img class="upload-preview" src="${esc(settings.logo_url)}">`
            : ''}

          <label class="check">
            <input type="checkbox" name="logo_url_remove">
            إزالة الشعار
          </label>
        </label>

        <label>
          الصورة الرئيسية
          <input type="file" name="cover_url_file" accept="image/*">

          <small class="muted">اختر صورة الغلاف من جهازك</small>

          ${settings.cover_url
            ? `<img class="upload-preview cover-preview" src="${esc(settings.cover_url)}">`
            : ''}

          <label class="check">
            <input type="checkbox" name="cover_url_remove">
            إزالة الصورة
          </label>
        </label>

        <label>
          نمط الألوان

          <select name="theme">
            ${[
              ['green', 'الأخضر مع الأبيض'],
              ['blue', 'الأزرق مع الرمادي'],
              ['brown', 'الأبيض مع البني'],
              ['gold', 'الأسود مع الذهبي'],
              ['pink', 'الزهري مع الفوشيا']
            ].map(([v, n]) => `
              <option value="${v}" ${settings.theme === v ? 'selected' : ''}>
                ${n}
              </option>
            `).join('')}
          </select>
        </label>

        <label>
          العملة
          <input name="currency" value="${esc(settings.currency || 'ل.س')}">
        </label>

        <label>
          رقم واتساب المدير
          <input name="manager_whatsapp" type="tel" inputmode="tel" value="${esc(settings.manager_whatsapp || '')}" placeholder="9639xxxxxxxx">
          <small class="muted">أدخل الرقم مع رمز الدولة، من دون علامة +.</small>
        </label>

        <h3 class="settings-subheading">بيانات التواصل في أسفل المتجر</h3>

        <label>
          رقم التواصل
          <input name="contact_phone" type="tel" value="${esc(settings.contact_phone || '')}" placeholder="رقم الهاتف الظاهر للزبائن">
        </label>

        <label>
          العنوان
          <input name="contact_address" value="${esc(settings.contact_address || '')}" placeholder="المدينة أو العنوان">
        </label>

        <label>
          البريد الإلكتروني
          <input name="contact_email" type="email" value="${esc(settings.contact_email || '')}" placeholder="name@example.com">
        </label>

        <button>حفظ الإعدادات</button>
      </form>
    `;
  }

  if (section === 'products') {
    const edit = products.find(p => p.id === editingProductId);

    return `
      <h2>إدارة المنتجات</h2>

      <form id="productForm">
        <input type="hidden" name="id" value="${edit?.id || ''}">

        <label>
          اسم المنتج
          <input name="name" value="${esc(edit?.name || '')}" required>
        </label>

        <label>
          الوصف
          <input name="description" value="${esc(edit?.description || '')}">
        </label>

        <label>
          الصنف
          <select name="category_id">
            ${categories.map(c => `
              <option
                value="${c.id}"
                ${edit?.category_id === c.id ? 'selected' : ''}
              >
                ${esc(c.name)}
              </option>
            `).join('')}
          </select>
        </label>

        <label>
          السعر
          <input
            name="price"
            type="number"
            min="0"
            value="${edit?.price ?? ''}"
            required
          >
        </label>

        <label>
          سعر العرض
          <input
            name="offer_price"
            type="number"
            min="0"
            value="${edit?.offer_price ?? ''}"
          >
        </label>

        <label>
          صور وفيديوهات المنتج
          <input type="file" name="media_files" accept="image/*,video/*" multiple>
          <small class="muted">يمكن إضافة عدة صور وفيديوهات. تُضغط الصور تلقائياً، والحد الأقصى للفيديو 8 ميغابايت.</small>
        </label>

        ${productMedia(edit).length ? `
          <div class="product-media-admin">
            ${productMedia(edit).map((item, index) => `
              <label class="media-admin-item">
                ${item.type === 'video'
                  ? `<video src="${esc(item.url)}#t=0.1" muted preload="metadata"></video>`
                  : `<img src="${esc(item.url)}" alt="">`}
                <span>${item.type === 'video' ? 'فيديو' : 'صورة'} ${index + 1}</span>
                <span class="check"><input type="checkbox" name="remove_media" value="${index}"> حذف</span>
              </label>
            `).join('')}
          </div>
        ` : ''}

        <label class="check">
          <input
            type="checkbox"
            name="is_offer"
            ${edit?.is_offer ? 'checked' : ''}
          >
          تمييز كعرض
        </label>

        <div class="actions">
          <button>${edit ? 'حفظ التعديلات' : 'إضافة المنتج'}</button>

          ${edit
            ? '<button type="button" class="secondary" id="cancelEdit">إلغاء التعديل</button>'
            : ''}
        </div>
      </form>

      <div class="list">
        ${products.map(p => `
          <div class="product-admin">
            ${p.image_url
              ? `<img src="${esc(p.image_url)}">`
              : '<span>🍽️</span>'}

            <div>
              <b>${esc(p.name)}</b>
              <small>${money(p.price)} ${p.is_offer ? '♥ عرض' : ''}</small>
            </div>

            <button class="tiny" data-edit-product="${p.id}">تعديل</button>

            <button class="tiny danger" data-delete-product="${p.id}">
              حذف
            </button>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (section === 'categories') {
    const edit = categories.find(category => category.id === editingCategoryId);

    return `
      <h2>الأصناف</h2>

      <form id="categoryForm">
        <input type="hidden" name="id" value="${edit?.id || ''}">
        <label>
          اسم الصنف
          <input name="name" value="${esc(edit?.name || '')}" required>
        </label>

        <label>
          صورة التصنيف
          <input type="file" name="image_url_file" accept="image/*">
          <small class="muted">اختر صورة توضح هذا التصنيف</small>
          ${edit?.image_url ? `<img class="upload-preview" src="${esc(edit.image_url)}" alt="معاينة صورة التصنيف">` : ''}
          ${edit?.image_url ? '<label class="check"><input type="checkbox" name="image_url_remove"> إزالة الصورة</label>' : ''}
        </label>

        <div class="actions">
          <button>${edit ? 'حفظ التصنيف' : 'إضافة تصنيف'}</button>
          ${edit ? '<button type="button" class="secondary" id="cancelCategoryEdit">إلغاء التعديل</button>' : ''}
        </div>
      </form>

      <div class="list">
        ${categories.map(c => `
          <div class="category-admin-row">
            ${c.image_url ? `<img src="${esc(c.image_url)}" alt="">` : '<span class="category-admin-placeholder">▦</span>'}
            <b>${esc(c.name)}</b>

            <button class="tiny" data-edit-category="${c.id}">تعديل</button>

            <button class="tiny danger" data-delete-category="${c.id}">
              حذف
            </button>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (section === 'orders') {
    return `
      <h2>الطلبات</h2>

      <div class="searchbar">
        <input
          id="orderSearch"
          type="search"
          placeholder="ابحث بالاسم أو رقم الهاتف..."
        >
        <select id="orderStatusFilter" aria-label="فلترة الطلبات حسب الحالة">
          <option value="all">كل الطلبات</option>
          <option value="يحتاج تعديل">يحتاج تعديل</option>
          <option value="جديد">جديد</option>
          <option value="قيد التجهيز">قيد التجهيز</option>
          <option value="جاهز">جاهز</option>
          <option value="تم التسليم">تم التسليم</option>
          <option value="ملغي">ملغي</option>
        </select>
      </div>

      <div id="orderList">
        ${orderRecords(orders)}
      </div>
    `;
  }

  if (section === 'customers') {
    return `
      <h2>الزبائن</h2>

      <table>
        <tr>
          <th>الاسم</th>
          <th>الهاتف</th>
          <th>الموقع</th>
        </tr>

        ${customers.map(c => `
          <tr>
            <td>${esc(c.full_name)}</td>
            <td>${esc(c.phone)}</td>
            <td>${esc(c.address_text || '—')}</td>
          </tr>
        `).join('')}
      </table>
    `;
  }

  return `
    <h2>رسالة جماعية للزبائن</h2>
    <p class="muted">اختر المنتجات، اكتب نص العرض، ثم حدد كل الزبائن أو زبائن محددين لإنشاء ملف PDF وإرسال النص لهم.</p>
    <form class="bulk-offer-form" id="bulkOfferForm">
      <label>
        نص العرض في بداية ملف PDF
        <textarea name="offer_intro" rows="3" required placeholder="عرض خاص لفترة محدودة...">${esc(bulkOfferDraft?.intro || '')}</textarea>
      </label>
      <section class="bulk-offer-section">
        <h3>منتجات العرض والأسعار</h3>
        <div class="bulk-product-list">
          ${products.map(product => `
            <div class="bulk-product-row">
              <input class="bulk-offer-product-check" type="checkbox" data-bulk-product="${esc(product.id)}" ${bulkOfferDraft?.items?.some(item => item.id === product.id) ? 'checked' : ''}>
              ${product.image_url ? `<img src="${esc(product.image_url)}" alt="">` : '<span class="bulk-product-placeholder">▦</span>'}
              <span class="bulk-product-name">${esc(product.name)}</span>
              <span class="bulk-old-price">السعر القديم: ${money(product.price)}</span>
              <label class="bulk-new-price">السعر الجديد<input type="number" min="0" step="any" name="offer_price_${esc(product.id)}" value="${bulkOfferDraft?.items?.find(item => item.id === product.id)?.price ?? product.offer_price ?? product.price}" disabled></label>
            </div>
          `).join('')}
        </div>
      </section>
      <section class="bulk-offer-section">
        <h3>الزبائن المستهدفون</h3>
        <label class="bulk-select-all"><input type="checkbox" id="bulkAllCustomers" checked> إرسال إلى جميع الزبائن</label>
        <div class="bulk-customer-list">
          ${customers.map(customer => `
            <label><input type="checkbox" data-bulk-customer="${esc(customer.id)}" disabled> ${esc(customer.full_name || 'زبون')} · ${esc(customer.phone)}</label>
          `).join('') || '<span class="muted">لا يوجد زبائن مسجلون بعد.</span>'}
        </div>
      </section>
      <div class="actions">
        <button type="button" id="generateBulkOfferPdf">إنشاء PDF للعرض</button>
        <button type="button" class="secondary" id="sendBulkOffer">إرسال للزبائن المحددين</button>
      </div>
      <small class="muted">سيتم فتح محادثات واتساب للزبائن المحددين فقط. إرفاق PDF تلقائياً يحتاج WhatsApp Business API.</small>
    </form>
  `;
}

function bindAdmin() {
  document.querySelectorAll('[data-section]').forEach(b => {
    b.onclick = () => {
      section = b.dataset.section;
      render();
    };
  });

  document.querySelectorAll('[data-section-link]').forEach(button => {
    button.onclick = () => {
      section = button.dataset.sectionLink;
      render();
    };
  });

  const sf = document.querySelector('#settingsForm');

  if (sf) {
    sf.onsubmit = async e => {
      e.preventDefault();

      const f = Object.fromEntries(new FormData(sf));

      f.logo_url = await imageFromForm(
        sf,
        'logo_url',
        settings.logo_url || ''
      );

      f.cover_url = await imageFromForm(
        sf,
        'cover_url',
        settings.cover_url || ''
      );

      delete f.logo_url_file;
      delete f.cover_url_file;
      delete f.logo_url_remove;
      delete f.cover_url_remove;

      settings = { ...settings, ...f };

      if (supabase) {
        const { error } = await supabase
          .from('store_settings')
          .upsert({ ...settings, id: true });

        if (error) return alert(error.message);
      } else {
        await put('meta', { id: 'settings', ...settings });
      }

      await load();

      admin = true;
      section = 'settings';

      render();

      alert('تم حفظ الإعدادات');
    };
  }

  const pf = document.querySelector('#productForm');

  if (pf) {
    pf.onsubmit = async e => {
      e.preventDefault();

      try {
        const f = new FormData(pf);
        const id = f.get('id');
        const old = products.find(x => x.id === id);

        const media = await mediaFromForm(pf, old);
        const p = {
          id: id || crypto.randomUUID(),
          name: f.get('name'),
          description: f.get('description'),
          category_id: f.get('category_id'),
          price: Number(f.get('price')),
          offer_price: f.get('offer_price')
            ? Number(f.get('offer_price'))
            : null,
          image_url: media.find(item => item.type === 'image')?.url || '',
          media,
          is_offer: f.get('is_offer') === 'on'
        };

        if (supabase) {
          const { error } = await supabase.from('products').upsert(p);

          if (error) return alert(error.message);
        } else {
          await put('products', p);
        }

        editingProductId = null;

        await load();

        admin = true;
        section = 'products';

        render();
      } catch (err) {
        alert(err.message || 'تعذر حفظ المنتج');
      }
    };
  }

  document.querySelector('#cancelEdit')?.addEventListener('click', () => {
    editingProductId = null;
    render();
  });

  document.querySelectorAll('[data-edit-product]').forEach(b => {
    b.onclick = () => {
      editingProductId = b.dataset.editProduct;
      render();
    };
  });

  const cf = document.querySelector('#categoryForm');

  if (cf) {
    cf.onsubmit = async e => {
      e.preventDefault();

      try {
        const formData = new FormData(cf);
        const id = formData.get('id');
        const old = categories.find(category => category.id === id);
        const c = {
          id: id || crypto.randomUUID(),
          name: formData.get('name'),
          image_url: await imageFromForm(cf, 'image_url', old?.image_url || '')
        };

        if (supabase) {
          const { error } = await supabase.from('categories').upsert(c);

          if (error) return alert(error.message);
        } else {
          await put('categories', c);
        }

        editingCategoryId = null;
        await load();

        admin = true;
        section = 'categories';

        render();
      } catch (error) {
        alert(error.message || 'تعذر حفظ التصنيف');
      }
    };
  }

  document.querySelector('#cancelCategoryEdit')?.addEventListener('click', () => {
    editingCategoryId = null;
    render();
  });

  document.querySelectorAll('[data-delete-product]').forEach(b => {
    b.onclick = async () => {
      if (!confirm('حذف المنتج؟')) return;

      if (supabase) {
        await supabase
          .from('products')
          .delete()
          .eq('id', b.dataset.deleteProduct);
      } else {
        await del('products', b.dataset.deleteProduct);
      }

      await load();

      admin = true;
      section = 'products';

      render();
    };
  });

  document.querySelectorAll('[data-edit-category]').forEach(b => {
    b.onclick = () => {
      editingCategoryId = b.dataset.editCategory;
      render();
    };
  });

  document.querySelectorAll('[data-delete-category]').forEach(b => {
    b.onclick = async () => {
      if (!confirm('حذف الصنف؟')) return;

      await del('categories', b.dataset.deleteCategory);

      await load();

      admin = true;
      section = 'categories';

      render();
    };
  });

  const os = document.querySelector('#orderSearch');
  const orderStatusFilter = document.querySelector('#orderStatusFilter');
  const bindOrderRows = () => {
    document.querySelectorAll('[data-status]').forEach(sel => {
      sel.onchange = async () => {
        const order = orders.find(item => item.id === sel.dataset.status);
        if (!order) return;
        order.status = sel.value;
        await put('orders', order);
        orders = await all('orders');
        render();
      };
    });
    document.querySelectorAll('[data-pdf-order]').forEach(button => {
      button.onclick = () => {
        const order = orders.find(item => item.id === button.dataset.pdfOrder);
        if (order) openOrderPdf(order);
      };
    });
  };
  const renderFilteredOrders = () => {
    const query = os?.value.trim().toLocaleLowerCase('ar') || '';
    const status = orderStatusFilter?.value || 'all';
    const filtered = orders.filter(order =>
      (status === 'all' || order.status === status) &&
      `${order.customer_name} ${order.customer_phone}`.toLocaleLowerCase('ar').includes(query)
    );
    document.querySelector('#orderList').innerHTML = orderRecords(filtered);
    bindOrderRows();
  };
  os?.addEventListener('input', renderFilteredOrders);
  orderStatusFilter?.addEventListener('change', renderFilteredOrders);
  bindOrderRows();

  document.querySelector('#exportBackup')
    ?.addEventListener('click', exportBackup);

  document.querySelector('#importBackupBtn')
    ?.addEventListener('click', () => {
      document.querySelector('#importBackup').click();
    });

  document.querySelector('#importBackup')
    ?.addEventListener('change', importBackup);

  bindBulkOffer();
}

function bindBulkOffer() {
  const form = document.querySelector('#bulkOfferForm');
  if (!form) return;

  const allCustomers = form.querySelector('#bulkAllCustomers');
  const customerChecks = [...form.querySelectorAll('[data-bulk-customer]')];
  const productChecks = [...form.querySelectorAll('[data-bulk-product]')];

  const updateCustomerSelection = () => {
    customerChecks.forEach(input => { input.disabled = allCustomers.checked; });
  };
  allCustomers.onchange = updateCustomerSelection;
  updateCustomerSelection();

  productChecks.forEach(check => {
    const priceInput = form.elements[`offer_price_${check.dataset.bulkProduct}`];
    check.onchange = () => { priceInput.disabled = !check.checked; };
    priceInput.disabled = !check.checked;
  });

  const collectDraft = () => {
    const intro = String(form.elements.offer_intro.value || '').trim();
    const selectedProducts = productChecks.filter(input => input.checked).map(input => {
      const product = products.find(item => item.id === input.dataset.bulkProduct);
      const price = Number(form.elements[`offer_price_${product.id}`].value);
      return { ...product, old_price: product.price, price, offer_price: price, quantity: 1 };
    }).filter(item => Number.isFinite(item.price) && item.price >= 0);
    const selectedCustomers = allCustomers.checked
      ? [...customers]
      : customerChecks.filter(input => input.checked).map(input => customers.find(customer => customer.id === input.dataset.bulkCustomer)).filter(Boolean);

    if (!intro) throw new Error('اكتب نص العرض أولاً');
    if (!selectedProducts.length) throw new Error('اختر منتجاً واحداً على الأقل');
    if (!selectedCustomers.length) throw new Error('اختر زبوناً واحداً على الأقل');
    return { intro, items: selectedProducts, customers: selectedCustomers };
  };

  document.querySelector('#generateBulkOfferPdf')?.addEventListener('click', () => {
    try {
      bulkOfferDraft = collectDraft();
      const message = formatBulkOfferMessage(bulkOfferDraft);
      openPdfInvoice({
        title: `عرض خاص - ${settings.store_name}`,
        message,
        items: bulkOfferDraft.items,
        date: new Date().toLocaleString('ar'),
        showTotal: false
      });
    } catch (error) {
      alert(error.message);
    }
  });

  document.querySelector('#sendBulkOffer')?.addEventListener('click', () => {
    try {
      bulkOfferDraft = collectDraft();
      const message = formatBulkOfferMessage(bulkOfferDraft);
      bulkOfferDraft.customers.forEach(customer => {
        const phone = String(customer.phone || '').replace(/\D/g, '').replace(/^00/, '');
        if (phone) window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
      });
      alert(`تم تجهيز الإرسال لـ ${bulkOfferDraft.customers.length} زبون محدد. سيحتاج كل رابط إلى تأكيد الإرسال من واتساب.`);
    } catch (error) {
      alert(error.message);
    }
  });
}

function formatBulkOfferMessage(draft) {
  return `${draft.intro}\n\n${draft.items.map(item =>
    `${item.name}\nالسعر القديم: ${item.old_price} ${settings.currency}\nسعر العرض: ${item.offer_price} ${settings.currency}`
  ).join('\n\n')}`;
}

async function exportBackup() {
  try {
    const payload = {
      app: 'talabati',
      version: 1,
      exported_at: new Date().toISOString(),
      settings,
      categories: await all('categories'),
      products: await all('products'),
      customers: await all('customers'),
      orders: await all('orders')
    };

    const blob = new Blob(
      [JSON.stringify(payload, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = `talabati-backup-${new Date().toISOString().slice(0, 10)}.json`;

    a.click();

    URL.revokeObjectURL(url);
  } catch (e) {
    alert('تعذر إنشاء النسخة الاحتياطية: ' + e.message);
  }
}

async function importBackup(e) {
  const file = e.target.files?.[0];

  if (!file) return;

  if (!confirm('سيتم استبدال بيانات التطبيق الحالية بمحتويات النسخة. هل تريد المتابعة؟')) {
    e.target.value = '';
    return;
  }

  try {
    const data = JSON.parse(await file.text());

    if (
      data.app !== 'talabati' ||
      !Array.isArray(data.categories) ||
      !Array.isArray(data.products) ||
      !Array.isArray(data.orders) ||
      !Array.isArray(data.customers)
    ) {
      throw new Error('ملف النسخة الاحتياطية غير صالح');
    }

    for (const store of ['categories', 'products', 'customers', 'orders']) {
      const tx = db.transaction(store, 'readwrite');

      tx.objectStore(store).clear();

      for (const row of data[store]) {
        tx.objectStore(store).put(row);
      }

      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    }

    if (data.settings) {
      settings = data.settings;
      await put('meta', { id: 'settings', ...settings });
    }

    alert('تمت استعادة النسخة الاحتياطية بنجاح');

    await load();

    currentUser = 'manager';
    admin = true;
    section = 'overview';

    render();
  } catch (err) {
    alert('فشلت الاستعادة: ' + err.message);
  } finally {
    e.target.value = '';
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

load().catch(e => {
  console.error(e);

  app.innerHTML = `
    <p>
      تعذر تشغيل قاعدة البيانات المحلية.
      استخدم متصفحاً يدعم IndexedDB.
    </p>
  `;
});
