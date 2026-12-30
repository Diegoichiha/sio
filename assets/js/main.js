/* SIO · Rediseño Home — interacciones (vanilla JS, sin dependencias) */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  /* ---------- Anclas internas: scroll propio (más fiable dentro de un visor embebido) ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------- Año + barra superior ---------- */
  $$('[data-year]').forEach(el => (el.textContent = new Date().getFullYear()));
  const topbar = $('#topbar');
  $('[data-close-topbar]')?.addEventListener('click', () => topbar.classList.add('is-hidden'));

  /* ---------- Nav: sombra al hacer scroll ---------- */
  const navWrap = $('#nav');
  const onScrollNav = () => navWrap.classList.toggle('is-scrolled', scrollY > 24);
  onScrollNav();
  addEventListener('scroll', onScrollNav, { passive: true });

  /* ---------- Mega menú "Soluciones" ---------- */
  const mega = $('.has-mega');
  if (mega) {
    const trigger = $('.mega-trigger', mega);
    let closeTimer;
    const open = () => { clearTimeout(closeTimer); mega.classList.add('is-open'); trigger.setAttribute('aria-expanded', 'true'); };
    const close = () => { mega.classList.remove('is-open'); trigger.setAttribute('aria-expanded', 'false'); };
    const canHover = matchMedia('(hover: hover)').matches;
    if (canHover) {
      mega.addEventListener('mouseenter', open);
      mega.addEventListener('mouseleave', () => { closeTimer = setTimeout(close, 160); });
    }
    trigger.addEventListener('click', () => (mega.classList.contains('is-open') ? close() : open()));
    mega.addEventListener('focusout', e => { if (!mega.contains(e.relatedTarget)) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape') { close(); closeDrawer(); } });
    document.addEventListener('click', e => { if (!mega.contains(e.target)) close(); });
    $$('.mega a', mega).forEach(a => a.addEventListener('click', close));
  }

  /* ---------- Drawer móvil ---------- */
  const burger = $('.burger');
  const drawer = $('#drawer');
  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    burger?.setAttribute('aria-expanded', 'false');
  }
  burger?.addEventListener('click', () => {
    const willOpen = drawer.hidden;
    drawer.hidden = !willOpen;
    burger.setAttribute('aria-expanded', String(willOpen));
  });
  $$('a', drawer || document.createElement('div')).forEach(a => a.addEventListener('click', closeDrawer));

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-in'));
  }

  /* ---------- Contadores ---------- */
  const counters = $$('[data-count]');
  const runCounter = (el) => {
    const target = +el.dataset.count;
    if (reduceMotion) { el.textContent = target; return; }
    const dur = 1500; const t0 = performance.now();
    const tick = (t) => {
      const p = clamp((t - t0) / dur, 0, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { runCounter(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach(c => cio.observe(c));
  } else counters.forEach(runCounter);

  /* ---------- Mockup del producto: escala + inclinación según scroll ---------- */
  const device = $('[data-device]');
  $$('[data-screen]').forEach(screen => {
    const app = $('.app', screen);
    if (!app) return;
    const fit = () => app.style.setProperty('--s', screen.clientWidth / 1000);
    fit();
    new ResizeObserver(fit).observe(screen);
  });
  if (device && !reduceMotion) {
    let ticking = false;
    const update = () => {
      const r = device.getBoundingClientRect();
      const p = clamp((innerHeight - r.top) / (innerHeight * 0.62), 0, 1);
      device.style.setProperty('--p', p.toFixed(3));
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  } else if (device) {
    device.style.setProperty('--p', 1);
  }

  /* ---------- Marquee de clientes: duplica el contenido para loop continuo ---------- */
  $$('[data-marquee]').forEach(m => {
    const track = $('.marquee-track', m);
    if (!track || reduceMotion) return;
    [...track.children].forEach(n => {
      const c = n.cloneNode(true);
      c.alt = ''; c.setAttribute('aria-hidden', 'true');
      track.appendChild(c);
    });
  });

  /* ---------- Hub de subsistemas SAMAN SOLUTION ---------- */
  const hubWrap = $('[data-hub]');
  if (hubWrap) {
    const hub = $('.hub', hubWrap);
    const nodes = $$('.node', hub);
    const panes = $$('.pane', hubWrap);
    const lines = $('.hub-lines', hub);
    const progress = $('.detail-progress', hubWrap);
    const R = 39;
    let index = 0;
    let auto = !reduceMotion;
    let hovering = false;
    let inView = false;
    let timer;

    // posiciona nodos (CSS lee --a) y dibuja líneas desde el centro
    const ns = 'http://www.w3.org/2000/svg';
    nodes.forEach((n, i) => {
      const a = +n.dataset.angle;
      n.style.setProperty('--a', a + 'deg');
      const line = document.createElementNS(ns, 'line');
      const rad = a * Math.PI / 180;
      line.setAttribute('x1', 50); line.setAttribute('y1', 50);
      line.setAttribute('x2', (50 + R * Math.cos(rad)).toFixed(2));
      line.setAttribute('y2', (50 + R * Math.sin(rad)).toFixed(2));
      line.style.setProperty('--c', n.style.getPropertyValue('--c'));
      lines.appendChild(line);
    });
    const lineEls = $$('line', lines);

    // "Integrado con": enlaza cada subsistema con los demás (todos se conectan al mismo sistema)
    panes.forEach((pane, pi) => {
      const box = document.createElement('div');
      box.className = 'integrates';
      box.innerHTML = '<span class="mono">Integrado con</span>';
      nodes.forEach((n, ni) => {
        if (ni === pi) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.style.setProperty('--c', n.style.getPropertyValue('--c'));
        b.innerHTML = '<i></i>' + (n.dataset.name || n.textContent.trim());
        b.addEventListener('click', () => { stopAuto(); select(ni); });
        box.appendChild(b);
      });
      pane.appendChild(box);
    });

    const restartProgress = () => {
      progress.classList.remove('run');
      void progress.offsetWidth;
      if (auto && inView && !hovering) progress.classList.add('run');
    };

    const select = (i, { focus = false } = {}) => {
      index = (i + nodes.length) % nodes.length;
      nodes.forEach((n, k) => {
        const on = k === index;
        n.classList.toggle('is-active', on);
        n.setAttribute('aria-selected', String(on));
        n.tabIndex = on ? 0 : -1;
        lineEls[k].classList.toggle('is-active', on);
      });
      panes.forEach((p, k) => { p.hidden = k !== index; });
      if (focus) nodes[index].focus();
      restartProgress();
      schedule();
    };

    const schedule = () => {
      clearTimeout(timer);
      if (!auto || !inView || hovering) return;
      timer = setTimeout(() => select(index + 1), 7000);
    };

    const stopAuto = () => { auto = false; clearTimeout(timer); progress.classList.remove('run'); progress.style.opacity = 0; };

    nodes.forEach((n, i) => {
      n.addEventListener('click', () => { stopAuto(); select(i); });
      n.addEventListener('keydown', e => {
        const next = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (next) { e.preventDefault(); stopAuto(); select(index + next, { focus: true }); }
      });
    });
    $('[data-hub-prev]', hubWrap).addEventListener('click', () => { stopAuto(); select(index - 1); });
    $('[data-hub-next]', hubWrap).addEventListener('click', () => { stopAuto(); select(index + 1); });

    hubWrap.addEventListener('mouseenter', () => { hovering = true; clearTimeout(timer); progress.classList.remove('run'); });
    hubWrap.addEventListener('mouseleave', () => { hovering = false; restartProgress(); schedule(); });

    new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].isIntersecting; // la última entrada es el estado más reciente
      restartProgress(); schedule();
    }, { threshold: 0.35 }).observe(hubWrap);

    select(0);
  }

  /* ---------- Línea de tiempo: se carga paso a paso; el paso actual se ilumina ---------- */
  const timeline = $('[data-timeline]');
  if (timeline) {
    const items = $$('.tl-item', timeline);
    const STEP = 950; // ms entre pasos (coincide con el avance del conector)
    const run = () => items.forEach((it, i) => setTimeout(() => it.classList.add('is-on'), reduceMotion ? 0 : i * STEP));
    if ('IntersectionObserver' in window) {
      const tio = new IntersectionObserver(entries => { if (entries.some(en => en.isIntersecting)) { run(); tio.disconnect(); } }, { threshold: 0.25 });
      tio.observe(timeline);
    } else run();

    const mark = (it) => items.forEach(o => o.classList.toggle('is-current', o === it));
    items.forEach(it => {
      it.addEventListener('mouseenter', () => mark(it));
      it.addEventListener('focus', () => mark(it));
      it.addEventListener('click', () => mark(it)); // táctil: no hay hover
    });
    timeline.addEventListener('mouseleave', () => mark(null));
    timeline.addEventListener('focusout', e => { if (!timeline.contains(e.relatedTarget)) mark(null); });
  }

  /* ---------- Línea de tiempo horizontal: la línea avanza y enciende los pasos uno a uno ---------- */
  const ht = $('[data-htimeline]');
  if (ht) {
    const hItems = $$('.ht-item', ht);
    const last = Math.max(1, hItems.length - 1);
    const STEP = 950; // coincide con la transición del relleno (.95s)
    const runH = () => {
      ht.classList.add('is-run');
      hItems.forEach((it, i) => {
        setTimeout(() => {
          it.classList.add('is-on');
          if (i < hItems.length - 1) ht.style.setProperty('--p', ((i + 1) / last).toFixed(3));
          else setTimeout(() => ht.classList.add('is-done'), STEP);
        }, reduceMotion ? 0 : i * STEP);
      });
    };
    if ('IntersectionObserver' in window) {
      const hio = new IntersectionObserver(entries => { if (entries.some(en => en.isIntersecting)) { runH(); hio.disconnect(); } }, { threshold: 0.3 });
      hio.observe(ht);
    } else runH();

    // todas las tarjetas con el mismo alto (el de la que tiene más contenido); en móvil es vertical y no aplica
    const fitHt = () => {
      const cards = $$('.ht-card', ht);
      cards.forEach(c => { c.style.minHeight = '0px'; });
      ht.style.removeProperty('--ht-ch');
      ht.style.removeProperty('--card-h');
      if (matchMedia('(min-width: 981px)').matches) {
        const max = Math.max(...cards.map(c => c.offsetHeight));
        ht.style.setProperty('--ht-ch', max + 'px');
        ht.style.setProperty('--card-h', (max + 24 + 12) + 'px'); // 24 = tallo hasta el nodo
      }
      cards.forEach(c => { c.style.minHeight = ''; });
    };
    fitHt();
    let htT;
    addEventListener('resize', () => { clearTimeout(htT); htT = setTimeout(fitHt, 120); });
    addEventListener('load', fitHt);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHt);

    const markH = (it) => hItems.forEach(o => o.classList.toggle('is-current', o === it));
    hItems.forEach(it => {
      it.addEventListener('mouseenter', () => markH(it));
      it.addEventListener('focus', () => markH(it));
      it.addEventListener('click', () => markH(it));
    });
    ht.addEventListener('mouseleave', () => markH(null));
    ht.addEventListener('focusout', e => { if (!ht.contains(e.relatedTarget)) markH(null); });
  }

  /* ---------- Subsistemas: todas las cards con la altura de la que tiene más contenido ---------- */
  const subGrid = $('.sub-grid');
  if (subGrid) {
    const subCards = $$('.sub-card', subGrid);
    const fitSub = () => {
      let max = 0;
      subCards.forEach(c => {
        const body = $('.sub-body', c);
        const cs = getComputedStyle(body);
        const logo = $('.sub-logo', c);
        const need = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + (logo ? logo.offsetHeight + 22 : 0)
          + $('.sub-head', c).offsetHeight + 16 /* separación al abrir */ + $('.sub-list', c).scrollHeight;
        max = Math.max(max, need);
      });
      subGrid.style.setProperty('--sub-h', Math.ceil(max) + 'px');
    };
    fitSub();
    let subT;
    addEventListener('resize', () => { clearTimeout(subT); subT = setTimeout(fitSub, 120); });
    addEventListener('load', fitSub);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSub);
  }

  /* ---------- FAQ (acordeón) ---------- */
  $$('.acc-item').forEach(item => {
    const btn = $('.acc-q', item);
    btn.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      $$('.acc-item.is-open').forEach(o => { o.classList.remove('is-open'); $('.acc-q', o).setAttribute('aria-expanded', 'false'); });
      if (open) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- Visor de imágenes: cualquier [data-lightbox="ruta"] se amplía ---------- */
  let lb;
  const closeLb = () => {
    if (!lb) return;
    lb.classList.remove('is-open');
    document.body.classList.remove('lb-lock');
    lb._opener?.focus?.({ preventScroll: true });
  };
  const openLb = (src, caption, opener) => {
    if (!lb) {
      lb = document.createElement('div');
      lb.className = 'lb';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Vista ampliada');
      lb.innerHTML = '<button class="lb-close" type="button" aria-label="Cerrar"><svg class="ic"><use href="#i-x"/></svg></button>'
        + '<figure><img alt=""><figcaption></figcaption></figure>';
      document.body.appendChild(lb);
      lb.addEventListener('click', e => { if (!e.target.closest('figure') || e.target.closest('.lb-close')) closeLb(); });
    }
    const img = $('img', lb);
    img.src = src;
    img.alt = caption || '';
    $('figcaption', lb).textContent = caption || '';
    lb._opener = opener;
    document.body.classList.add('lb-lock');
    requestAnimationFrame(() => lb.classList.add('is-open'));
    $('.lb-close', lb).focus({ preventScroll: true });
  };
  addEventListener('keydown', e => { if (e.key === 'Escape' && lb?.classList.contains('is-open')) closeLb(); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-lightbox]');
    if (!t) return;
    e.preventDefault();
    openLb(t.dataset.lightbox, t.dataset.caption, t);
  });

  /* ---------- Recorrido por la plataforma: pestañas + pantallazo (avanza solo hasta que el usuario interactúa) ---------- */
  $$('[data-tour]').forEach(tour => {
    const tabs = $$('.tour-tab', tour);
    const shots = $$('.tour-shots > img, .tour-shots > .mx-pane, .tour-shots > .su-pane', tour);
    const urlEl = $('.tour-url', tour);
    const stage = $('.tour-shots', tour);
    let cur = 0;
    let stopped = reduceMotion || tour.dataset.autoplay === 'off';   // sin avance automático si el usuario lo desactivó o la pieza es de exploración
    let visible = false;

    const syncAuto = () => {
      if (!stopped && visible) tour.dataset.auto = 'on';
      else tour.removeAttribute('data-auto');
    };
    const show = (i) => {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === cur;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      shots.forEach((s, k) => s.classList.toggle('is-on', k === cur));
      if (urlEl) urlEl.textContent = tabs[cur].dataset.label || '';
    };
    const userPick = (i) => { stopped = true; syncAuto(); show(i); };

    // el visor ocupa el alto de las pestañas: se fija el alto del estado más alto para que nada salte al cambiar de pestaña
    const list = $('.tour-tabs', tour);
    const fitTabs = () => {
      list.style.minHeight = '';
      if (tour.classList.contains('is-natural') || !matchMedia('(min-width: 981px)').matches) return;
      const keep = cur;
      let max = 0;
      tour.classList.add('is-measuring');
      tabs.forEach((_, k) => {
        tabs.forEach((o, j) => o.classList.toggle('is-on', j === k));
        max = Math.max(max, list.offsetHeight);
      });
      tabs.forEach((o, j) => o.classList.toggle('is-on', j === keep));
      list.style.minHeight = Math.ceil(max) + 'px';
      tour.classList.remove('is-measuring');
    };

    tabs.forEach((t, k) => {
      t.addEventListener('click', () => userPick(k));
      t.addEventListener('keydown', e => {
        const map = { ArrowDown: cur + 1, ArrowRight: cur + 1, ArrowUp: cur - 1, ArrowLeft: cur - 1, Home: 0, End: tabs.length - 1 };
        if (!(e.key in map)) return;
        e.preventDefault();
        userPick(map[e.key]);
        tabs[cur].focus();
      });
    });
    tour.addEventListener('animationend', e => { if (e.animationName === 'tour-fill' && !stopped) show(cur + 1); });
    tour.addEventListener('mouseenter', () => tour.setAttribute('data-paused', ''));
    tour.addEventListener('mouseleave', () => tour.removeAttribute('data-paused'));
    tour.addEventListener('focusin', () => tour.setAttribute('data-paused', ''));
    tour.addEventListener('focusout', () => tour.removeAttribute('data-paused'));

    const zoom = () => { if (shots[cur].tagName !== 'IMG') return; stopped = true; syncAuto(); openLb(shots[cur].currentSrc || shots[cur].src, tabs[cur].dataset.label, stage); };
    stage.addEventListener('click', zoom);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries.some(en => en.isIntersecting);
        syncAuto();
      }, { threshold: 0.4 }).observe(tour);
    }
    show(0);
    fitTabs();
    let tourT;
    addEventListener('resize', () => { clearTimeout(tourT); tourT = setTimeout(fitTabs, 150); });
    addEventListener('load', fitTabs);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTabs);
  });

  /* ---------- SAMAN HC · demostración del asistente virtual (chatbot en desarrollo) ----------
     Reproduce los guiones de <template data-step>: escribe el mensaje del paciente en la caja,
     muestra "escribiendo…" antes de cada respuesta y deja probar las consultas de ejemplo. */
  $$('[data-chatbot]').forEach(cb => {
    const body = $('.cb-body', cb), input = $('.cb-input', cb), text = $('.cb-text', cb), hint = $('.cb-hint', cb);
    const chips = $$('.cb-chip', cb);
    const placeholder = text.textContent;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let token = 0, busy = false, userTook = false;

    // fechas relativas a hoy (siempre en día hábil) para que la demo nunca muestre fechas pasadas
    const fLong = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
    const fMon = new Intl.DateTimeFormat('es-CO', { month: 'short' });
    const dayFrom = n => {
      const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n);
      while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
      return d;
    };
    const fillDates = root => $$('[data-d]', root).forEach(el => {
      const d = dayFrom(+el.dataset.d), f = el.dataset.f;
      el.textContent = f === 'day' ? d.getDate() : f === 'mon' ? fMon.format(d).replace('.', '') : fLong.format(d);
    });
    const toEnd = () => body.scrollTo({ top: body.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });
    const setChips = on => chips.forEach(c => { c.disabled = !on; });
    const resetInput = () => { text.textContent = placeholder; input.classList.remove('is-typing'); };

    async function typeInto(str, t) {
      input.classList.add('is-typing');
      for (let i = 1; i <= str.length; i++) {
        if (t !== token) return false;
        text.textContent = str.slice(0, i);
        await wait(26 + Math.random() * 34);
      }
      await wait(320);
      return t === token;
    }

    async function play(key, t, instant) {
      const tpl = $(`template[data-step="${key}"]`, cb);
      for (const n of tpl.content.children) {
        if (t !== token) return;
        const el = n.cloneNode(true);
        fillDates(el);
        if (!instant) {
          if (el.classList.contains('me')) {
            if (!await typeInto(el.textContent.trim(), t)) return;
            resetInput();
          } else {
            const dots = document.createElement('div');
            dots.className = 'cb-typing'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = '<i></i><i></i><i></i>';
            body.append(dots); toEnd();
            await wait(clamp(el.textContent.length * 15, 700, 1500));
            dots.remove();
            if (t !== token) return;
          }
        }
        body.append(el); toEnd();
        if (!instant) await wait(el.classList.contains('me') ? 380 : 520);
      }
    }

    async function ask(key) {
      if (busy) return;
      const t = token;
      busy = true; setChips(false); cb.classList.remove('is-invite');
      await play(key, t, reduceMotion);
      if (t !== token) return;
      busy = false; setChips(true);
      const c = chips.find(x => x.dataset.q === key);
      if (c) c.classList.add('is-done');
      if (userTook) cb.classList.add('is-invite');
    }

    async function start() {
      const t = ++token;
      body.textContent = ''; resetInput();
      chips.forEach(c => c.classList.remove('is-done'));
      cb.classList.remove('is-invite');
      busy = true; setChips(false); hint.textContent = 'Consultas de ejemplo';
      await play('intro', t, reduceMotion);
      if (t !== token) return;
      busy = false; setChips(true);
      if (reduceMotion) { await ask('cita'); hint.textContent = 'Toca una consulta para probarla'; cb.classList.add('is-invite'); return; }
      // demostración automática: dos consultas; luego la persona prueba las demás
      for (const k of ['cita', 'ordenes']) {
        await wait(1500);
        if (t !== token || userTook) return;
        await ask(k);
      }
      if (t !== token || userTook) return;
      hint.textContent = 'Toca una consulta para probarla';
      cb.classList.add('is-invite');
    }

    chips.forEach(c => c.addEventListener('click', () => {
      userTook = true;
      hint.textContent = 'Toca una consulta para probarla';
      ask(c.dataset.q);
    }));
    $('.cb-replay', cb).addEventListener('click', () => { userTook = false; busy = false; start(); });

    body.textContent = '';
    if ('IntersectionObserver' in window) {
      const cio = new IntersectionObserver(entries => {
        if (entries.some(en => en.isIntersecting)) { cio.disconnect(); start(); }
      }, { threshold: 0.35 });
      cio.observe(cb);
    } else start();
  });

  /* ---------- WhatsApp flotante: se abre un momento al cargar para invitar a escribir ---------- */
  const wa = $('.wa-float');
  if (wa && !reduceMotion) {
    setTimeout(() => wa.classList.add('is-hint'), 2600);
    setTimeout(() => wa.classList.remove('is-hint'), 8600);
  }

  /* ---------- Formularios: con data-endpoint se envían a enviar.php (producción); sin él, es maqueta ---------- */
  $$('[data-form]').forEach(form => {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const btn = $('[type="submit"]', form);
      let err = $('.form-error', form);
      if (err) err.hidden = true;
      const endpoint = form.dataset.endpoint;
      if (endpoint) {
        btn.disabled = true;
        try {
          const r = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
          const j = await r.json();
          if (!r.ok || !j.ok) throw new Error(j.error || 'envio');
        } catch (_) {
          if (!err) { err = document.createElement('p'); err.className = 'form-error'; err.setAttribute('role', 'alert'); btn.after(err); }
          err.textContent = 'No pudimos enviar tu solicitud. Inténtalo de nuevo o escríbenos por WhatsApp o al +57 300 677 0106.';
          err.hidden = false; btn.disabled = false;
          return;
        }
        btn.disabled = false;
      }
      $('.form-ok', form).hidden = false;
      form.reset();
    });
  });
})();
