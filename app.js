(() => {
  'use strict';

  const STORAGE_KEY = 'sairam_studio_clients_v9';
  const WA_NUMBER = '917504541161';
  const baseConfig = window.SAIRAM_PORTFOLIO_CONFIG || { brand: {}, clients: [] };
  const brand = baseConfig.brand || {};
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals';

  const INITIAL_LIMIT = 3;
  let clients = loadClients();
  let activeCategory = clients.length > INITIAL_LIMIT ? 'Featured' : 'All';
  let searchQuery = '';
  let activeCurrency = 'INR';
  let activePlanDuration = '1m';
  let currentModalIndex = 0;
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

  function loadClients() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.map(normalizeClient).filter(Boolean);
          if (valid.length > 0) return valid;
        }
      }
    } catch (_) { /* ignore storage errors */ }
    const defaults = Array.isArray(baseConfig.clients) ? baseConfig.clients : [];
    return JSON.parse(JSON.stringify(defaults)).map(normalizeClient).filter(Boolean);
  }

  function saveClients() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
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

  // --- Scaled Frame Helper ---
  function scaleWrap(wrap) {
    const iframe = wrap?.querySelector('iframe');
    if (!iframe) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    const scale = Math.max(0.22, w / 1280);
    const nextTransform = `scale(${scale.toFixed(4)})`;
    const nextHeight = `${Math.ceil(h / scale)}px`;
    if (iframe.style.transform !== nextTransform) iframe.style.transform = nextTransform;
    if (iframe.style.height !== nextHeight) iframe.style.height = nextHeight;
  }

  const scaleObserver = new ResizeObserver((entries) => {
    entries.forEach((entry) => scaleWrap(entry.target));
  });

  // --- Hero Stage Switcher & Floating Mobile Duo ---
  function renderHeroStageSwitcher() {
    const container = document.getElementById('heroStageSwitcher');
    const countVal = document.getElementById('heroCountVal');
    if (countVal) countVal.textContent = `${String(clients.length).padStart(2, '0')} Verified`;
    if (!container || clients.length === 0) return;

    const findPinned = (fn) => clients.find(fn);
    const pinnedHero = [
      findPinned((c) => /clearfx/i.test(`${c.id} ${c.clientName} ${c.liveUrl}`)),
      findPinned((c) => /payroll|workforce|geo-camera/i.test(`${c.id} ${c.clientName} ${c.projectTitle} ${c.liveUrl}`)),
      findPinned((c) => c.id === 'cafe-restaurant-management' || /cafe\s*&\s*restaurant/i.test(c.clientName))
    ].filter(Boolean);

    const featured = [...pinnedHero];
    for (const c of clients) {
      if (featured.length >= INITIAL_LIMIT) break;
      if (!featured.some((f) => f.id === c.id)) featured.push(c);
    }

    const defaultClient = featured[0];
    const getTabLabel = (c) => {
      if (c.id === 'cafe-restaurant-management' || /cafe\s*&\s*restaurant/i.test(c.clientName)) return 'Cafe & Restaurant';
      const custom = {
        'client-1796624164797': '3D Portfolio',
        'client-1796622092162': '2D Portfolio',
        'client-1796609635005': 'Food Ordering',
        'start-a-youtube-channel': 'YouTube',
        'a1-fitness-bbsr': 'A1 Fitness'
      };
      return custom[c.id] || c.clientName;
    };

    container.innerHTML = featured.map((c, idx) => `
      <button type="button" class="stage-pill ${c.id === defaultClient.id ? 'active' : ''}" data-id="${escapeHtml(c.id)}" title="${escapeHtml(c.clientName)}">
        ${String(idx + 1).padStart(2, '0')} ${escapeHtml(getTabLabel(c))}
      </button>
    `).join('');

    const setStageClient = (c, immediate = false) => {
      const viewport = document.getElementById('heroViewport');
      const iframe = document.getElementById('heroIframe');
      const cover = document.getElementById('heroStageLoader');
      const coverCat = document.getElementById('heroCoverCat');
      const coverTitle = document.getElementById('heroCoverTitle');
      const coverDesc = document.getElementById('heroCoverDesc');
      const loadBtn = document.getElementById('heroLoadLiveBtn');
      const coverStudioBtn = document.getElementById('heroCoverStudioBtn');
      const urlEl = document.getElementById('heroStageUrl');
      const openTabEl = document.getElementById('heroOpenTabLink');
      const mobileDuoBtn = document.getElementById('heroMobileDuoBtn');
      const targetSrc = sanitizeUrl(c.previewSrc || c.liveUrl, 'about:blank');

      activeHeroClientId = c.id;
      if (coverCat) coverCat.textContent = c.category.toUpperCase();
      if (coverTitle) coverTitle.textContent = c.clientName;
      if (coverDesc) coverDesc.textContent = c.tagline;

      const mountHero = () => {
        if (!iframe || targetSrc === 'about:blank') return;
        if (loadBtn) loadBtn.textContent = 'Loading Live...';
        iframe.src = targetSrc;
        if (viewport) scaleWrap(viewport);
      };

      if (loadBtn) loadBtn.onclick = mountHero;
      if (coverStudioBtn) coverStudioBtn.onclick = () => openPreviewById(c.id, 'desktop');
      if (mobileDuoBtn) mobileDuoBtn.onclick = () => openPreviewById(c.id, 'mobile');
      if (openTabEl) openTabEl.href = targetSrc === 'about:blank' ? '#showcase' : targetSrc;
      if (urlEl) urlEl.textContent = `${c.clientName} • ${c.category}`;

      if (iframe) {
        iframe.onload = () => {
          const curSrc = iframe.getAttribute('src');
          if (!curSrc || curSrc === 'about:blank') return;
          if (cover) cover.classList.add('loaded');
          if (loadBtn) loadBtn.textContent = '▶ Load Live Preview';
        };
        if (immediate) {
          if (cover) cover.classList.remove('loaded');
          mountHero();
        } else {
          if (cover) cover.classList.remove('loaded');
          if (loadBtn) loadBtn.textContent = '▶ Load Live Preview';
          iframe.removeAttribute('src');
          iframe.dataset.src = targetSrc;
        }
      }
    };

    setStageClient(defaultClient, false);
    const vp = document.getElementById('heroViewport');
    if (vp && !heroVpObserved) {
      scaleObserver.observe(vp);
      heroVpObserved = true;
    }

    container.onclick = (e) => {
      const btn = e.target.closest('.stage-pill');
      if (!btn) return;
      container.querySelectorAll('.stage-pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      const found = clients.find((c) => c.id === btn.dataset.id);
      if (found) setStageClient(found, true);
    };
  }

  // --- Filters & Search ---
  function renderFilters() {
    const bar = document.getElementById('categoryFilters');
    if (!bar) return;
    const categoryNames = [...new Set(clients.map((c) => c.category))];
    const cats = clients.length > INITIAL_LIMIT
      ? ['Featured', 'All', ...categoryNames]
      : ['All', ...categoryNames];
    if (!cats.includes(activeCategory)) {
      activeCategory = clients.length > INITIAL_LIMIT ? 'Featured' : 'All';
    }

    bar.innerHTML = cats.map((cat) => {
      const count = cat === 'Featured'
        ? Math.min(INITIAL_LIMIT, clients.length)
        : (cat === 'All' ? clients.length : clients.filter((c) => c.category === cat).length);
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
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return clients.filter((c) => {
        const matchCat = (activeCategory === 'All' || activeCategory === 'Featured') || c.category === activeCategory;
        const hay = `${c.clientName} ${c.projectTitle} ${c.category} ${c.tagline} ${(c.deliverables || []).join(' ')}`.toLowerCase();
        return matchCat && hay.includes(q);
      });
    }
    if (activeCategory === 'Featured') {
      return clients.slice(0, INITIAL_LIMIT);
    }
    return clients.filter((c) => activeCategory === 'All' || c.category === activeCategory);
  }

  // --- Client Gallery Grid (Zero Auto-Iframes) ---
  function renderClientsGrid() {
    const grid = document.getElementById('clientsGrid');
    if (!grid) return;
    grid.querySelectorAll('.card-iframe-wrap').forEach((w) => scaleObserver.unobserve(w));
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

    grid.innerHTML = list.map((c, idx) => {
      const directWa = waLink(`Hi Sairam, I checked "${c.clientName}" (${c.category}) on your portfolio and want a similar website for my business.`);
      const accent = sanitizeColor(c.accent);
      const numLabel = String(idx + 1).padStart(2, '0');
      return `
      <article class="client-card" data-id="${escapeHtml(c.id)}" style="--card-accent:${escapeHtml(accent)};">
        <div class="card-preview-top">
          <span class="card-index mono">${escapeHtml(numLabel)} / ${escapeHtml(c.category.toUpperCase())}</span>
          <button type="button" class="interact-toggle" data-action="toggle-live">Load Live</button>
        </div>

        <div class="card-iframe-wrap">
          <div class="card-poster" data-action="open-studio" title="Open Multi-Device Studio">
            <div class="poster-mockup">
              <div class="poster-nav-dots">
                <span class="poster-pill-bar"></span>
                <span class="poster-mini-tag">${escapeHtml(c.metrics?.[0]?.value || 'Live')} • ${escapeHtml(c.metrics?.[1]?.value || 'SEO')}</span>
              </div>
              <div class="poster-bars"><span></span><span></span><span></span></div>
            </div>
            <div class="poster-footer">
              <span class="poster-hint">Click Load Live or Studio</span>
              <span class="shield-cta">Studio ⤢</span>
            </div>
          </div>
        </div>

        <div class="card-content">
          <div class="card-badges-row">
            <span class="cat-badge">${escapeHtml(c.category)}</span>
            ${c.seoOptimized !== false ? '<span class="seo-badge">✓ Google SEO</span>' : ''}
            ${c.demoAccess && (c.demoAccess.userId || c.demoAccess.password) ? '<span class="proof-tag">Demo Login Included</span>' : ''}
            <span class="proof-tag">${escapeHtml(c.turnaround || (c.category === 'Invitation' || c.category === 'Portfolio' ? '48h–7d Launch' : 'Live Verified'))}</span>
          </div>
          <h3>${escapeHtml(c.clientName)}</h3>
          <p class="card-tagline">${escapeHtml(c.tagline)}</p>

          <div class="card-actions">
            <button type="button" class="btn-primary btn-sm" data-action="open-studio">Live Studio</button>
            <a class="btn-outline btn-sm" href="${escapeHtml(directWa)}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
          </div>
        </div>
      </article>
    `;
    }).join('');
  }

  document.getElementById('clientsGrid')?.addEventListener('click', (e) => {
    const card = e.target.closest('.client-card');
    if (!card) return;
    const id = card.dataset.id;
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'toggle-live') {
      const client = clients.find((c) => c.id === id);
      const wrap = card.querySelector('.card-iframe-wrap');
      if (!client || !wrap) return;

      let iframe = wrap.querySelector('iframe');
      if (!iframe) {
        const safeSrc = sanitizeUrl(client.previewSrc || client.liveUrl);
        if (!safeSrc) {
          showToast('Preview URL is unavailable.');
          return;
        }
        iframe = document.createElement('iframe');
        iframe.title = `${client.clientName} Live Preview`;
        iframe.setAttribute('sandbox', IFRAME_SANDBOX);
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        iframe.setAttribute('allow', 'camera; geolocation');
        iframe.src = safeSrc;
        wrap.prepend(iframe);
        card.classList.add('has-frame', 'interactive-mode');
        requestAnimationFrame(() => scaleWrap(wrap));
        scaleObserver.observe(wrap);
        actionEl.classList.add('live');
        actionEl.textContent = 'Close Live';
        showToast(`Loaded live preview for ${client.clientName}`);
      } else {
        iframe.remove();
        scaleObserver.unobserve(wrap);
        card.classList.remove('has-frame', 'interactive-mode');
        actionEl.classList.remove('live');
        actionEl.textContent = 'Load Live';
        showToast('Live frame unloaded.');
      }
    } else if (action === 'open-studio') {
      openPreviewById(id, 'desktop');
    }
  });

  // --- Full-Screen Multi-Device Studio Modal ---
  function setModalDevice(device = 'desktop') {
    document.querySelectorAll('.dev-btn').forEach((b) => b.classList.toggle('active', b.dataset.device === device));
    const frame = document.getElementById('deviceFrame');
    if (frame) frame.className = `device-frame ${device}`;
  }

  function openPreviewById(id, device = 'desktop') {
    const idx = clients.findIndex((c) => c.id === id);
    if (idx === -1) return;
    openPreviewAtIndex(idx, device);
  }

  function syncDrawerBookingHref(c) {
    if (!c) return;
    const planSel = document.getElementById('drawerPlanSelect');
    const brandInp = document.getElementById('drawerBrandInput');
    const planVal = planSel?.value || 'Local Business Website';
    const customBrand = brandInp?.value.trim();
    const msg = customBrand
      ? `Hi Sairam, I want a site for "${customBrand}" in the exact style of "${c.clientName}" (${c.category}) under the "${planVal}" plan.`
      : `Hi Sairam, I want to book the exact style of "${c.clientName}" (${c.category}) under the "${planVal}" plan.`;
    const href = waLink(msg);
    const btn1 = document.getElementById('modalWhatsAppBtn');
    const btn2 = document.getElementById('buildSimilarBtn');
    if (btn1) btn1.href = href;
    if (btn2) btn2.href = href;
  }

  function openPreviewAtIndex(idx, device = 'desktop') {
    if (clients.length === 0) {
      showToast('No client entries available to preview.');
      return;
    }
    currentModalIndex = (idx + clients.length) % clients.length;
    const c = clients[currentModalIndex];
    const modal = document.getElementById('previewModal');
    const iframe = document.getElementById('modalIframe');
    const guard = document.getElementById('externalGuard');

    setModalDevice(device);
    document.getElementById('modalClientName').textContent = c.clientName;
    document.getElementById('modalClientCat').textContent = `${c.category} • ${c.year || '2026'}`;
    document.getElementById('modalUrlText').textContent = `Sairam Studio Live Preview • ${c.clientName} (${c.category})`;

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
    syncDrawerBookingHref(c);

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

    iframe.src = sanitizeUrl(c.previewSrc || c.liveUrl, 'about:blank');

    document.getElementById('drawerCat').textContent = c.category;
    document.getElementById('drawerTitle').textContent = c.projectTitle;
    document.getElementById('drawerDesc').textContent = c.description || c.tagline;
    document.getElementById('drawerChallenge').textContent = c.challenge || 'Needed a fast, Google SEO ready digital flagship.';
    document.getElementById('drawerSolution').textContent = c.solution || 'Engineered a responsive web experience with direct conversion funnels.';

    document.getElementById('drawerMetrics').innerHTML = (c.metrics || []).slice(0, 3).map((m) => `
      <div><strong>${escapeHtml(m.value)}</strong><span>${escapeHtml(m.label)}</span></div>
    `).join('');

    document.getElementById('drawerDeliverables').innerHTML = (c.deliverables || []).map((d) => `<span>${escapeHtml(d)}</span>`).join('');

    const q = c.testimonial || { quote: 'Delivered with crisp visual craft and fast performance.', author: c.clientName, role: 'Client Partner' };
    document.getElementById('drawerQuote').innerHTML = `“${escapeHtml(q.quote)}”<br><strong style="font-style:normal; font-size:11.5px; display:block; margin-top:6px;">— ${escapeHtml(q.author)}, ${escapeHtml(q.role)}</strong>`;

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
    document.getElementById('modalIframe').src = 'about:blank';
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function initPreviewModalControls() {
    document.getElementById('closeModalBtn')?.addEventListener('click', closePreviewModal);
    document.getElementById('prevClientBtn')?.addEventListener('click', () => openPreviewAtIndex(currentModalIndex - 1));
    document.getElementById('nextClientBtn')?.addEventListener('click', () => openPreviewAtIndex(currentModalIndex + 1));
    document.getElementById('reloadFrameBtn')?.addEventListener('click', () => {
      const c = clients[currentModalIndex];
      if (c) document.getElementById('modalIframe').src = sanitizeUrl(c.previewSrc || c.liveUrl, 'about:blank');
      showToast('Live preview reloaded');
    });

    document.getElementById('toggleCaseDrawerBtn')?.addEventListener('click', () => {
      const drawer = document.getElementById('caseDrawer');
      if (window.innerWidth <= 920) {
        drawer.classList.toggle('mobile-show');
      } else {
        drawer.classList.toggle('collapsed');
      }
    });

    document.querySelectorAll('.dev-btn').forEach((btn) => {
      btn.addEventListener('click', () => setModalDevice(btn.dataset.device));
    });

    document.getElementById('drawerPlanSelect')?.addEventListener('change', () => syncDrawerBookingHref(clients[currentModalIndex]));
    document.getElementById('drawerBrandInput')?.addEventListener('input', () => syncDrawerBookingHref(clients[currentModalIndex]));

    document.getElementById('modalDemoBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.copy-cred-btn');
      if (!btn) return;
      const val = btn.dataset.copy || '';
      const label = btn.dataset.label || 'Credential';
      const fallbackCopy = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = val;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(ta);
          showToast(ok ? `${label} copied!` : `${label}: ${val}`);
        } catch (_) {
          showToast(`${label}: ${val}`);
        }
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(val).then(() => showToast(`${label} copied!`)).catch(fallbackCopy);
      } else {
        fallbackCopy();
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
      desc: "Animated invites & portfolios with slides.",
      durations: [
        { key: "1m", label: "1 Month", inr: "₹599", mrpInr: "₹3,599", saveInr: "Save ₹3,000 · 83% Off", usd: "$7", mrpUsd: "$43", saveUsd: "Save $36 · 84% Off" },
        { key: "1y", label: "1 Year", inr: "₹1,199", mrpInr: "₹3,599", saveInr: "Save ₹2,400 · 67% Off", usd: "$15", mrpUsd: "$43", saveUsd: "Save $28 · 65% Off" },
        { key: "life", label: "Lifetime", inr: "₹1,999", mrpInr: "₹3,599", saveInr: "Save ₹1,600 · 44% Off", usd: "$25", mrpUsd: "$43", saveUsd: "Save $18 · 42% Off" }
      ],
      items: [
        "Animated Sections & Smooth Image Slider",
        "Custom Share Link + RSVP / WhatsApp CTA",
        "1 Month, 1 Year & Lifetime Options"
      ]
    },
    {
      name: "Local Business Website",
      subtag: "ONE-TIME BUILD · 5–7 DAYS",
      inr: "₹4,999",
      mrpInr: "₹9,999",
      saveInr: "Save ₹5,000 · 50% Off",
      usd: "$69",
      mrpUsd: "$129",
      saveUsd: "Save $60 · 47% Off",
      unit: "/ project",
      featured: true,
      desc: "Clinics, gyms, cafes, salons & local brands.",
      items: [
        "Mobile-First Website + Google Maps",
        "Local Google SEO Schema & Meta Setup",
        "Direct WhatsApp Leads + Source Code"
      ]
    },
    {
      name: "Growth Brand & Custom App",
      subtag: "WEB APP + MOBILE · 10–14 DAYS",
      inr: "₹14,999+",
      mrpInr: "₹24,999",
      saveInr: "Save ₹10,000 · 40% Off",
      usd: "$189+",
      mrpUsd: "$299",
      saveUsd: "Save $110 · 37% Off",
      unit: "/ project",
      desc: "Growth sites, web apps & mobile UI.",
      items: [
        "Custom Web Application & Mobile UI",
        "Interactive Booking, Cart & Calculators",
        "100/100 Speed QA, SEO & Ownership"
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

      const msgLabel = selDur ? `${p.name} — ${selDur.label} (${amt})` : `${p.name} (${amt})`;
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
            Book via WhatsApp ↗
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
        { key: '1m', label: '1 Month', inr: 599, mrpInr: 3599, usd: 7, mrpUsd: 43, time: '48 Hours · Animations + Image Slider' },
        { key: '1y', label: '1 Year', inr: 1199, mrpInr: 3599, usd: 15, mrpUsd: 43, time: '48 Hours · Priority Year Hosting' },
        { key: 'life', label: 'Lifetime', inr: 1999, mrpInr: 3599, usd: 25, mrpUsd: 43, time: '48-72 Hours · Full Ownership' }
      ]
    },
    local: {
      name: 'Local Business Website',
      tierLabel: '2. Business Website Scope',
      tiers: [
        { key: 'starter', label: 'Starter (3 Pages)', inr: 4999, mrpInr: 9999, usd: 69, mrpUsd: 129, time: '5-7 Days · Google Maps + WhatsApp' },
        { key: 'pro', label: 'Pro SEO (5 Pages)', inr: 7999, mrpInr: 14999, usd: 109, mrpUsd: 199, time: '7-10 Days · Full Local Schema' },
        { key: 'booking', label: 'Lead + Booking Flow', inr: 10999, mrpInr: 19999, usd: 149, mrpUsd: 249, time: '10 Days · Inquiry & Slot System' }
      ]
    },
    growth: {
      name: 'Growth / Custom App',
      tierLabel: '2. Application Complexity',
      tiers: [
        { key: 'brand', label: 'Growth Site UI', inr: 14999, mrpInr: 24999, usd: 189, mrpUsd: 299, time: '10-12 Days · 100 Speed & SEO' },
        { key: 'webapp', label: 'Web App + Mobile', inr: 24999, mrpInr: 39999, usd: 329, mrpUsd: 499, time: '14 Days · Interactive Tools & Mobile QA' },
        { key: 'portal', label: 'Full-Stack Portal', inr: 44999, mrpInr: 69999, usd: 599, mrpUsd: 899, time: '18-24 Days · Database + Admin Panel' }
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
      const msg = `Hi Sairam, I calculated a quote on your portfolio:\n• Category: ${cfg.name}\n• Plan: ${tier.label}\n• Domain & Search Console: ${domLabel}\n• Estimated Total: ${formattedTotal}`;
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
          <blockquote>“${escapeHtml(c.testimonial.quote)}”</blockquote>
          <div class="testi-author">
            <strong>${escapeHtml(c.testimonial.author)}</strong>
            <span>${escapeHtml(c.testimonial.role)} • ${escapeHtml(c.category)}</span>
            <span class="testi-verified">✓ Verified Live Build • Google SEO</span>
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
      document.getElementById('modalIframe').src = 'about:blank';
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
          <small>${escapeHtml(c.category)} • ${escapeHtml(c.projectTitle)}</small>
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
      document.getElementById('cmsMetricLabel').value = 'Lead Growth';
      document.getElementById('cmsMetricValue').value = '+140%';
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
      } else if (previewOpen && e.key === 'ArrowLeft') {
        openPreviewAtIndex(currentModalIndex - 1);
      } else if (previewOpen && e.key === 'ArrowRight') {
        openPreviewAtIndex(currentModalIndex + 1);
      }
    });
  }

  // --- Boot ---
  document.addEventListener('DOMContentLoaded', () => {
    const fontsLink = document.getElementById('googleFontsCss');
    if (fontsLink) fontsLink.media = 'all';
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
