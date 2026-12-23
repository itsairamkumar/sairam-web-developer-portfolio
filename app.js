(() => {
  'use strict';

  const STORAGE_KEY = 'sairam_studio_clients_v9';
  const WA_NUMBER = '917504541161';
  const baseConfig = window.SAIRAM_PORTFOLIO_CONFIG || { brand: {}, clients: [] };
  const brand = baseConfig.brand || {};
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals';

  const INITIAL_LIMIT = 4;
  let clients = loadClients();
  let activeCategory = clients.length > INITIAL_LIMIT ? 'Featured' : 'All';
  let activeRole = 'clients';
  let searchQuery = '';

  const ROLE_CONFIGS = {
    clients: {
      title: 'Web Apps Built to <span class="hl-underline">Ship Fast</span> &amp; Run at <span class="zero-chip mono">₹0</span> Hosting',
      note: 'Click any card to preview the live app right here.',
      sub: 'Try my live web apps, PWAs, and business websites right here on this page. No sign-ups needed, just click and explore.',
      heading: 'Featured Live Builds',
      kpis: [
        { value: `${clients.length}+`, label: 'Live Apps' },
        { value: '₹0/mo', label: 'Hosting Cost' },
        { value: 'Fast Load', label: 'On-Demand Preview' }
      ],
      filterCats: null
    },
    creators: {
      title: 'Ready-to-Use <span class="hl-underline">Digital Products</span> &amp; Templates',
      note: 'Browse ready-made kits and interactive templates.',
      sub: 'Save time instead of starting from a blank page. Check out practical templates, portfolios, and creator tools built to run for free.',
      heading: 'Creator Products &amp; Templates',
      kpis: [
        { value: '5+', label: 'Templates' },
        { value: 'PWAs & POS', label: 'Ready Builds' },
        { value: 'Simple', label: 'Setup' }
      ],
      filterCats: ['Creator & Media', 'Portfolio', 'Invitation']
    },
    recruiters: {
      title: 'Real-World <span class="hl-underline">Cloud &amp; DevOps</span> Projects',
      note: 'See how each app is built to stay fast, safe, and free to host.',
      sub: 'A direct look at how I build serverless web apps, keep hosting costs at zero, lock down security headers, and ship clean code.',
      heading: 'Engineering &amp; Architecture Work',
      kpis: [
        { value: '₹0/mo', label: 'Hosting Bill' },
        { value: 'CSP Strict', label: 'Security' },
        { value: 'Static Edge', label: 'Deployment' }
      ],
      filterCats: ['Healthcare', 'FoodTech', 'FinTech', 'SaaS & Tech', 'Corporate']
    }
  };

  const DEDICATED_PAGES = {
    'carebridge': { app: null, study: null, pills: ['Live App', 'PWA', 'Zero-Cost Stack'] },
    'cloud kitchen pos': { app: null, study: null, pills: ['Live App', 'Serverless', 'Zero-Cost Stack'] },
    'food2work': { app: null, study: null, pills: ['Live App', 'PWA', 'Zero-Cost Stack'] },
    'clearfx': { app: null, study: null, pills: ['Live App', 'FinTech', 'Zero-Cost Stack'] }
  };

  function getClientExtras(c) {
    const hay = `${c.clientName} ${c.projectTitle} ${c.liveUrl}`.toLowerCase();
    for (const key of Object.keys(DEDICATED_PAGES)) {
      if (hay.includes(key)) return DEDICATED_PAGES[key];
    }
    return { app: null, study: null, pills: ['Live App', 'Zero-Cost Stack'] };
  }
  let activeCurrency = 'INR';
  let activePlanDuration = '1m';
  let currentModalIndex = 0;
  let activeModalDevice = 'desktop';
  let activeHeroClientId = null;
  let heroVpObserved = false;
  let lastFocusedEl = null;

  // --- Security & Data Helpers ---
  function sanitizeUrl(raw, fallback = '') {
    const val = String(raw ?? '').trim();
    if (!val) return fallback;
    try {
      const base = /^https?:/i.test(window.location.protocol)
        ? window.location.href
        : 'https://itsairamkumar.github.io/';
      const parsed = new URL(val, base);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (_) { /* invalid URL */ }
    return fallback;
  }

  function sanitizeColor(raw, fallback = '#3B5BDB') {
    const val = String(raw ?? '').trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(val) ? val : fallback;
  }

  function normalizeClient(c, idx = 0) {
    if (!c || typeof c !== 'object') return null;
    const safeLive = sanitizeUrl(c.liveUrl);
    const safePrev = sanitizeUrl(c.previewSrc, safeLive);
    if (!safeLive && !safePrev) return null;
    const clientName = String(c.clientName ?? '').trim();
    if (!clientName) return null;
    return {
      ...c,
      id: String(c.id || `client-${idx + 1}`).trim(),
      clientName,
      projectTitle: String(c.projectTitle || clientName).trim(),
      category: String(c.category || 'Corporate').trim(),
      year: String(c.year || '2026').trim(),
      liveUrl: safeLive || safePrev,
      previewSrc: safePrev || safeLive,
      accent: sanitizeColor(c.accent),
      tagline: String(c.tagline || '').trim(),
      deliverables: Array.isArray(c.deliverables) ? c.deliverables.map((d) => String(d)) : [],
      metrics: Array.isArray(c.metrics) ? c.metrics : []
    };
  }

  function getBaseClientsSignature() {
    const defaults = Array.isArray(baseConfig.clients) ? baseConfig.clients : [];
    return defaults.map((c) => `${c?.id || ''}:${c?.category || ''}`).join('|');
  }

  function loadClients() {
    const baseSig = getBaseClientsSignature();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && !Array.isArray(parsed) && parsed.baseSignature === baseSig && Array.isArray(parsed.clients)) {
          const valid = parsed.clients.map(normalizeClient).filter(Boolean);
          if (valid.length > 0) return valid;
        }
      }
    } catch (_) { /* ignore storage errors */ }
    const defaults = Array.isArray(baseConfig.clients) ? baseConfig.clients : [];
    return JSON.parse(JSON.stringify(defaults)).map(normalizeClient).filter(Boolean);
  }

  function saveClients() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        baseSignature: getBaseClientsSignature(),
        clients
      }));
    } catch (_) { /* ignore quota errors */ }
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function waLink(message) {
    const cleanNum = String(brand.whatsappNumber || WA_NUMBER).replace(/\D/g, '') || WA_NUMBER;
    return `https://wa.me/${cleanNum}?text=${encodeURIComponent(message)}`;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
  }

  // --- Scroll Ribbon, Sticky Nav & Reveals ---
  function initScrollAndReveals() {
    const ribbon = document.getElementById('scrollRibbon');
    const navbar = document.getElementById('navbar');

    window.addEventListener('scroll', () => {
      const top = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (ribbon && max > 0) ribbon.style.transform = `scaleX(${Math.min(1, top / max).toFixed(4)})`;
      if (navbar) navbar.classList.toggle('scrolled', top > 20);
    }, { passive: true });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08 });

    document.querySelectorAll('.reveal').forEach((el, idx) => {
      if (!reducedMotion) el.style.transitionDelay = `${Math.min((idx % 3) * 55, 110)}ms`;
      observer.observe(el);
    });
  }

  // --- Hero Live Count Sync ---
  function renderHeroStageSwitcher() {
    const countVal = document.getElementById('heroCountVal');
    if (countVal) countVal.textContent = `${clients.length}+`;
  }

  // --- Filters & Search ---
  function renderFilters() {
    const bar = document.getElementById('categoryFilters');
    if (!bar) return;
    const roleCfg = ROLE_CONFIGS[activeRole] || ROLE_CONFIGS.clients;
    const rolePool = roleCfg.filterCats
      ? clients.filter((c) => roleCfg.filterCats.includes(c.category))
      : clients;
    const pool = rolePool.length > 0 ? rolePool : clients;

    const categoryNames = [...new Set(pool.map((c) => c.category))];
    const cats = pool.length > INITIAL_LIMIT
      ? ['Featured', 'All', ...categoryNames]
      : ['All', ...categoryNames];
    if (!cats.includes(activeCategory)) {
      activeCategory = pool.length > INITIAL_LIMIT ? 'Featured' : 'All';
    }

    bar.innerHTML = cats.map((cat) => {
      const count = cat === 'Featured'
        ? Math.min(INITIAL_LIMIT, pool.length)
        : (cat === 'All' ? pool.length : pool.filter((c) => c.category === cat).length);
      return `<button type="button" class="filter-pill ${cat === activeCategory ? 'active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)} (${count})</button>`;
    }).join('');

    bar.onclick = (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      renderFilters();
      renderClientsGrid();
    };
  }

  function getFilteredClients() {
    const roleCfg = ROLE_CONFIGS[activeRole] || ROLE_CONFIGS.clients;
    const roleFiltered = roleCfg.filterCats
      ? clients.filter((c) => roleCfg.filterCats.includes(c.category))
      : clients;
    const pool = roleFiltered.length > 0 ? roleFiltered : clients;

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return pool.filter((c) => {
        const matchCat = (activeCategory === 'All' || activeCategory === 'Featured') || c.category === activeCategory;
        const hay = `${c.clientName} ${c.projectTitle} ${c.category} ${c.tagline} ${(c.deliverables || []).join(' ')}`.toLowerCase();
        return matchCat && hay.includes(q);
      });
    }
    if (activeCategory === 'Featured') {
      return pool.slice(0, INITIAL_LIMIT);
    }
    return pool.filter((c) => activeCategory === 'All' || c.category === activeCategory);
  }

  // --- Client Gallery Grid (Clean Bento Layout) ---
  function renderClientsGrid() {
    const grid = document.getElementById('clientsGrid');
    if (!grid) return;
    const list = getFilteredClients();

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="surface-card" style="grid-column:1 / -1; text-align:center; padding:36px;">
          <h3>No matching client websites found</h3>
          <p style="margin:6px 0 16px; color:var(--muted);">Try another filter or clear your search query.</p>
          <div><button type="button" class="btn-primary btn-sm" id="clearFiltersBtn">Show All Projects</button></div>
        </div>
      `;
      document.getElementById('clearFiltersBtn').onclick = () => {
        activeCategory = 'All';
        searchQuery = '';
        document.getElementById('clientSearch').value = '';
        renderFilters();
        renderClientsGrid();
      };
      return;
    }

    const bentoPattern = ['bento-wide', 'bento-narrow', 'bento-narrow', 'bento-wide'];
    grid.innerHTML = list.map((c, idx) => {
      const extras = getClientExtras(c);
      const spanClass = (list.length >= 4 && activeCategory === 'Featured')
        ? bentoPattern[idx % bentoPattern.length]
        : (list.length === 1 ? 'bento-full' : '');
      const statusPillsHtml = extras.pills.map((p) => {
        if (p === 'Live App') return '<span class="status-badge-live">Live App</span>';
        if (p === 'PWA' || p === 'Serverless' || p === 'FinTech') return `<span class="status-badge-pwa">${escapeHtml(p)}</span>`;
        return `<span class="status-badge-zero">${escapeHtml(p)}</span>`;
      }).join('');
      const deepLink = extras.study || extras.app;
      const metricLabel = c.metrics?.[0]?.label || 'Architecture';
      const metricValue = c.metrics?.[0]?.value || 'Zero-Cost';
      return `
      <article class="bento-card ${spanClass}" data-id="${escapeHtml(c.id)}" style="animation-delay:${idx * 40}ms;">
        <div>
          <div class="bento-top-row">
            <div class="bento-badges">${statusPillsHtml}</div>
            <span class="bento-cat-label">${escapeHtml(c.category)}</span>
          </div>
          <h3>${escapeHtml(c.clientName)}</h3>
          <p class="bento-subtitle">${escapeHtml(c.projectTitle)}</p>
          <p class="bento-desc">${escapeHtml(c.tagline)}</p>
        </div>

        <div class="bento-footer">
          <div class="bento-metric">
            <small>${escapeHtml(metricLabel)}</small>
            <strong>${escapeHtml(metricValue)}</strong>
          </div>
          <div class="bento-actions">
            <button type="button" class="btn-gradient btn-sm" data-action="open-studio">1-Click Preview</button>
          </div>
        </div>
      </article>
    `;
    }).join('');
  }

  document.getElementById('clientsGrid')?.addEventListener('click', (e) => {
    const card = e.target.closest('.bento-card[data-id]');
    if (!card || e.target.closest('a')) return;
    openPreviewById(card.dataset.id, 'desktop');
  });

  // --- Full-Screen Multi-Device Studio Modal ---
  function setModalDevice(device = 'desktop') {
    activeModalDevice = device;
    document.querySelectorAll('.dev-btn').forEach((b) => b.classList.toggle('active', b.dataset.device === device));
    const frame = document.getElementById('deviceFrame');
    if (frame) frame.className = `device-frame ${device}`;
  }

  function openPreviewById(id, device = 'desktop') {
    const idx = clients.findIndex((c) => c.id === id);
    if (idx === -1) return;
    openPreviewAtIndex(idx, device);
  }

  function syncModalWhatsAppHref(c) {
    if (!c) return;
    const planSel = document.getElementById('drawerPlanSelect');
    const brandInp = document.getElementById('drawerBrandInput');
    const planVal = planSel?.value || 'Local Business Website';
    const customBrand = brandInp?.value.trim();
    const msg = customBrand
      ? `Hi Sairam, I want a site for "${customBrand}" similar to "${c.clientName}" (${c.category}) under the "${planVal}" plan.`
      : `Hi Sairam, I checked "${c.clientName}" (${c.category}) on your portfolio and want something similar under the "${planVal}" plan.`;
    const href = waLink(msg);
    const btn = document.getElementById('buildSimilarBtn');
    if (btn) btn.href = href;
  }

  function mountModalIframe(safeUrl, title) {
    const host = document.getElementById('modalIframeHost');
    if (!host) return;
    host.innerHTML = '';
    if (!safeUrl) return;
    const iframe = document.createElement('iframe');
    iframe.id = 'modalIframe';
    iframe.title = title || 'Client Website Full Live Preview';
    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    iframe.setAttribute('sandbox', IFRAME_SANDBOX);
    iframe.setAttribute('allow', 'camera; geolocation');
    iframe.src = safeUrl;
    host.appendChild(iframe);
  }

  function unmountModalIframe() {
    const host = document.getElementById('modalIframeHost');
    if (host) host.innerHTML = '';
  }

  function openPreviewAtIndex(idx, device = 'desktop') {
    if (clients.length === 0) {
      showToast('No client entries available to preview.');
      return;
    }
    currentModalIndex = (idx + clients.length) % clients.length;
    const c = clients[currentModalIndex];
    const modal = document.getElementById('previewModal');
    const guard = document.getElementById('externalGuard');

    setModalDevice(device);
    document.getElementById('modalClientName').textContent = c.clientName;
    document.getElementById('modalClientCat').textContent = `${c.category} - ${c.year || '2026'}`;
    const urlTextEl = document.getElementById('modalUrlText');
    if (urlTextEl) urlTextEl.textContent = `Sairam Studio Live Preview - ${c.clientName} (${c.category})`;

    const cmsModal = document.getElementById('cmsModal');
    if (cmsModal?.classList.contains('open')) {
      cmsModal.classList.remove('open');
      cmsModal.setAttribute('aria-hidden', 'true');
    }

    const planSel = document.getElementById('drawerPlanSelect');
    if (planSel) {
      if (c.category === 'Invitation' || c.category === 'Portfolio') planSel.selectedIndex = 0;
      else if (['FoodTech', 'FinTech', 'SaaS & Tech', 'E-Commerce', 'Healthcare', 'Corporate'].includes(c.category)) planSel.selectedIndex = 2;
      else planSel.selectedIndex = 1;
    }
    syncModalWhatsAppHref(c);

    if (guard) guard.hidden = Boolean(c.isLocalDemo || c.iframeFriendly);

    const demoBar = document.getElementById('modalDemoBar');
    if (demoBar) {
      const da = c.demoAccess;
      if (da && (da.userId || da.password)) {
        demoBar.hidden = false;
        demoBar.innerHTML = `
          <strong>Demo Login:</strong>
          ${da.userId ? `<span class="demo-cred-pill"><span>ID:</span><code>${escapeHtml(da.userId)}</code><button type="button" class="copy-cred-btn" data-copy="${escapeHtml(da.userId)}" data-label="Demo User ID">Copy</button></span>` : ''}
          ${da.password ? `<span class="demo-cred-pill"><span>Pass:</span><code>${escapeHtml(da.password)}</code><button type="button" class="copy-cred-btn" data-copy="${escapeHtml(da.password)}" data-label="Demo Password">Copy</button></span>` : ''}
        `;
      } else {
        demoBar.hidden = true;
        demoBar.innerHTML = '';
      }
    }

    const safePreviewUrl = sanitizeUrl(c.previewSrc || c.liveUrl, '');
    const safeLiveUrl = sanitizeUrl(c.liveUrl || c.previewSrc, '');
    mountModalIframe(safePreviewUrl, `${c.clientName} Live Preview`);

    const openLiveBtn = document.getElementById('modalOpenLiveBtn');
    if (openLiveBtn) {
      openLiveBtn.href = safeLiveUrl || '#showcase';
      openLiveBtn.hidden = !safeLiveUrl;
    }

    const setElText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const setElHtml = (id, val) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };
    setElText('drawerCat', c.category);
    setElText('drawerTitle', c.projectTitle);
    setElText('drawerDesc', c.description || c.tagline);
    setElText('drawerChallenge', c.challenge || 'Build a fast, easy-to-use website that brings in real customer inquiries.');
    setElText('drawerSolution', c.solution || 'Designed and launched a responsive, Google SEO friendly web app.');
    setElHtml('drawerMetrics', (c.metrics || []).slice(0, 3).map((m) => `
      <div><strong>${escapeHtml(m.value)}</strong><span>${escapeHtml(m.label)}</span></div>
    `).join(''));
    setElHtml('drawerDeliverables', (c.deliverables || []).map((d) => `<span>${escapeHtml(d)}</span>`).join(''));
    const q = c.testimonial || { quote: 'Clean design and fast loading across phone and desktop.', author: c.clientName, role: 'Client' };
    setElHtml('drawerQuote', `"${escapeHtml(q.quote)}"<br><strong style="font-style:normal; font-size:11.5px; display:block; margin-top:6px;">- ${escapeHtml(q.author)}, ${escapeHtml(q.role)}</strong>`);

    if (!modal.classList.contains('open')) {
      lastFocusedEl = document.activeElement;
    }
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => document.getElementById('closeModalBtn')?.focus());
  }

  function closePreviewModal() {
    const modal = document.getElementById('previewModal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    unmountModalIframe();
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function initPreviewModalControls() {
    document.getElementById('closeModalBtn')?.addEventListener('click', closePreviewModal);
    document.getElementById('prevClientBtn')?.addEventListener('click', () => openPreviewAtIndex(currentModalIndex - 1, activeModalDevice));
    document.getElementById('nextClientBtn')?.addEventListener('click', () => openPreviewAtIndex(currentModalIndex + 1, activeModalDevice));
    document.getElementById('reloadFrameBtn')?.addEventListener('click', () => {
      const c = clients[currentModalIndex];
      if (c) mountModalIframe(sanitizeUrl(c.previewSrc || c.liveUrl, ''), `${c.clientName} Live Preview`);
      showToast('Live preview reloaded');
    });

    document.querySelectorAll('.dev-btn').forEach((btn) => {
      btn.addEventListener('click', () => setModalDevice(btn.dataset.device));
    });

    document.getElementById('drawerPlanSelect')?.addEventListener('change', () => syncModalWhatsAppHref(clients[currentModalIndex]));
    document.getElementById('drawerBrandInput')?.addEventListener('input', () => syncModalWhatsAppHref(clients[currentModalIndex]));

    document.getElementById('modalDemoBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.copy-cred-btn');
      if (!btn) return;
      const val = btn.dataset.copy || '';
      const label = btn.dataset.label || 'Credential';
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(val).then(() => showToast(`${label} copied!`)).catch(() => showToast(`${label}: ${val}`));
      } else {
        showToast(`${label}: ${val}`);
      }
    });

    document.getElementById('previewModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'previewModal') closePreviewModal();
    });
  }

  // --- Pricing Section (Interactive Validity Switch + Direct WhatsApp CTAs) ---
  const packages = [
    {
      name: "Invitation & Portfolio",
      desc: "Animated invites and portfolios with smooth slides.",
      durations: [
        { key: "1m", label: "1 Month", inr: "₹599", mrpInr: "₹3,599", saveInr: "Save ₹3,000 (83% Off)", usd: "$9", mrpUsd: "$49", saveUsd: "Save $40 (82% Off)" },
        { key: "1y", label: "1 Year", inr: "₹1,199", mrpInr: "₹3,599", saveInr: "Save ₹2,400 (67% Off)", usd: "$19", mrpUsd: "$49", saveUsd: "Save $30 (61% Off)" },
        { key: "life", label: "Lifetime", inr: "₹1,999", mrpInr: "₹3,599", saveInr: "Save ₹1,600 (44% Off)", usd: "$29", mrpUsd: "$49", saveUsd: "Save $20 (41% Off)" }
      ],
      items: [
        "Animated Sections & Smooth Image Slider",
        "Custom Share Link + RSVP / WhatsApp CTA",
        "1 Month, 1 Year & Lifetime Options"
      ]
    },
    {
      name: "Local Business Website",
      subtag: "ONE-TIME BUILD - 5-7 DAYS",
      inr: "₹14,999",
      mrpInr: "₹24,999",
      saveInr: "Save ₹10,000 (40% Off)",
      usd: "$199",
      mrpUsd: "$299",
      saveUsd: "Save $100 (33% Off)",
      unit: "/ project",
      featured: true,
      desc: "Clinics, gyms, cafes, salons and local brands.",
      items: [
        "Mobile-First Website + Google Maps",
        "Local Google SEO Schema & Meta Setup",
        "Direct WhatsApp Leads + Source Code"
      ]
    },
    {
      name: "Growth Brand & Custom App",
      subtag: "WEB APP + MOBILE - 10-14 DAYS",
      inr: "₹29,999+",
      mrpInr: "₹49,999",
      saveInr: "Save ₹20,000 (40% Off)",
      usd: "$449+",
      mrpUsd: "$699",
      saveUsd: "Save $250 (36% Off)",
      unit: "/ project",
      desc: "Growth sites, web apps, POS and mobile UI.",
      items: [
        "Custom Web Application & Mobile UI",
        "Interactive Booking, Cart & Calculators",
        "Fast PageSpeed QA, SEO & Ownership"
      ]
    }
  ];

  function renderPricing() {
    const grid = document.getElementById('pricingGrid');
    if (!grid) return;
    const isInr = activeCurrency === 'INR';

    grid.innerHTML = packages.map((p) => {
      const selDur = p.durations
        ? (p.durations.find((d) => d.key === activePlanDuration) || p.durations[0])
        : null;

      const amt = selDur ? (isInr ? selDur.inr : selDur.usd) : (isInr ? p.inr : p.usd);
      const mrp = selDur ? (isInr ? selDur.mrpInr : selDur.mrpUsd) : (isInr ? p.mrpInr : p.mrpUsd);
      const saveText = selDur ? (isInr ? selDur.saveInr : selDur.saveUsd) : (isInr ? p.saveInr : p.saveUsd);
      const unitLabel = selDur ? `/ ${selDur.label.toLowerCase()}` : (p.unit || '/ project');

      const headSlot = p.durations ? `
        <div class="duration-switch" role="group" aria-label="Select plan duration">
          ${p.durations.map((d) => `
            <button type="button" class="dur-btn ${d.key === selDur.key ? 'active' : ''}" data-dur="${escapeHtml(d.key)}">${escapeHtml(d.label)}</button>
          `).join('')}
        </div>
      ` : `<div class="price-subtag mono">${escapeHtml(p.subtag || 'ONE-TIME PROJECT')}</div>`;

      const msgLabel = selDur ? `${p.name} - ${selDur.label} (${amt})` : `${p.name} (${amt})`;
      const href = waLink(`Hi Sairam, I am interested in the "${msgLabel}" plan from your portfolio.`);

      return `
        <article class="price-card ${p.featured ? 'featured' : ''}">
          ${p.featured ? '<span class="pop-tag">POPULAR</span>' : ''}
          <h3>${escapeHtml(p.name)}</h3>
          ${headSlot}
          <div class="price-amount">
            <span>${escapeHtml(amt)}</span>
            ${mrp ? `<s class="price-mrp">${escapeHtml(mrp)}</s>` : ''}
            <small>${escapeHtml(unitLabel)}</small>
          </div>
          ${saveText ? `<div class="price-save-line">${escapeHtml(saveText)}</div>` : ''}
          <p class="price-desc">${escapeHtml(p.desc)}</p>
          <ul class="price-list">${p.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
          <a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="${p.featured ? 'btn-primary' : 'btn-outline'} btn-sm" style="margin-top:auto;">
            Book via WhatsApp
          </a>
        </article>
      `;
    }).join('');
  }

  // --- Instant Project Cost Estimator ---
  const estConfig = {
    invite: {
      name: 'Invitation / Portfolio',
      tierLabel: '2. Validity & Hosting Plan',
      tiers: [
        { key: '1m', label: '1 Month', inr: 599, mrpInr: 3599, usd: 9, mrpUsd: 49, time: '48 Hours - Animations + Image Slider' },
        { key: '1y', label: '1 Year', inr: 1199, mrpInr: 3599, usd: 19, mrpUsd: 49, time: '48 Hours - Priority Year Hosting' },
        { key: 'life', label: 'Lifetime', inr: 1999, mrpInr: 3599, usd: 29, mrpUsd: 49, time: '48-72 Hours - Full Ownership' }
      ]
    },
    local: {
      name: 'Local Business Website',
      tierLabel: '2. Business Website Scope',
      tiers: [
        { key: 'starter', label: 'Starter (3-5 Pages)', inr: 14999, mrpInr: 24999, usd: 199, mrpUsd: 299, time: '5-7 Days - Google Maps + WhatsApp' },
        { key: 'pro', label: 'Pro Local SEO (7 Pages)', inr: 19999, mrpInr: 29999, usd: 299, mrpUsd: 399, time: '7-10 Days - Full Local Schema' },
        { key: 'booking', label: 'Lead + Booking System', inr: 24999, mrpInr: 39999, usd: 399, mrpUsd: 549, time: '10 Days - Inquiry & Slot System' }
      ]
    },
    growth: {
      name: 'Growth / Custom App',
      tierLabel: '2. Application Complexity',
      tiers: [
        { key: 'brand', label: 'Growth Brand Site', inr: 29999, mrpInr: 49999, usd: 449, mrpUsd: 699, time: '10-14 Days - Fast Speed & SEO' },
        { key: 'webapp', label: 'Custom Web App + PWA', inr: 45000, mrpInr: 69999, usd: 699, mrpUsd: 999, time: '14-18 Days - Interactive Tools & Mobile QA' },
        { key: 'portal', label: 'Full-Stack ERP / POS', inr: 75000, mrpInr: 105000, usd: 1199, mrpUsd: 1599, time: '20-28 Days - Database + Admin Panel' }
      ]
    }
  };
  const estDomains = [
    { key: 'none', label: 'Free Subdomain', inr: 0, usd: 0, text: '' },
    { key: 'in', label: '.in Domain', inr: 1199, usd: 15, text: ' + .in Domain & Search Console' },
    { key: 'com', label: '.com Domain', inr: 1899, usd: 23, text: ' + .com Domain & Search Console' }
  ];
  let estType = 'invite';
  let estTierKey = '1m';
  let estDomainKey = 'none';

  function renderEstimator() {
    const typeWrap = document.getElementById('estTypePills');
    const tierWrap = document.getElementById('estTierPills');
    const domWrap = document.getElementById('estDomainPills');
    const tierLabel = document.getElementById('estTierLabel');
    const brkLabel = document.getElementById('estBreakdownLabel');
    const brkBase = document.getElementById('estBreakdownBase');
    const brkDom = document.getElementById('estBreakdownDom');
    const totalEl = document.getElementById('estTotalVal');
    const saveEl = document.getElementById('estSaveBadge');
    const metaEl = document.getElementById('estDeliveryMeta');
    const waBtn = document.getElementById('estBookWaBtn');
    if (!typeWrap || !tierWrap) return;

    const cfg = estConfig[estType] || estConfig.invite;
    if (!cfg.tiers.some((t) => t.key === estTierKey)) estTierKey = cfg.tiers[0].key;
    const tier = cfg.tiers.find((t) => t.key === estTierKey) || cfg.tiers[0];
    const dom = estDomains.find((d) => d.key === estDomainKey) || estDomains[0];

    typeWrap.querySelectorAll('.est-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.estType === estType);
    });
    if (tierLabel) tierLabel.textContent = cfg.tierLabel;
    tierWrap.innerHTML = cfg.tiers.map((t) => `
      <button type="button" class="est-pill ${t.key === tier.key ? 'active' : ''}" data-est-tier="${escapeHtml(t.key)}">${escapeHtml(t.label)}</button>
    `).join('');

    const isInr = activeCurrency === 'INR';
    if (domWrap) {
      domWrap.innerHTML = estDomains.map((d) => {
        const fee = isInr ? d.inr : d.usd;
        const labelText = fee === 0 ? d.label : `${d.label} (${isInr ? `+₹${fee.toLocaleString('en-IN')}/yr` : `+$${fee}/yr`})`;
        return `<button type="button" class="est-pill ${d.key === dom.key ? 'active' : ''}" data-est-dom="${escapeHtml(d.key)}">${escapeHtml(labelText)}</button>`;
      }).join('');
    }

    const baseAmt = isInr ? tier.inr : tier.usd;
    const addonAmt = isInr ? dom.inr : dom.usd;
    const total = baseAmt + addonAmt;
    const mrp = (isInr ? tier.mrpInr : tier.mrpUsd) + addonAmt;
    const save = Math.max(0, mrp - total);
    const pct = mrp > 0 ? Math.round((save / mrp) * 100) : 0;

    const fmtBase = isInr ? `₹${baseAmt.toLocaleString('en-IN')}` : `$${baseAmt.toLocaleString('en-US')}`;
    const fmtDom = addonAmt === 0 ? 'Free' : (isInr ? `+₹${addonAmt.toLocaleString('en-IN')}/yr` : `+$${addonAmt}/yr`);
    const formattedTotal = isInr ? `₹${total.toLocaleString('en-IN')}` : `$${total.toLocaleString('en-US')}`;
    const formattedSave = isInr ? `₹${save.toLocaleString('en-IN')}` : `$${save.toLocaleString('en-US')}`;

    if (brkLabel) brkLabel.textContent = `${cfg.name} (${tier.label})`;
    if (brkBase) brkBase.textContent = fmtBase;
    if (brkDom) brkDom.textContent = fmtDom;
    if (totalEl) totalEl.textContent = formattedTotal;
    if (saveEl) saveEl.textContent = `Save ${formattedSave} (${pct}%)`;
    if (metaEl) metaEl.textContent = `Delivery: ${tier.time}${dom.text}`;
    if (waBtn) {
      const domLabel = dom.key === 'none' ? 'Free Subdomain (Included)' : `${dom.label} (${isInr ? `+₹${addonAmt}/yr` : `+$${addonAmt}/yr`})`;
      const msg = `Hi Sairam, I calculated a quote on your portfolio:\n- Category: ${cfg.name}\n- Plan: ${tier.label}\n- Domain & Search Console: ${domLabel}\n- Estimated Total: ${formattedTotal}`;
      waBtn.href = waLink(msg);
    }
  }

  function initEstimator() {
    document.getElementById('estTypePills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-est-type]');
      if (!btn) return;
      estType = btn.dataset.estType;
      renderEstimator();
    });
    document.getElementById('estTierPills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-est-tier]');
      if (!btn) return;
      estTierKey = btn.dataset.estTier;
      renderEstimator();
    });
    document.getElementById('estDomainPills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-est-dom]');
      if (!btn) return;
      estDomainKey = btn.dataset.estDom;
      renderEstimator();
    });
    renderEstimator();
  }

  function initCurrencyToggle() {
    const toggle = document.getElementById('currencyToggle');
    if (toggle) {
      toggle.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        toggle.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeCurrency = btn.dataset.cur;
        renderPricing();
        renderEstimator();
      });
    }

    document.getElementById('pricingGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.dur-btn');
      if (!btn) return;
      activePlanDuration = btn.dataset.dur;
      renderPricing();
    });
  }

  // --- Testimonials & Inquiry Dropdown Sync ---
  function renderTestimonialsAndRefs() {
    const tGrid = document.getElementById('testimonialsGrid');
    if (tGrid) {
      const withQuotes = clients.filter((c) => c.testimonial && c.testimonial.quote).slice(0, 3);
      tGrid.innerHTML = withQuotes.map((c) => `
        <article class="testi-card">
          <blockquote>"${escapeHtml(c.testimonial.quote)}"</blockquote>
          <div class="testi-author">
            <strong>${escapeHtml(c.testimonial.author)}</strong>
            <span>${escapeHtml(c.testimonial.role)} - ${escapeHtml(c.category)}</span>
            <span class="testi-verified">Live Client Build - Google SEO</span>
          </div>
        </article>
      `).join('');
    }

    const select = document.getElementById('inqRef');
    if (select) {
      const current = select.value;
      const clientOpts = clients.map((c) => `<option value="Similar to: ${escapeHtml(c.clientName)} (${escapeHtml(c.category)})">Style: ${escapeHtml(c.clientName)} (${escapeHtml(c.category)})</option>`).join('');
      const pkgOpts = packages.map((p) => `<option value="Package: ${escapeHtml(p.name)}">Package: ${escapeHtml(p.name)}</option>`).join('');
      select.innerHTML = `<option value="Custom Bespoke Website">Custom Bespoke Website</option>${clientOpts}${pkgOpts}`;
      if ([...select.options].some((o) => o.value === current)) select.value = current;
    }
  }

  function initInquiryForm() {
    const form = document.getElementById('inquiryForm');
    const feedback = document.getElementById('formFeedback');

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('inqName').value.trim();
      const company = document.getElementById('inqCompany').value.trim();
      const contact = document.getElementById('inqContact').value.trim();
      const ref = document.getElementById('inqRef').value;
      const notes = document.getElementById('inqNotes').value.trim() || 'Looking for a Google SEO optimized client website.';
      const text = `Hi Sairam Studio,\n\nName: ${name}\nBusiness: ${company}\nContact: ${contact}\nInterest: ${ref}\nProject Brief: ${notes}`;
      window.open(waLink(text), '_blank', 'noopener,noreferrer');
      feedback.textContent = 'Opening WhatsApp directly to wa.me/917504541161 with your project brief!';
      showToast('Opening WhatsApp chat with Sairam...');
    });
  }

  // --- Hidden Owner Studio CMS Modal (Ctrl + Shift + M) ---
  function openCmsModal() {
    const previewModal = document.getElementById('previewModal');
    if (previewModal?.classList.contains('open')) {
      previewModal.classList.remove('open');
      previewModal.setAttribute('aria-hidden', 'true');
      unmountModalIframe();
    }
    renderCmsList();
    const modal = document.getElementById('cmsModal');
    if (!modal.classList.contains('open')) {
      lastFocusedEl = document.activeElement;
    }
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => document.getElementById('closeCmsBtn')?.focus());
  }

  function closeCmsModal() {
    const modal = document.getElementById('cmsModal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function renderCmsList() {
    const listEl = document.getElementById('cmsList');
    const countEl = document.getElementById('cmsCount');
    if (countEl) countEl.textContent = clients.length;
    if (!listEl) return;

    listEl.innerHTML = clients.map((c, idx) => `
      <div class="cms-item">
        <div>
          <strong>${escapeHtml(c.clientName)}</strong>
          <small>${escapeHtml(c.category)} - ${escapeHtml(c.projectTitle)}</small>
        </div>
        <div class="cms-item-actions">
          <button type="button" class="btn-ghost btn-sm" data-cms-preview="${escapeHtml(c.id)}">Preview</button>
          <button type="button" class="btn-ghost btn-sm" data-cms-del="${idx}" style="color:#DC2626;">Remove</button>
        </div>
      </div>
    `).join('');
  }

  function refreshAllViews() {
    renderHeroStageSwitcher();
    renderFilters();
    renderClientsGrid();
    renderTestimonialsAndRefs();
    renderCmsList();
  }

  function initCms() {
    ['openCmsBtn', 'openCmsMobileBtn', 'addClientShortcutBtn', 'footerCmsBtn'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', openCmsModal);
    });
    document.getElementById('closeCmsBtn')?.addEventListener('click', closeCmsModal);
    document.getElementById('cmsModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'cmsModal') closeCmsModal();
    });

    document.getElementById('cmsForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const clientName = document.getElementById('cmsClientName').value.trim();
      const projectTitle = document.getElementById('cmsProjectTitle').value.trim();
      const category = document.getElementById('cmsCategory').value;
      const year = document.getElementById('cmsYear').value.trim() || '2026';
      const liveUrlRaw = document.getElementById('cmsLiveUrl').value.trim();
      const liveUrl = sanitizeUrl(liveUrlRaw);
      if (!liveUrl) {
        showToast('Please enter a valid http:// or https:// website URL.');
        return;
      }
      const tagline = document.getElementById('cmsTagline').value.trim();
      const metricLabel = document.getElementById('cmsMetricLabel').value.trim() || 'Status';
      const metricValue = document.getElementById('cmsMetricValue').value.trim() || 'Live';
      const deliverablesRaw = document.getElementById('cmsDeliverables').value;
      const deliverables = deliverablesRaw.split(',').map((s) => s.trim()).filter(Boolean);
      const demoUser = document.getElementById('cmsDemoUser')?.value.trim();
      const demoPass = document.getElementById('cmsDemoPass')?.value.trim();

      const newClient = {
        id: `client-${Date.now()}`,
        clientName,
        projectTitle,
        category,
        year,
        liveUrl,
        previewSrc: liveUrl,
        isLocalDemo: false,
        iframeFriendly: true,
        seoOptimized: true,
        featured: true,
        accent: '#3B5BDB',
        tagline,
        description: `${projectTitle} engineered for ${clientName}. ${tagline}`,
        challenge: 'Modernize digital presence and deliver measurable customer conversions.',
        solution: 'Designed and launched a responsive, Google SEO optimized web experience.',
        deliverables: deliverables.length ? deliverables : ['Custom UI', 'Google SEO'],
        ...(demoUser || demoPass ? { demoAccess: { userId: demoUser, password: demoPass } } : {}),
        metrics: [
          { label: metricLabel, value: metricValue },
          { label: 'Google SEO', value: 'Optimized' },
          { label: 'Responsive', value: '100%' }
        ],
        testimonial: {
          quote: `${clientName} partnered with Sairam Studio to launch ${projectTitle}.`,
          author: clientName,
          role: 'Verified Client'
        }
      };

      clients.unshift(newClient);
      saveClients();
      refreshAllViews();
      e.target.reset();
      document.getElementById('cmsYear').value = '2026';
      document.getElementById('cmsMetricLabel').value = 'Hosting Cost';
      document.getElementById('cmsMetricValue').value = '₹0/mo';
      document.getElementById('cmsDeliverables').value = 'Custom UI, Responsive Dev, Google SEO';
      showToast(`Added "${clientName}" to live showcase!`);
    });

    document.getElementById('cmsList')?.addEventListener('click', (e) => {
      const prevBtn = e.target.closest('[data-cms-preview]');
      if (prevBtn) {
        closeCmsModal();
        openPreviewById(prevBtn.dataset.cmsPreview, 'desktop');
        return;
      }
      const delBtn = e.target.closest('[data-cms-del]');
      if (delBtn) {
        if (clients.length <= 1) {
          showToast('At least one project must remain in the showcase.');
          return;
        }
        const idx = parseInt(delBtn.dataset.cmsDel, 10);
        if (!Number.isInteger(idx) || idx < 0 || idx >= clients.length) return;
        const removed = clients.splice(idx, 1)[0];
        saveClients();
        refreshAllViews();
        showToast(`Removed "${removed?.clientName || 'entry'}"`);
      }
    });

    document.getElementById('resetClientsBtn')?.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      const defaults = Array.isArray(baseConfig.clients) ? baseConfig.clients : [];
      clients = JSON.parse(JSON.stringify(defaults)).map(normalizeClient).filter(Boolean);
      refreshAllViews();
      showToast('Restored verified live client showcases.');
    });

    document.getElementById('exportConfigBtn')?.addEventListener('click', () => {
      const safeJson = JSON.stringify({ brand, clients }, null, 2).replace(/<\//g, '<\\/');
      const payload = `window.SAIRAM_PORTFOLIO_CONFIG = ${safeJson};\n`;
      const blob = new Blob([payload], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'clients-data.js';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Downloaded updated clients-data.js!');
    });
  }

  // --- Mobile Menu, Search & Keyboard ---
  function initGlobalUI() {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const drawer = document.getElementById('mobileDrawer');
    menuBtn?.addEventListener('click', () => {
      const open = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    drawer?.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('click', () => {
        drawer.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.getElementById('clientSearch')?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderClientsGrid();
    });

    document.addEventListener('keydown', (e) => {
      const previewModal = document.getElementById('previewModal');
      const cmsModal = document.getElementById('cmsModal');
      const previewOpen = previewModal?.classList.contains('open');
      const cmsOpen = cmsModal?.classList.contains('open');
      const activeModal = previewOpen ? previewModal : (cmsOpen ? cmsModal : null);

      const isCtrlShiftM = (e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'm';
      const isAltShiftM = e.altKey && e.shiftKey && e.key.toLowerCase() === 'm';
      if (isCtrlShiftM || isAltShiftM) {
        e.preventDefault();
        if (cmsOpen) closeCmsModal();
        else openCmsModal();
        return;
      }

      if (e.key === 'Escape') {
        if (previewOpen) closePreviewModal();
        if (cmsOpen) closeCmsModal();
        if (drawer?.classList.contains('open')) {
          drawer.classList.remove('open');
          menuBtn?.setAttribute('aria-expanded', 'false');
        }
      } else if (e.key === 'Tab' && activeModal) {
        const focusables = [...activeModal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      } else if (previewOpen && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        openPreviewAtIndex(currentModalIndex + (e.key === 'ArrowRight' ? 1 : -1), activeModalDevice);
      }
    });
  }

  // --- Interactive Role Switcher (Above the Fold) ---
  function initRoleSwitcher() {
    const switcher = document.getElementById('roleSwitcher');
    if (!switcher) return;
    switcher.addEventListener('click', (e) => {
      const btn = e.target.closest('.role-pill');
      if (!btn) return;
      const role = btn.dataset.role;
      if (!ROLE_CONFIGS[role]) return;
      activeRole = role;
      activeCategory = 'Featured';
      switcher.querySelectorAll('.role-pill').forEach((p) => {
        const isActive = p === btn;
        p.classList.toggle('active', isActive);
        p.setAttribute('aria-selected', String(isActive));
      });
      const cfg = ROLE_CONFIGS[role];
      const titleEl = document.getElementById('heroHeading');
      const subEl = document.getElementById('heroSub');
      const noteEl = document.getElementById('roleContextNote');
      const headingEl = document.getElementById('showcaseHeading');
      const kpiStripEl = document.getElementById('kpiStrip');
      if (titleEl && cfg.title) titleEl.innerHTML = cfg.title;
      if (subEl) subEl.innerHTML = cfg.sub;
      if (noteEl) noteEl.textContent = cfg.note;
      if (headingEl) headingEl.innerHTML = cfg.heading;
      if (kpiStripEl && cfg.kpis) {
        const roleCount = cfg.filterCats
          ? clients.filter((c) => cfg.filterCats.includes(c.category)).length
          : clients.length;
        kpiStripEl.innerHTML = cfg.kpis.map((k, i) => {
          const val = (role === 'clients' && i === 0)
            ? `${clients.length}+`
            : ((role === 'creators' && i === 0) ? `${roleCount}+` : k.value);
          const idAttr = (role === 'clients' && i === 0) ? ' id="heroCountVal"' : '';
          return `
          <div class="kpi-box">
            <strong${idAttr}>${escapeHtml(val)}</strong>
            <span>${escapeHtml(k.label)}</span>
          </div>
        `;
        }).join('');
      }
      renderFilters();
      renderClientsGrid();
    });
  }

  // --- Zero-Cost Stack Savings Estimator (Retention Tool) ---
  function initZeroCostTool() {
    const usersRange = document.getElementById('zcUsersRange');
    const toolsRange = document.getElementById('zcToolsRange');
    const copyBtn = document.getElementById('zcCopyBtn');
    if (!usersRange || !toolsRange) return;

    const update = () => {
      const users = Number(usersRange.value);
      const tools = Number(toolsRange.value);
      const monthly = Math.round((users * 45) + (tools * 2200));
      const yearly = monthly * 12;
      const uLabel = document.getElementById('zcUsersLabel');
      const tLabel = document.getElementById('zcToolsLabel');
      const sCost = document.getElementById('zcSaasCost');
      const out = document.getElementById('zcSavingsOutput');
      if (uLabel) uLabel.textContent = `${users} users`;
      if (tLabel) tLabel.textContent = `${tools} ${tools === 1 ? 'tool' : 'tools'}`;
      if (sCost) sCost.textContent = `₹${monthly.toLocaleString('en-IN')}/mo`;
      if (out) out.innerHTML = `₹${yearly.toLocaleString('en-IN')}<span> / year</span>`;
      return `Zero-Cost Stack Estimate (${users} users, ${tools} tools): Save ~₹${yearly.toLocaleString('en-IN')}/year vs typical SaaS hosting (₹${monthly.toLocaleString('en-IN')}/mo). https://www.itsairamkumar.com/#zero-cost-tool`;
    };

    usersRange.addEventListener('input', update);
    toolsRange.addEventListener('input', update);
    copyBtn?.addEventListener('click', () => {
      const text = update();
      navigator.clipboard?.writeText(text).catch(() => {});
      showToast('Savings estimate copied!');
    });
    update();
  }

  // --- 100% Automatic Live API Time + Real Weather Engine ---
  function initAmbientVibe() {
    const root = document.documentElement;
    const badge = document.getElementById('vibeBadge');

    const getSeason = () => {
      const month = new Date().getMonth(); // 0=Jan ... 11=Dec
      if (month >= 10 || month <= 1) return 'winter';
      if (month >= 2 && month <= 5) return 'summer';
      return 'monsoon';
    };

    // Studio fallback coordinates if user declines browser GPS
    const DEFAULT_COORDS = { lat: 20.2961, lon: 85.8245, city: 'Bhubaneswar' };
    const WEATHER_CACHE_KEY = 'sairam_ambient_weather_v8';
    const CACHE_TTL_MS = 10 * 60 * 1000;

    let weatherState = {
      key: getSeason() === 'winter' ? 'cool' : 'clear',
      label: '',
      temp: null,
      city: DEFAULT_COORDS.city,
      isDay: null
    };

    const getAutoVibe = () => {
      const hour = new Date().getHours();
      if (hour >= 5 && hour < 11) return 'morning';
      if (hour >= 11 && hour < 16) return 'afternoon';
      if (hour >= 16 && hour < 19) return 'evening';
      return 'night';
    };

    const vibeName = (v) => ({
      morning: 'Morning',
      afternoon: 'Afternoon',
      evening: 'Evening',
      night: 'Night'
    }[v] || 'Live');

    // Simple, human-friendly WMO weather mapping
    const mapWmoCode = (code, temp) => {
      if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
        return { key: 'snow', label: 'Snow' };
      }
      if (code >= 95) return { key: 'storm', label: 'Storm' };
      if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { key: 'rain', label: 'Rain' };
      if (code >= 51 && code <= 57) return { key: 'rain', label: 'Light Rain' };
      if (code === 45 || code === 48) return { key: 'fog', label: 'Misty' };
      if (code === 3) return { key: typeof temp === 'number' && temp <= 22 ? 'cool' : 'cloudy', label: 'Cloudy' };
      if (code === 1 || code === 2) {
        return { key: typeof temp === 'number' && temp <= 22 ? 'cool' : 'cloudy', label: 'Partly Cloudy' };
      }
      if (typeof temp === 'number' && temp <= 2) return { key: 'snow', label: 'Freezing' };
      if (typeof temp === 'number' && temp <= 22) return { key: 'cool', label: 'Clear' };
      if (typeof temp === 'number' && temp >= 30) return { key: 'warm', label: 'Sunny' };
      return { key: 'clear', label: 'Clear' };
    };

    const applyVibe = () => {
      const active = getAutoVibe();
      const season = getSeason();
      root.setAttribute('data-vibe', active);
      root.setAttribute('data-season', season);
      root.setAttribute('data-weather', weatherState.key);

      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        const metaColors = { morning: '#FFFDF7', afternoon: '#FFFFFF', evening: '#FFF9F5', night: '#0B1120' };
        themeMeta.setAttribute('content', metaColors[active] || '#FFFFFF');
      }

      if (badge) {
        const parts = [];
        if (weatherState.city) parts.push(weatherState.city);
        if (weatherState.temp !== null) parts.push(`${Math.round(weatherState.temp)}C`);
        if (weatherState.label) parts.push(weatherState.label);
        badge.textContent = parts.length ? parts.join(' - ') : 'Odisha - Live';
      }
    };

    const loadCachedWeather = () => {
      try {
        const raw = localStorage.getItem(WEATHER_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          parsed.state &&
          parsed.state.city &&
          typeof parsed.state.temp === 'number' &&
          Date.now() - parsed.ts < CACHE_TTL_MS
        ) {
          return parsed.state;
        }
      } catch (_) { /* ignore storage errors */ }
      return null;
    };

    const saveCachedWeather = (state) => {
      try {
        localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ ts: Date.now(), state }));
      } catch (_) { /* ignore storage errors */ }
    };

    const reverseGeocodeCity = async (lat, lon) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      try {
        const url = `https://api-bdc.io/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
        const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        if (!res.ok) return DEFAULT_COORDS.city;
        const data = await res.json();
        return String(data?.city || data?.locality || data?.principalSubdivision || '').trim() || DEFAULT_COORDS.city;
      } catch (_) {
        return DEFAULT_COORDS.city;
      } finally {
        clearTimeout(timer);
      }
    };

    const fetchWeatherForCoords = async (lat, lon, city) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code,is_day&timezone=auto`;
        const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const current = data?.current;
        if (!current) return;
        const temp = typeof current.temperature_2m === 'number' ? current.temperature_2m : null;
        const isDay = typeof current.is_day === 'number' ? current.is_day : null;
        const mapped = mapWmoCode(Number(current.weather_code), temp);
        weatherState = { key: mapped.key, label: mapped.label, temp, city, isDay };
        saveCachedWeather(weatherState);
        applyVibe();
      } catch (_) { /* keep current vibe if offline */ } finally {
        clearTimeout(timer);
      }
    };

    const syncGpsWeather = () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          const exactCity = await reverseGeocodeCity(lat, lon);
          await fetchWeatherForCoords(lat, lon, exactCity);
        },
        () => {
          fetchWeatherForCoords(DEFAULT_COORDS.lat, DEFAULT_COORDS.lon, DEFAULT_COORDS.city);
        },
        { timeout: 6000, maximumAge: 600000 }
      );
    };

    const fetchWeather = async () => {
      const cached = loadCachedWeather();
      if (cached) {
        weatherState = cached;
        applyVibe();
      } else {
        fetchWeatherForCoords(DEFAULT_COORDS.lat, DEFAULT_COORDS.lon, DEFAULT_COORDS.city);
      }

      // Google Lighthouse Best Practices: NEVER prompt geolocation on page load.
      // Only auto-use GPS if permission was already granted; otherwise clicking #vibeBadge requests it cleanly.
      try {
        if (navigator.geolocation && navigator.permissions?.query) {
          const perm = await navigator.permissions.query({ name: 'geolocation' });
          if (perm.state === 'granted') syncGpsWeather();
        }
      } catch (_) { /* ignore permissions API errors */ }
    };

    badge?.addEventListener('click', () => {
      if (!navigator.geolocation) return;
      showToast('Updating weather for your location...');
      syncGpsWeather();
    });

    applyVibe();
    fetchWeather();
    setInterval(applyVibe, 60000);
    setInterval(fetchWeather, 15 * 60 * 1000);
  }

  // --- Lightweight GPU-Composited Studio Cursor (Desktop Only, Auto-Sleeps When Idle) ---
  function initStudioCursor() {
    if (reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const ring = document.getElementById('studioCursorRing');
    const dot = document.getElementById('studioCursorDot');
    const label = document.getElementById('studioCursorLabel');
    if (!ring || !dot) return;

    let tx = -100;
    let ty = -100;
    let rx = -100;
    let ry = -100;
    let rafId = 0;
    let visible = false;
    let pressed = false;
    let mode = 'default';

    const render = () => {
      rx += (tx - rx) * 0.2;
      ry += (ty - ry) * 0.2;
      const scale = pressed ? 0.86 : (mode === 'link' ? 1.38 : 1);
      dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) scale(${scale})`;

      if (Math.abs(tx - rx) > 0.25 || Math.abs(ty - ry) > 0.25) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      if (!rafId) rafId = requestAnimationFrame(render);
    };

    const setMode = (nextMode, text = '') => {
      if (mode === nextMode && (!label || label.textContent === text)) return;
      mode = nextMode;
      ring.classList.toggle('is-link', nextMode === 'link');
      ring.classList.toggle('is-card', nextMode === 'card');
      dot.classList.toggle('is-card', nextMode === 'card');
      if (label) label.textContent = text;
      kick();
    };

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        rx = tx;
        ry = ty;
        visible = true;
        ring.classList.add('is-visible');
        dot.classList.add('is-visible');
      }

      const target = e.target;
      if (target?.closest('iframe, input, textarea, select')) {
        ring.classList.remove('is-visible');
        dot.classList.remove('is-visible');
        return;
      }
      ring.classList.add('is-visible');
      dot.classList.add('is-visible');

      if (target?.closest('.bento-card') && !target.closest('button, a')) {
        setMode('card', 'Preview');
      } else if (target?.closest('a, button, summary, .role-pill, .filter-pill, .est-pill, .dur-btn')) {
        setMode('link', '');
      } else {
        setMode('default', '');
      }
      kick();
    }, { passive: true });

    document.addEventListener('pointerdown', () => { pressed = true; kick(); }, { passive: true });
    document.addEventListener('pointerup', () => { pressed = false; kick(); }, { passive: true });
    document.addEventListener('mouseleave', () => {
      visible = false;
      ring.classList.remove('is-visible');
      dot.classList.remove('is-visible');
    });
  }

  // --- Boot ---
  document.addEventListener('DOMContentLoaded', () => {
    const fontsLink = document.getElementById('googleFontsCss');
    if (fontsLink) fontsLink.media = 'all';
    initAmbientVibe();
    initStudioCursor();
    initRoleSwitcher();
    initZeroCostTool();
    renderHeroStageSwitcher();
    renderFilters();
    renderClientsGrid();
    renderPricing();
    initEstimator();
    initCurrencyToggle();
    renderTestimonialsAndRefs();
    initPreviewModalControls();
    initInquiryForm();
    initCms();
    initGlobalUI();
    initScrollAndReveals();
  });
})();
