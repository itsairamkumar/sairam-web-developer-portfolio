(() => {
  'use strict';

  const STORAGE_KEY = 'sairam_studio_clients_v7';
  const WA_NUMBER = '917504541161';
  const baseConfig = window.SAIRAM_PORTFOLIO_CONFIG || { brand: {}, clients: [] };
  const brand = baseConfig.brand;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const INITIAL_LIMIT = 3;
  let clients = loadClients();
  let activeCategory = clients.length > INITIAL_LIMIT ? 'Featured' : 'All';
  let searchQuery = '';
  let activeCurrency = 'INR';
  let activePlanDuration = '1m';
  let currentModalIndex = 0;
  let activeHeroClientId = null;
  let lastFocusedEl = null;

  // --- Helpers ---
  function loadClients() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) { /* ignore storage errors */ }
    return JSON.parse(JSON.stringify(baseConfig.clients));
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
    const num = brand.whatsappNumber || WA_NUMBER;
    return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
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

    const featured = clients.slice(0, INITIAL_LIMIT);
    const defaultClient = featured.find((c) => c.id === 'a1-fitness-bbsr') || featured[0];
    const tabLabels = {
      'cafe-restaurant-management': 'Cafe App',
      'start-a-youtube-channel': 'YouTube',
      'a1-fitness-bbsr': 'A1 Fitness'
    };

    container.innerHTML = featured.map((c, idx) => `
      <button type="button" class="stage-pill ${c.id === defaultClient.id ? 'active' : ''}" data-id="${escapeHtml(c.id)}">
        ${String(idx + 1).padStart(2, '0')} ${escapeHtml(tabLabels[c.id] || c.clientName)}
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
      const targetSrc = c.previewSrc || c.liveUrl;

      activeHeroClientId = c.id;
      if (coverCat) coverCat.textContent = c.category.toUpperCase();
      if (coverTitle) coverTitle.textContent = c.clientName;
      if (coverDesc) coverDesc.textContent = c.tagline;

      const mountHero = () => {
        if (!iframe) return;
        if (loadBtn) loadBtn.textContent = 'Loading Live...';
        iframe.src = targetSrc;
        if (viewport) scaleWrap(viewport);
      };

      if (loadBtn) loadBtn.onclick = mountHero;
      if (coverStudioBtn) coverStudioBtn.onclick = () => openPreviewById(c.id, 'desktop');
      if (mobileDuoBtn) mobileDuoBtn.onclick = () => openPreviewById(c.id, 'mobile');
      if (openTabEl) openTabEl.href = targetSrc;
      if (urlEl) urlEl.textContent = `${c.clientName} • ${c.category}`;

      if (iframe) {
        iframe.onload = () => {
          if (cover) cover.classList.add('loaded');
          if (loadBtn) loadBtn.textContent = '▶ Load Live Preview';
        };
        if (immediate) {
          if (cover) cover.classList.remove('loaded');
          mountHero();
        } else {
          iframe.dataset.src = targetSrc;
        }
      }
    };

    setStageClient(defaultClient, false);
    const vp = document.getElementById('heroViewport');
    if (vp) scaleObserver.observe(vp);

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
      const accent = c.accent || '#3B5BDB';
      const numLabel = c.indexLabel || String(idx + 1).padStart(2, '0');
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
          </div>
          <h3>${escapeHtml(c.clientName)}</h3>
          <p class="card-tagline">${escapeHtml(c.tagline)}</p>

          <div class="card-actions">
            <button type="button" class="btn-primary btn-sm" data-action="open-studio">Live Studio</button>
            <a class="btn-outline btn-sm" href="${escapeHtml(directWa)}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
            <a class="card-tab-btn" href="${escapeHtml(c.previewSrc || c.liveUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(c.clientName)} in new tab" title="Open Live in New Tab">↗</a>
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
        iframe = document.createElement('iframe');
        iframe.title = `${client.clientName} Live Preview`;
        iframe.src = client.previewSrc || client.liveUrl;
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
    const waHref = waLink(`Hi Sairam, I am viewing "${c.clientName}" (${c.category}) in your Live Preview Studio and want a similar website.`);

    setModalDevice(device);
    document.getElementById('modalClientName').textContent = c.clientName;
    document.getElementById('modalClientCat').textContent = `${c.category} • ${c.year || '2026'}`;
    document.getElementById('modalUrlText').textContent = `Sairam Studio Live Preview • ${c.clientName} (${c.category})`;
    document.getElementById('modalExternalLink').href = c.previewSrc || c.liveUrl;
    document.getElementById('modalWhatsAppBtn').href = waHref;
    document.getElementById('buildSimilarBtn').href = waHref;

    if (guard) guard.hidden = Boolean(c.isLocalDemo || c.iframeFriendly);
    iframe.src = c.previewSrc || c.liveUrl;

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
      if (c) document.getElementById('modalIframe').src = c.previewSrc || c.liveUrl;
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

    document.getElementById('previewModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'previewModal') closePreviewModal();
    });
  }

  // --- Pricing Section (Interactive Validity Switch + Direct WhatsApp CTAs) ---
  const packages = [
    {
      name: "Invitation & Portfolio",
      desc: "Fully animated invites & portfolios with smooth image slides.",
      durations: [
        { key: "1m", label: "1 Month", inr: "₹599", inrExact: "₹599.00", mrpInr: "₹3,599", saveInr: "₹3,000.00 (83%)", usd: "$7", usdExact: "$7.00", mrpUsd: "$43", saveUsd: "$36.00 (84%)" },
        { key: "1y", label: "1 Year", inr: "₹1,199", inrExact: "₹1,199.00", mrpInr: "₹3,599", saveInr: "₹2,400.00 (67%)", usd: "$15", usdExact: "$15.00", mrpUsd: "$43", saveUsd: "$28.00 (65%)" },
        { key: "life", label: "Lifetime", inr: "₹1,999", inrExact: "₹1,999.00", mrpInr: "₹3,599", saveInr: "₹1,600.00 (44%)", usd: "$25", usdExact: "$25.00", mrpUsd: "$43", saveUsd: "$18.00 (42%)" }
      ],
      items: [
        "Fully Animated Sections & Smooth Image Slider",
        "Custom Share Link + RSVP / WhatsApp Button",
        "Flexible 1 Month, 1 Year & Lifetime Plans"
      ]
    },
    {
      name: "Local Business Website",
      inr: "₹4,999",
      mrpInr: "₹9,999",
      saveInr: "₹5,000.00 (50%)",
      usd: "$69",
      mrpUsd: "$129",
      saveUsd: "$60.00 (47%)",
      unit: "/ project",
      featured: true,
      desc: "For clinics, gyms, cafes, salons & local brands.",
      items: [
        "Fast Mobile-First Website + Google Maps",
        "Local Google SEO Schema & Meta Setup",
        "Direct WhatsApp Lead Funnel + Source Code"
      ]
    },
    {
      name: "Growth Brand & Custom App",
      inr: "₹14,999+",
      mrpInr: "₹24,999",
      saveInr: "₹10,000.00 (40%)",
      usd: "$189+",
      mrpUsd: "$299",
      saveUsd: "$110.00 (37%)",
      unit: "/ project",
      desc: "Growth websites, custom web apps & mobile UI.",
      items: [
        "Custom Web Application & Mobile Experience",
        "Interactive Booking, Dashboards & Calculators",
        "100/100 Speed QA, SEO & Full Ownership"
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
      const exactAmt = selDur ? (isInr ? selDur.inrExact : selDur.usdExact) : amt;
      const mrp = selDur ? (isInr ? selDur.mrpInr : selDur.mrpUsd) : (isInr ? p.mrpInr : p.mrpUsd);
      const saveText = selDur ? (isInr ? selDur.saveInr : selDur.saveUsd) : (isInr ? p.saveInr : p.saveUsd);
      const unitLabel = selDur ? `/ ${selDur.label.toLowerCase()}` : (p.unit || '/ project');

      const durationTabs = p.durations ? `
        <div class="duration-switch" role="group" aria-label="Select plan duration">
          ${p.durations.map((d) => `
            <button type="button" class="dur-btn ${d.key === selDur.key ? 'active' : ''}" data-dur="${escapeHtml(d.key)}">${escapeHtml(d.label)}</button>
          `).join('')}
        </div>
      ` : '';

      const msgLabel = selDur ? `${p.name} — ${selDur.label} (${amt})` : `${p.name} (${amt})`;
      const href = waLink(`Hi Sairam, I am interested in the "${msgLabel}" plan from your portfolio.`);

      return `
        <article class="price-card ${p.featured ? 'featured' : ''}">
          ${p.featured ? '<span class="pop-tag">POPULAR</span>' : ''}
          <h3>${escapeHtml(p.name)}</h3>
          ${durationTabs}
          <div class="price-amount">
            <span>${escapeHtml(amt)}</span>
            ${mrp ? `<s class="price-mrp">${escapeHtml(mrp)}</s>` : ''}
            <small>${escapeHtml(unitLabel)}</small>
          </div>
          ${saveText ? `<div class="price-save-line">Current price: ${escapeHtml(exactAmt)} · You Save: ${escapeHtml(saveText)}</div>` : ''}
          <p class="price-desc">${escapeHtml(p.desc)}</p>
          <ul class="price-list">${p.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
          <a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="${p.featured ? 'btn-primary' : 'btn-outline'} btn-sm" style="margin-top:auto;">
            Book via WhatsApp ↗
          </a>
        </article>
      `;
    }).join('');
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
      const liveUrl = document.getElementById('cmsLiveUrl').value.trim();
      const tagline = document.getElementById('cmsTagline').value.trim();
      const metricLabel = document.getElementById('cmsMetricLabel').value.trim() || 'Status';
      const metricValue = document.getElementById('cmsMetricValue').value.trim() || 'Live';
      const deliverablesRaw = document.getElementById('cmsDeliverables').value;
      const deliverables = deliverablesRaw.split(',').map((s) => s.trim()).filter(Boolean);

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
        const idx = parseInt(delBtn.dataset.cmsDel, 10);
        const removed = clients.splice(idx, 1)[0];
        saveClients();
        refreshAllViews();
        showToast(`Removed "${removed?.clientName || 'entry'}"`);
      }
    });

    document.getElementById('resetClientsBtn')?.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      clients = JSON.parse(JSON.stringify(baseConfig.clients));
      refreshAllViews();
      showToast('Restored verified live client showcases.');
    });

    document.getElementById('exportConfigBtn')?.addEventListener('click', () => {
      const payload = `window.SAIRAM_PORTFOLIO_CONFIG = ${JSON.stringify({ brand, clients }, null, 2)};\n`;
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
    renderHeroStageSwitcher();
    renderFilters();
    renderClientsGrid();
    renderPricing();
    initCurrencyToggle();
    renderTestimonialsAndRefs();
    initPreviewModalControls();
    initInquiryForm();
    initCms();
    initGlobalUI();
    initScrollAndReveals();
  });
})();
