/* BIGBASH — site interactions (vanilla JS, no application framework). */
(() => {
  'use strict';
  const cfg = window.BIGBASH_CONFIG || {};
  const whatsappNumber = String(cfg.whatsappNumber || '').replace(/\D/g, '');
  const waUrl = (message) => `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  // Apply the centralised business configuration without injecting HTML.
  document.querySelectorAll('[data-contact]').forEach((el) => {
    switch (el.dataset.contact) {
      case 'business-name': el.textContent = cfg.businessName || el.textContent; break;
      case 'phone-display': el.textContent = cfg.phoneDisplay || el.textContent; break;
      case 'phone-tel': if (cfg.phoneTel) el.href = `tel:${cfg.phoneTel}`; break;
      case 'whatsapp': if (whatsappNumber) el.href = waUrl(el.dataset.waText || ''); break;
      case 'instagram': if (cfg.instagramUrl) el.href = cfg.instagramUrl; break;
      case 'instagram-handle': el.textContent = cfg.instagramHandle || el.textContent; break;
      case 'address':
        if (Array.isArray(cfg.addressLines)) {
          el.replaceChildren();
          cfg.addressLines.forEach((line, index) => {
            if (index) el.append(document.createElement('br'));
            el.append(document.createTextNode(String(line)));
          });
        }
        break;
      case 'maps-link': if (cfg.addressOneLine) el.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cfg.addressOneLine)}`; break;
      case 'map-embed': if (cfg.addressOneLine) el.src = `https://www.google.com/maps?q=${encodeURIComponent(cfg.addressOneLine)}&output=embed`; break;
    }
  });

  // Responsive menu: close on navigation, outside click and Escape.
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.primary-nav');
  const closeMenu = (restoreFocus = false) => {
    if (!menuToggle || !nav || !nav.classList.contains('open')) return;
    nav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    menuToggle.innerHTML = '<i data-lucide="menu"></i>';
    if (window.lucide) window.lucide.createIcons();
    if (restoreFocus) menuToggle.focus();
  };
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = !nav.classList.contains('open');
      nav.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      menuToggle.innerHTML = open ? '<i data-lucide="x"></i>' : '<i data-lucide="menu"></i>';
      if (window.lucide) window.lucide.createIcons();
      if (open && window.matchMedia('(max-width: 1023px)').matches) nav.querySelector('a')?.focus();
    });
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => closeMenu(false)));
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(true); });
    document.addEventListener('click', (event) => {
      if (nav.classList.contains('open') && !nav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu(false);
    });
  }

  // Portfolio category filters.
  const filters = document.querySelector('.portfolio-filters');
  const portfolioCards = [...document.querySelectorAll('.portfolio-grid [data-category]')];
  filters?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    const filter = button.dataset.filter;
    filters.querySelectorAll('[data-filter]').forEach((item) => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    portfolioCards.forEach((card) => { card.hidden = filter !== 'all' && card.dataset.category !== filter; });
  });

  // Accessible photo/video dialog.
  const dialog = document.getElementById('media-dialog');
  const dialogImage = dialog?.querySelector('.media-dialog__image');
  const dialogVideo = dialog?.querySelector('.media-dialog__video');
  const dialogTitle = dialog?.querySelector('#media-dialog-title');
  const dialogCount = dialog?.querySelector('.media-dialog__count');
  const photoButtons = [...document.querySelectorAll('[data-lightbox-src]')];
  let activePhotoIndex = 0;
  let lastDialogTrigger = null;
  const showPhoto = (index) => {
    if (!photoButtons.length || !dialog) return;
    activePhotoIndex = (index + photoButtons.length) % photoButtons.length;
    const trigger = photoButtons[activePhotoIndex];
    if (dialogVideo) { dialogVideo.pause(); dialogVideo.removeAttribute('src'); dialogVideo.load(); dialogVideo.hidden = true; }
    dialogImage.src = trigger.dataset.lightboxSrc;
    dialogImage.alt = trigger.dataset.lightboxAlt || 'Illustrative event photograph';
    dialogImage.hidden = false;
    dialogTitle.textContent = 'Photo preview';
    dialogCount.textContent = `${activePhotoIndex + 1} of ${photoButtons.length}`;
    dialog.querySelector('[data-dialog-prev]').hidden = photoButtons.length < 2;
    dialog.querySelector('[data-dialog-next]').hidden = photoButtons.length < 2;
  };
  const openDialog = (trigger) => {
    if (!dialog || typeof dialog.showModal !== 'function') return;
    lastDialogTrigger = trigger;
    dialog.showModal();
    dialog.querySelector('[data-dialog-close]')?.focus();
  };
  photoButtons.forEach((button, index) => button.addEventListener('click', () => { showPhoto(index); openDialog(button); }));
  dialog?.querySelector('[data-dialog-close]')?.addEventListener('click', () => dialog.close());
  dialog?.querySelector('[data-dialog-prev]')?.addEventListener('click', () => showPhoto(activePhotoIndex - 1));
  dialog?.querySelector('[data-dialog-next]')?.addEventListener('click', () => showPhoto(activePhotoIndex + 1));
  dialog?.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog?.addEventListener('close', () => {
    if (dialogVideo) { dialogVideo.pause(); dialogVideo.removeAttribute('src'); dialogVideo.load(); dialogVideo.hidden = true; }
    if (dialogImage) { dialogImage.hidden = true; dialogImage.removeAttribute('src'); }
    lastDialogTrigger?.focus();
  });
  dialog?.addEventListener('keydown', (event) => {
    if (dialogVideo && !dialogVideo.hidden) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); showPhoto(activePhotoIndex - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); showPhoto(activePhotoIndex + 1); }
  });

  // Video playback activates only when a real local/approved video URL is added.
  document.querySelectorAll('[data-gallery="films"][data-video-src]').forEach((card) => {
    const src = card.dataset.videoSrc;
    if (!src) return;
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'gallery-open';
    trigger.setAttribute('aria-label', 'Play event film');
    trigger.innerHTML = '<span aria-hidden="true">▶</span>';
    card.append(trigger);
    trigger.addEventListener('click', () => {
      if (!dialog || !dialogVideo) return;
      lastDialogTrigger = trigger;
      dialogImage.hidden = true;
      dialogVideo.src = src;
      dialogVideo.hidden = false;
      dialogTitle.textContent = 'Event film';
      dialogCount.textContent = '';
      dialog.querySelector('[data-dialog-prev]').hidden = true;
      dialog.querySelector('[data-dialog-next]').hidden = true;
      dialog.showModal();
      dialogVideo.play().catch(() => {});
    });
  });

  // Accessible client-side validation and WhatsApp handoff. Nothing is stored.
  const form = document.getElementById('enquiry-form');
  const status = document.getElementById('form-status');
  if (form) {
    const fields = [...form.querySelectorAll('input,select,textarea')];
    const setError = (field, message) => {
      const error = field.id ? document.getElementById(`${field.id}-error`) : null;
      field.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (error) error.textContent = message;
    };
    const validate = (field) => {
      const value = field.value.trim();
      let message = '';
      if (field.required && !value) message = 'This field is required.';
      else if (field.name === 'name' && value && value.length < 2) message = 'Please enter at least 2 characters.';
      else if (field.name === 'phone' && value) {
        const digits = value.replace(/\D/g, '');
        if (!/^[0-9+()\s-]+$/.test(value) || digits.length < 8 || digits.length > 15) message = 'Enter a valid phone number with 8–15 digits.';
      } else if (field.name === 'guests' && value && (!Number.isInteger(Number(value)) || Number(value) < 1 || Number(value) > 100000)) {
        message = 'Enter a guest count between 1 and 100,000.';
      }
      setError(field, message);
      return !message;
    };
    fields.forEach((field) => {
      field.addEventListener('blur', () => validate(field));
      field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') validate(field); });
      field.addEventListener('change', () => { if (field.getAttribute('aria-invalid') === 'true') validate(field); });
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const results = fields.map(validate);
      const firstInvalid = fields.find((field, index) => !results[index]);
      if (firstInvalid) {
        status.textContent = 'Please check the highlighted fields and try again.';
        firstInvalid.focus();
        return;
      }
      if (!whatsappNumber) {
        status.textContent = 'WhatsApp contact is not configured. Please contact the business directly.';
        return;
      }
      const data = new FormData(form);
      const rows = [
        ['Name', data.get('name')],
        ['Phone', data.get('phone')],
        ['Event type', data.get('event')],
        ['Event location', data.get('location') || 'Not decided yet'],
        ['Expected guests', data.get('guests') || 'Not specified'],
        ['Preferred date', data.get('date') || 'Flexible / not decided'],
        ['Details', data.get('details') || 'Not specified']
      ];
      const message = ['Hello Bigbash! I would like to enquire about an event.', '', ...rows.map(([label, value]) => `${label}: ${String(value).trim()}`)].join('\n');
      const link = document.createElement('a');
      link.href = waUrl(message);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open WhatsApp to review and send your enquiry';
      status.replaceChildren(document.createTextNode('Your enquiry is ready. '), link);
      window.open(link.href, '_blank', 'noopener,noreferrer');
    });
  }

  // Active navigation state and utility behaviour.
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  if (window.lucide) window.lucide.createIcons();
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  if ('IntersectionObserver' in window && sections.length && navLinks.length) {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const target = `#${entry.target.id}`;
      if (![...navLinks].some((link) => link.getAttribute('href') === target)) return;
      navLinks.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === target));
    }), { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach((section) => observer.observe(section));
  }
  const latestRow = document.querySelector('.latest-row');
  const syncLatestRow = () => { if (latestRow) latestRow.tabIndex = latestRow.scrollWidth > latestRow.clientWidth + 1 ? 0 : -1; };
  syncLatestRow();
  window.addEventListener('resize', syncLatestRow);
})();
