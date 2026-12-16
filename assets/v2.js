(function () {
  var hd = document.querySelector('.hd');
  var secs = Array.prototype.slice.call(document.querySelectorAll('[data-theme]'));
  function tick() {
    if (!hd) return;
    hd.classList.toggle('solid', window.scrollY > 10);
    var y = 38, dark = false;
    for (var i = 0; i < secs.length; i++) {
      var r = secs[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y) { dark = secs[i].getAttribute('data-theme') === 'dark'; break; }
    }
    hd.classList.toggle('on-dark', dark);
  }
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);
  tick();

  var mb = document.querySelector('.menu-btn');
  if (mb) {
    mb.addEventListener('click', function () {
      var o = document.body.classList.toggle('menu-open');
      mb.setAttribute('aria-expanded', o ? 'true' : 'false');
    });
    document.querySelectorAll('.pills a').forEach(function (a) {
      a.addEventListener('click', function () { document.body.classList.remove('menu-open'); mb.setAttribute('aria-expanded', 'false'); });
    });
  }

  var els = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.14, rootMargin: '0px 0px -50px 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  var stage = document.querySelector('.stage');
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (stage && fine && !calm) {
    var items = stage.querySelectorAll('[data-depth]');
    stage.addEventListener('mousemove', function (e) {
      var r = stage.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      items.forEach(function (it) {
        var d = parseFloat(it.getAttribute('data-depth'));
        it.style.marginLeft = (x * d) + 'px';
        it.style.marginTop = (y * d) + 'px';
      });
    });
    stage.addEventListener('mouseleave', function () { items.forEach(function (it) { it.style.marginLeft = ''; it.style.marginTop = ''; }); });
  }

  var noHover = window.matchMedia && window.matchMedia('(hover: none)').matches;
  if (noHover && 'IntersectionObserver' in window) {
    var picks = document.querySelectorAll('.tc, .svc-row');
    var io2 = new IntersectionObserver(function (en) {
      en.forEach(function (e) { e.target.classList.toggle('is-on', e.isIntersecting); });
    }, { rootMargin: '-44% 0px -44% 0px', threshold: 0 });
    picks.forEach(function (el) { io2.observe(el); });
  }

  var sv = new URLSearchParams(window.location.search).get('servico');
  if (sv) { var bx = document.querySelector('input[name="servicos[]"][value="' + sv + '"]'); if (bx) bx.checked = true; }

  var wrap = document.querySelector('.rows-wrap');
  if (wrap && document.getAnimations) {
    var anims = function () {
      var out = [];
      wrap.querySelectorAll('.row').forEach(function (r) { r.getAnimations().forEach(function (a) { out.push(a); }); });
      return out;
    };
    var rate = 1, target = 1, raf = null, timer = null;
    var step = function () {
      rate += (target - rate) * 0.12;
      if (Math.abs(target - rate) < 0.02) rate = target;
      anims().forEach(function (a) { a.playbackRate = rate; });
      raf = rate === target ? null : requestAnimationFrame(step);
    };
    var go = function (t) { target = t; if (!raf) raf = requestAnimationFrame(step); };
    wrap.querySelectorAll('.rw-btn').forEach(function (b) {
      var dir = parseFloat(b.getAttribute('data-dir'));
      var holding = false;
      b.addEventListener('pointerdown', function (e) {
        holding = true; b.classList.add('held'); clearTimeout(timer); go(dir * 9);
      });
      var release = function () {
        if (!holding) return;
        holding = false; b.classList.remove('held');
        clearTimeout(timer); timer = setTimeout(function () { go(1); }, 500);
      };
      b.addEventListener('pointerup', release);
      b.addEventListener('pointerleave', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clearTimeout(timer); go(dir * 9); timer = setTimeout(function () { go(1); }, 700); }
      });
    });
  }

  var yr = document.querySelector('[data-year]');
  if (yr) yr.textContent = new Date().getFullYear();

  // Origem da visita (primeiro contato, guardado 90 dias neste navegador) e último artigo lido.
  // Vão em campos ocultos do formulário de contato e entram no CRM do painel. Nada vai para o Analytics.
  try {
    var LS = window.localStorage, agora = Date.now();
    var orig = JSON.parse(LS.getItem('js_origem') || 'null');
    if (!orig || agora - orig.em > 90 * 864e5) {
      var q = new URLSearchParams(location.search), ref = '';
      try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) { ref = ''; }
      if (ref === location.hostname.replace(/^www\./, '')) ref = '';
      orig = { em: agora, ref: ref, utm: [q.get('utm_source'), q.get('utm_medium'), q.get('utm_campaign')].filter(Boolean).join(' / '), entrada: location.pathname };
      LS.setItem('js_origem', JSON.stringify(orig));
    }
    var artigo = document.querySelector('.art[data-post-id]');
    if (artigo) LS.setItem('js_ultimo_artigo', JSON.stringify({ id: artigo.getAttribute('data-post-id'), t: artigo.getAttribute('data-post-titulo'), em: agora }));
    var fc = document.querySelector('form[name="contato"]');
    if (fc) {
      var ua = JSON.parse(LS.getItem('js_ultimo_artigo') || 'null');
      var poe = function (nome, valor) { var el = fc.querySelector('input[name="' + nome + '"]'); if (el) el.value = String(valor || '').slice(0, 200); };
      poe('origem_tecnica', [orig.ref ? 'veio de ' + orig.ref : 'acesso direto', orig.utm].filter(Boolean).join(' | '));
      poe('pagina_entrada', orig.entrada);
      if (ua && agora - ua.em < 60 * 864e5) poe('ultimo_artigo', ua.id + ' | ' + ua.t);
    }
  } catch (e) { /* navegador sem armazenamento: o formulário segue sem esses campos */ }
})();
