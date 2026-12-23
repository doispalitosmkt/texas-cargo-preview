/* Texas Cargo · interações
   GSAP 3.13 (ScrollTrigger, SplitText) + Lenis. Com "reduzir movimento" ativo,
   não há preloader, transições, scroll suave nem animações de scroll. */
(() => {
  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const motion = hasGSAP && !reduce;

  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  if (!motion) html.classList.remove('motion', 'is-loading', 'is-arriving');
  html.classList.add('motion-ready');

  if (hasGSAP) gsap.registerPlugin(ScrollTrigger, ...(window.SplitText ? [SplitText] : []));

  /* ---------- Scroll suave ---------- */
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const headerOffset = () => ($('[data-header]')?.offsetHeight || 0) + 16;
  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { offset: typeof target === 'number' ? 0 : -headerOffset(), duration: 1.4 });
    else if (typeof target === 'number') window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };

  /* ---------- Header ---------- */
  const header = $('[data-header]');
  let lastY = 0;
  let menuOpen = false;
  // Cor do header conforme a seção que está atrás dele, medida na hora: vale também com a seção de rolagem lateral, que fica presa na tela.
  const surfaces = $$('[data-surface]');
  const setTone = (surface) => header?.classList.toggle('on-dark', surface !== 'light');
  setTone(document.body.dataset.headerTone === 'dark' ? 'dark' : 'light');
  const updateTone = () => {
    const y = header.offsetHeight / 2;
    const behind = surfaces.filter((sec) => { const r = sec.getBoundingClientRect(); return r.top <= y && r.bottom > y; }).pop();
    if (behind) setTone(behind.dataset.surface);
  };
  const onScroll = (y) => {
    if (!header) return;
    updateTone();
    header.classList.toggle('is-scrolled', y > 24);
    header.classList.toggle('past-hero', y > 240);
    if (!menuOpen) header.classList.toggle('is-hidden', y > lastY && y > 240);
    lastY = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else addEventListener('scroll', () => onScroll(scrollY), { passive: true });
  onScroll(scrollY);

  /* ---------- Menu ---------- */
  const burger = $('[data-burger]');
  const menu = $('[data-menu]');
  let menuTl = null;
  if (menu) menu.inert = true;
  if (burger && menu && hasGSAP) {
    menuTl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
      .set(menu, { visibility: 'visible' })
      .fromTo('.menu__bg', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: reduce ? 0.01 : 0.9, ease: 'expo.inOut' })
      .fromTo('.menu__text', { yPercent: 110 }, { yPercent: 0, duration: reduce ? 0.01 : 1, stagger: 0.06 }, '-=.4')
      .fromTo('.menu__num, .menu__aside > *', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: reduce ? 0.01 : 0.7, stagger: 0.04 }, '<.15');
  }
  const toggleMenu = (open) => {
    if (!menu || !burger) return;
    menuOpen = open;
    burger.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    menu.inert = !open;
    html.classList.toggle('menu-open', open);
    header?.classList.remove('is-hidden');
    if (open) { lenis?.stop(); menuTl ? menuTl.timeScale(1).play() : (menu.style.visibility = 'visible'); }
    else { lenis?.start(); menuTl ? menuTl.timeScale(1.7).reverse() : (menu.style.visibility = 'hidden'); }
  };
  burger?.addEventListener('click', () => toggleMenu(!menuOpen));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) { toggleMenu(false); burger.focus(); } });
  matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches && menuOpen) toggleMenu(false); });

  /* ---------- Idioma (Google Tradutor, como o GTranslate do site atual) ---------- */
  const LANG_LABEL = { pt: 'PT', en: 'EN', es: 'ES', 'zh-CN': '简', 'zh-TW': '繁' };
  const currentLang = (document.cookie.match(/googtrans=\/pt\/([\w-]+)/) || [])[1] || 'pt';
  $$('[data-lang-current]').forEach((el) => { el.textContent = LANG_LABEL[currentLang] || 'PT'; });
  $$('[data-lang-set]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.langSet === currentLang)));
  const setLang = (lang) => {
    const value = lang === 'pt' ? '' : `/pt/${lang}`;
    const expires = lang === 'pt' ? 'expires=Thu, 01 Jan 1970 00:00:00 GMT;' : '';
    document.cookie = `googtrans=${value};${expires}path=/`;
    const domain = location.hostname.replace(/^www\./, '');
    if (domain.includes('.')) document.cookie = `googtrans=${value};${expires}path=/;domain=.${domain}`;
    location.reload();
  };
  $$('[data-lang-set]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.langSet)));
  const lang = $('[data-lang]');
  if (lang) {
    const btn = $('.lang__btn', lang);
    const close = () => { lang.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); const open = !lang.classList.contains('is-open'); lang.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); });
    document.addEventListener('click', (e) => { if (!lang.contains(e.target)) close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }
  if (currentLang !== 'pt') {
    window.tcTranslate = () => new google.translate.TranslateElement({ pageLanguage: 'pt', autoDisplay: false }, 'gt-el');
    const s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=tcTranslate';
    s.async = true;
    document.body.appendChild(s);
  }

  /* ---------- Links internos: âncoras e transição de página ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) {
      const target = url.hash === '#conteudo' ? 0 : $(decodeURIComponent(url.hash));
      if (target !== null) { e.preventDefault(); if (menuOpen) toggleMenu(false); scrollToTarget(target); }
      return;
    }
    if (!motion || /\.(xml|txt|jpg|jpeg|png|webp|pdf)$/i.test(url.pathname)) return;
    e.preventDefault();
    try { sessionStorage.setItem('tc-nav', '1'); } catch (_) {}
    gsap.set('.curtain', { transformOrigin: '50% 100%' });
    gsap.timeline({ onComplete: () => { location.href = url.href; } })
      .to('.curtain', { scaleY: 1, duration: 0.75, ease: 'expo.inOut' })
      .fromTo('.curtain__mark', { opacity: 0, y: 20 }, { opacity: 0.9, y: 0, duration: 0.4 }, '-=.3');
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted && hasGSAP) { gsap.set('.curtain', { scaleY: 0 }); html.classList.remove('is-arriving'); }
  });
  $$('[data-to-top]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); scrollToTarget(0); }));

  /* ---------- Formulários ---------- */
  $$('[data-form]').forEach((form) => {
    const status = $('.form__status', form);
    const stamp = $('input[name="_t"]', form);
    if (stamp) stamp.value = String(Date.now());
    const mailto = (data) => {
      const lines = [`Nome: ${data.nome || ''}`, `WhatsApp: ${data.whatsapp || ''}`, `E-mail: ${data.email || ''}`];
      if (data.mensagem) lines.push('', data.mensagem);
      const subject = `Contato pelo site${data.nome ? ` - ${data.nome}` : ''}`;
      location.href = `mailto:contato@tdatexas.com.br?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.classList.contains('is-busy')) return;
      if (!form.checkValidity()) {
        form.classList.add('was-validated');
        status.textContent = 'Confira os campos destacados.';
        $(':invalid', form)?.focus();
        return;
      }
      const data = Object.fromEntries(new FormData(form));
      const done = (msg) => {
        form.classList.add('is-sent'); form.classList.remove('was-validated'); status.textContent = msg; form.reset();
        if (stamp) stamp.value = String(Date.now());
        if (window.dataLayer) window.dataLayer.push({ event: 'form_submit_ok', form_origem: data.origem || '' });
      };
      // Plano B: se o backend não responder, abre o e-mail do visitante com a mensagem pronta.
      const fallback = () => {
        mailto(data);
        status.textContent = 'Abrimos seu e-mail com a mensagem pronta. Se nada abrir, escreva para contato@tdatexas.com.br.';
      };
      if (!form.dataset.endpoint) { fallback(); return; }
      form.classList.add('is-busy'); form.setAttribute('aria-busy', 'true');
      status.textContent = 'Enviando…';
      fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(async (r) => {
          const json = await r.json().catch(() => null);
          if (r.ok && json && json.ok) return done(json.message || 'Mensagem enviada. Em breve entraremos em contato.');
          if ((r.status === 422 || r.status === 429) && json && json.message) { status.textContent = json.message; return; }
          fallback();
        })
        .catch(fallback)
        .finally(() => { form.classList.remove('is-busy'); form.removeAttribute('aria-busy'); });
    });
  });

  /* ---------- Compartilhar: copiar link ---------- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const out = $('.share__copied');
    try { await navigator.clipboard.writeText(b.dataset.copy); if (out) out.textContent = 'Link copiado.'; }
    catch (_) { if (out) out.textContent = b.dataset.copy; }
  }));

  /* ---------- Blog: filtros e "carregar mais" ---------- */
  const grid = $('[data-post-grid]');
  if (grid) {
    const cards = $$('.post-card', grid);
    const featured = $('.post-featured');
    const more = $('[data-load-more]');
    const PAGE = 9;
    let shown = PAGE;
    let filter = 'all';
    const apply = (animate) => {
      let n = 0;
      const visible = [];
      cards.forEach((c) => {
        const match = filter === 'all' || c.dataset.cat === filter;
        const show = match && (filter !== 'all' || n < shown);
        if (match) n += 1;
        const wasHidden = c.hidden;
        c.hidden = !show;
        if (show && (animate || wasHidden)) visible.push(c);
      });
      if (featured) featured.hidden = !(filter === 'all' || featured.dataset.cat === filter);
      if (more) more.hidden = !(filter === 'all' && shown < cards.length);
      if (hasGSAP) {
        if (animate && visible.length) gsap.fromTo(visible, { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: motion ? 0.8 : 0.01, stagger: 0.05, ease: 'expo.out', overwrite: true });
        ScrollTrigger.refresh();
      }
    };
    const select = (b) => {
      filter = b.dataset.filter;
      $$('[data-filter]').forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
    };
    $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
      select(b);
      const url = new URL(location.href);
      if (filter === 'all') url.searchParams.delete('categoria'); else url.searchParams.set('categoria', filter);
      history.replaceState(null, '', url);
      apply(true);
    }));
    // /blog/?categoria=slug (também usado pelos redirecionamentos de /category/slug/ do WordPress antigo)
    const fromUrl = new URLSearchParams(location.search).get('categoria');
    const initial = fromUrl && $$('[data-filter]').find((b) => b.dataset.filter === fromUrl);
    if (initial) select(initial);
    more?.addEventListener('click', () => { shown += PAGE; apply(true); });
    apply(false);
  }

  if (!hasGSAP) return;

  /* ---------- Contadores (também sem movimento: mostram o valor final) ---------- */
  const counters = $$('[data-count]');

  if (!motion) {
    $$('[data-split], [data-hero-title]').forEach((el) => { el.style.visibility = 'visible'; });
    return;
  }

  /* =========================================================
     Daqui em diante: só com movimento ativo
     ========================================================= */

  /* ---------- Preloader / chegada ---------- */
  const intro = new Promise((resolve) => {
    if (html.classList.contains('is-loading')) {
      lenis?.stop();
      const year = $('[data-preloader-year]');
      const counter = { y: 1984 };
      const end = new Date().getFullYear();
      gsap.timeline({
        onComplete: () => { html.classList.remove('is-loading'); try { sessionStorage.setItem('tc-seen', '1'); } catch (_) {} lenis?.start(); ScrollTrigger.refresh(); },
      })
        .from('.preloader__mark', { yPercent: 60, opacity: 0, duration: 0.8, ease: 'expo.out' })
        .from('.preloader__label', { opacity: 0, y: 12, duration: 0.6 }, '<.1')
        .to(counter, { y: end, duration: 1.5, ease: 'power2.inOut', onUpdate: () => { year.textContent = Math.round(counter.y); } }, '<')
        .to('.preloader__bar span', { scaleX: 1, duration: 1.5, ease: 'power2.inOut' }, '<')
        .to('.preloader__inner', { yPercent: -40, opacity: 0, duration: 0.6, ease: 'power3.in' }, '+=.2')
        .to('.preloader', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, '-=.2')
        .call(resolve, null, '-=.55');
    } else if (html.classList.contains('is-arriving')) {
      try { sessionStorage.removeItem('tc-nav'); } catch (_) {}
      gsap.to('.curtain', {
        scaleY: 0, transformOrigin: '50% 0%', duration: 0.95, ease: 'expo.inOut', delay: 0.05,
        onComplete: () => html.classList.remove('is-arriving'),
      });
      gsap.delayedCall(0.4, resolve);
    } else {
      resolve();
    }
  });

  /* ---------- Cursor ---------- */
  if (finePointer) {
    html.classList.add('has-cursor');
    const cursor = $('.cursor');
    const label = $('.cursor__label');
    const xTo = gsap.quickTo(cursor, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(cursor, 'y', { duration: 0.5, ease: 'power3' });
    addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); cursor.classList.add('is-visible'); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('is-visible'));
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor], a, button, label, input, textarea, select, [role="button"]');
      const text = t?.dataset.cursor || '';
      cursor.classList.toggle('is-label', !!text);
      cursor.classList.toggle('is-hover', !!t && !text);
      if (text) label.textContent = text;
    });
  }

  /* ---------- Botões magnéticos ---------- */
  if (finePointer) {
    $$('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.7, ease: 'elastic.out(1, .4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.7, ease: 'elastic.out(1, .4)' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.28);
        yTo((e.clientY - r.top - r.height / 2) * 0.4);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- Textos ---------- */
  const splitLines = (el, vars = {}) => {
    if (!window.SplitText) { el.style.visibility = 'visible'; return; }
    SplitText.create(el, {
      type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true,
      onSplit(self) {
        gsap.set(el, { visibility: 'visible' });
        return gsap.from(self.lines, { yPercent: 115, duration: 1.15, ease: 'expo.out', stagger: 0.09, ...vars });
      },
    });
  };
  $$('[data-split]').forEach((el) => splitLines(el, { scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));

  if (window.SplitText) {
    $$('[data-fill]').forEach((el) => {
      SplitText.create(el, {
        type: 'words', wordsClass: 'w', autoSplit: true,
        onSplit(self) {
          return gsap.fromTo(self.words, { opacity: 0.16 }, {
            opacity: 1, ease: 'none', stagger: 0.1,
            scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: true },
          });
        },
      });
    });
  }

  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%', once: true,
    onEnter: (batch) => gsap.to(batch.filter((b) => !b.hidden), { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09, overwrite: true }),
  });

  $$('[data-reveal-img]').forEach((fig) => {
    const img = $('img', fig);
    gsap.timeline({ scrollTrigger: { trigger: fig, start: 'top 86%', once: true } })
      .fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
      .from(img, { scale: 1.3, duration: 1.9, ease: 'expo.out' }, '<.15');
  });

  $$('[data-parallax]').forEach((el) => {
    gsap.fromTo(el, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  counters.forEach((el) => {
    const end = Number(el.dataset.count);
    const o = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 88%', once: true,
      onEnter: () => gsap.to(o, { v: end, duration: 2.4, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('pt-BR'); } }),
    });
  });

  /* ---------- Entradas de hero (esperam preloader/cortina) ---------- */
  const heroTitle = $('[data-hero-title]');
  const heroFades = $$('[data-hero-fade]');
  const pageHeroImg = $('.page-hero__media img');
  if (pageHeroImg) gsap.set(pageHeroImg, { scale: 1.22 });
  intro.then(() => {
    const tl = gsap.timeline();
    if (heroTitle) {
      if (window.SplitText) {
        const split = SplitText.create(heroTitle, { type: 'lines,words,chars', mask: 'lines', linesClass: 'line', wordsClass: 'hw' });
        gsap.set(heroTitle, { visibility: 'visible' });
        // Na Home, ao terminar volta a ser texto normal: o título tem duas ou três linhas conforme a largura da janela.
        const isHome = heroTitle.classList.contains('hero-home__title');
        tl.from(split.chars, {
          yPercent: 120, rotate: 6, duration: 1.3, ease: 'expo.out', stagger: 0.022,
          onComplete: () => { if (isHome) { split.revert(); heroTitle.style.visibility = 'visible'; } },
        }, 0);
      } else {
        gsap.set(heroTitle, { visibility: 'visible' });
      }
    }
    if (pageHeroImg) tl.to(pageHeroImg, { scale: 1, duration: 2.4, ease: 'expo.out' }, 0);
    if (heroFades.length) tl.to(heroFades, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1 }, 0.35);
  });

  /* ---------- Home: faixa do hero que se expande ---------- */
  const band = $('[data-hero-band]');
  if (band) {
    const clip = $('.hero-band__clip', band);
    const img = $('img', clip);
    // Começa alinhada com o conteúdo e vai até as bordas da tela.
    const wrap = $('.hero-home .wrap');
    gsap.fromTo(clip, { clipPath: () => { const x = wrap.getBoundingClientRect().left; return `inset(0px ${x}px 0px ${x}px round 28px)`; } }, {
      clipPath: 'inset(0px 0px 0px 0px round 0px)', ease: 'none',
      scrollTrigger: { trigger: band, start: 0, end: 'top 12%', scrub: true, invalidateOnRefresh: true },
    });
    gsap.fromTo(img, { scale: 1.18, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none', scrollTrigger: { trigger: band, start: 0, end: 'bottom top', scrub: true } });
    const title = $('.hero-home__title');
    if (title) gsap.to(title, { yPercent: -18, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: band, start: 0, end: 'top 12%', scrub: true } });
  }

  /* ---------- Heros internos: parallax ---------- */
  const pageHero = $('.page-hero');
  if (pageHero) {
    gsap.to('.page-hero__media', { yPercent: 22, ease: 'none', scrollTrigger: { trigger: pageHero, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.page-hero__content', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: pageHero, start: 'top top', end: 'bottom 20%', scrub: true } });
  }

  /* ---------- Marquee com velocidade do scroll ---------- */
  $$('[data-marquee]').forEach((m) => {
    const track = $('.marquee__track', m);
    const loop = gsap.to(track, { xPercent: -50, duration: 32, ease: 'none', repeat: -1 });
    loop.totalTime(loop.duration() * 200);
    let dir = 1;
    let speed = 1;
    gsap.ticker.add(() => {
      const v = lenis ? lenis.velocity : 0;
      if (v > 0.5) dir = 1; else if (v < -0.5) dir = -1;
      const target = dir * (1 + Math.min(Math.abs(v) * 0.22, 7));
      speed += (target - speed) * 0.08;
      loop.timeScale(speed);
    });
  });

  /* ---------- Home: rolagem horizontal ---------- */
  const hs = $('[data-hscroll]');
  if (hs) {
    gsap.matchMedia().add('(min-width: 1024px) and (min-height: 600px)', () => {
      const track = $('[data-hscroll-track]', hs);
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: hs, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      gsap.to($('.hscroll__progress span', hs), { scaleX: 1, ease: 'none', scrollTrigger: { trigger: hs, start: 'top top', end: () => `+=${dist()}`, scrub: true, invalidateOnRefresh: true } });
      // Posição final (em % da tela) da borda esquerda do card quando a rolagem horizontal termina.
      // Os últimos cards param à direita de 55%, então a entrada deles precisa terminar antes.
      const finalPct = (card) => {
        const tr = track.getBoundingClientRect();
        const natural = tr.left - gsap.getProperty(track, 'x');
        return ((natural + card.getBoundingClientRect().left - tr.left - dist()) / innerWidth) * 100;
      };
      $$('.benefit', hs).forEach((card) => {
        gsap.from(card, {
          yPercent: 18, rotate: 5, ease: 'none',
          scrollTrigger: {
            trigger: card, containerAnimation: tween, start: 'left right', scrub: true, invalidateOnRefresh: true,
            end: () => `left ${Math.min(97, Math.max(55, Math.ceil(finalPct(card)) + 3))}%`,
          },
        });
      });
      const img = $('.hscroll__image img', hs);
      if (img) gsap.fromTo(img, { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
    });
  }

  /* ---------- Sonhar grande: imagem entra pela esquerda ---------- */
  const dream = $('.dream__media');
  if (dream) {
    gsap.fromTo(dream, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: dream, start: 'top 80%', once: true } });
    gsap.fromTo($('img', dream), { xPercent: -6 }, { xPercent: 4, ease: 'none', scrollTrigger: { trigger: dream.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* ---------- Serviços: prévia de imagem no índice ---------- */
  const preview = $('.preview-float');
  if (preview && finePointer) {
    const pImg = $('img', preview);
    const xTo = gsap.quickTo(preview, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(preview, 'y', { duration: 0.6, ease: 'power3' });
    $$('[data-preview]').forEach((a) => {
      a.addEventListener('pointerenter', (e) => {
        pImg.src = a.dataset.preview;
        gsap.set(preview, { x: e.clientX, y: e.clientY });
        gsap.to(preview, { opacity: 1, scale: 1, rotate: -3, duration: 0.6, ease: 'expo.out' });
      });
      a.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); });
      a.addEventListener('pointerleave', () => gsap.to(preview, { opacity: 0, scale: 0.85, rotate: 0, duration: 0.4, ease: 'power3.out' }));
    });
  }

  /* ---------- Serviços: cartões empilhados ---------- */
  const svcs = $$('.svc');
  if (svcs.length) {
    gsap.matchMedia().add('(min-width: 900px) and (min-height: 700px)', () => {
      svcs.forEach((card, i) => {
        const next = svcs[i + 1];
        if (!next) return;
        const st = { trigger: next, start: 'top bottom', end: 'top top+=24', scrub: true };
        gsap.to($('.svc__inner', card), { scale: 0.92, ease: 'none', scrollTrigger: st });
        gsap.to($('.svc__shade', card), { opacity: 0.6, ease: 'none', scrollTrigger: { ...st } });
      });
    });
    svcs.forEach((card) => {
      gsap.from($$('.svc__list li', card), { opacity: 0, x: 24, duration: 0.8, ease: 'expo.out', stagger: 0.04, scrollTrigger: { trigger: $('.svc__list', card), start: 'top 85%', once: true } });
      const img = $('.svc__media img', card);
      if (img) gsap.fromTo(img, { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'top top', scrub: true } });
    });
  }

  /* ---------- Sobre: mapa com rotas ---------- */
  const world = $('[data-world]');
  if (world) {
    const routes = $$('.route', world);
    const tl = gsap.timeline({ scrollTrigger: { trigger: world, start: 'top 72%', once: true } });
    tl.from($$('.hub-group', world), { scale: 0, transformOrigin: '50% 50%', duration: 0.7, stagger: 0.07, ease: 'back.out(2.2)' })
      .fromTo(routes, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, stagger: 0.14, ease: 'power2.inOut' }, '<.2')
      .from($$('.route--dash, .packet', world), { opacity: 0, duration: 0.8, stagger: 0.05 }, '-=.6')
      .from($$('.world__label', world), { opacity: 0, y: 10, duration: 0.6, stagger: 0.08, ease: 'expo.out' }, '-=1.2');
    gsap.to($$('.route--dash', world), { strokeDashoffset: -24, duration: 1.1, ease: 'none', repeat: -1 });
    gsap.fromTo($('img', world), { scale: 1.08 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: world, start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* ---------- Artigo: progresso de leitura e sumário ativo ---------- */
  const prose = $('.prose');
  const progress = $('.read-progress span');
  if (prose && progress) gsap.to(progress, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: prose, start: 'top 30%', end: 'bottom 70%', scrub: true } });
  const tocLinks = $$('.toc a');
  tocLinks.forEach((a) => {
    const h = $(decodeURIComponent(a.hash));
    if (!h) return;
    ScrollTrigger.create({
      trigger: h, start: 'top 40%', endTrigger: prose, end: 'bottom 40%',
      onToggle: (self) => { if (self.isActive) tocLinks.forEach((x) => x.classList.toggle('is-active', x === a)); },
    });
  });

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
