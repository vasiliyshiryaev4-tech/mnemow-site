/* MNEMOW — progressive enhancement only; the site works without JS. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');

  // Mobile navigation: aria-expanded, Escape to close, close on link
  const header = $('.site-header'), btn = $('.menu-btn');
  if (header && btn) {
    const set = open => { header.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.querySelector('span').textContent = open ? 'Close' : 'Menu'; };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && header.classList.contains('open')) { set(false); btn.focus(); } });
    $$('.navlinks a').forEach(a => a.addEventListener('click', () => set(false)));
    matchMedia('(min-width:1041px)').addEventListener('change', e => e.matches && set(false));
  }

  // Reveal on scroll (skipped when reduced motion is requested)
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .1, rootMargin: '0px 0px -40px' });
    $$('[data-reveal] > *').forEach(el => { el.classList.add('reveal'); io.observe(el); });
  }

  // Journal filters: aria-pressed, live result count, ?topic= in URL
  const filters = $('[data-filters]');
  if (filters) {
    const items = $$('[data-category]'), out = $('[data-results]'), chips = $$('.chip', filters);
    const apply = cat => {
      let n = 0;
      items.forEach(i => { const show = cat === 'all' || i.dataset.category === cat; i.hidden = !show; n += show; });
      chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.filter === cat));
      if (out) out.textContent = `${n} ${n === 1 ? 'topic' : 'topics'}`;
      const u = new URL(location); cat === 'all' ? u.searchParams.delete('topic') : u.searchParams.set('topic', cat); history.replaceState(null, '', u);
    };
    chips.forEach(c => c.addEventListener('click', () => apply(c.dataset.filter)));
    const q = new URLSearchParams(location.search).get('topic');
    apply(chips.some(c => c.dataset.filter === q) ? q : 'all');
  }

  // Contact form: validation, honeypot, endpoint POST with mailto fallback
  const form = $('#contact-form');
  if (form) {
    const topic = new URLSearchParams(location.search).get('topic');
    if (topic && form.topic && [...form.topic.options].some(o => o.value === topic)) form.topic.value = topic;
    const msg = { valueMissing: 'This field is required.', typeMismatch: 'Please enter a valid email address.', tooShort: 'Please add a little more detail.' };
    const check = f => { const field = f.closest('.field') || f.closest('.check'); const err = field && $('.err', field); const v = f.validity;
      const text = v.valid ? '' : (v.valueMissing ? (f.type === 'checkbox' ? 'Please confirm to continue.' : msg.valueMissing) : v.typeMismatch ? msg.typeMismatch : v.tooShort ? msg.tooShort : 'Please check this field.');
      if (err) err.textContent = text; field && field.toggleAttribute('data-invalid', !!text); f.setAttribute('aria-invalid', !!text); return !text; };
    $$('input,select,textarea', form).forEach(f => f.addEventListener('blur', () => f.value && check(f)));
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const fields = $$('[required]', form), ok = fields.map(check).every(Boolean);
      if (!ok) { fields.find(f => f.getAttribute('aria-invalid') === 'true')?.focus(); return; }
      if (form.company_website && form.company_website.value) return; // honeypot
      const status = $('.form-status'), data = new FormData(form), submit = $('button[type=submit]', form);
      const endpoint = form.dataset.endpoint;
      const done = (cls, html) => { status.className = 'form-status ' + cls; status.innerHTML = html; status.hidden = false; status.focus(); };
      if (!endpoint) {
        const body = `Name: ${data.get('name')}\nEmail: ${data.get('email')}\nCompany: ${data.get('company') || '-'}\nTopic: ${data.get('topic')}\nBudget: ${data.get('budget') || '-'}\n\n${data.get('message')}`;
        location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent('MNEMOW enquiry: ' + data.get('topic'))}&body=${encodeURIComponent(body)}`;
        return done('ok', '<b>Your email app should open now.</b><p class="muted">If it does not, write to us directly at <a href="mailto:' + form.dataset.mailto + '">' + form.dataset.mailto + '</a>.</p>');
      }
      submit.disabled = true; submit.textContent = 'Sending…';
      try {
        const r = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error(r.status);
        form.hidden = true; done('ok', '<b>Thank you — your message has been received.</b><p class="muted">We reply within two working days.</p>');
      } catch (_) {
        submit.disabled = false; submit.textContent = 'Send message';
        done('fail', '<b>Something went wrong.</b><p class="muted">Please try again or email <a href="mailto:' + form.dataset.mailto + '">' + form.dataset.mailto + '</a>.</p>');
      }
    });
  }
})();

/* Embedded in Tilda (iframe): report the current path so the parent page shows a clean URL */
(() => {
  if (window.parent === window) return;
  const base = '/mnemow-site/';
  let path = location.pathname.startsWith(base) ? location.pathname.slice(base.length) : location.pathname.replace(/^\//, '');
  path = path.replace(/\.html$/, '').replace(/^index$/, '');
  try { window.parent.postMessage({ mnemowPath: path, hash: location.hash, title: document.title }, '*'); } catch (_) {}
})();
