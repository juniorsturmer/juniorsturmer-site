// Indicador de serviço da página Serviços (PT e EN).
// A pessoa escreve o que precisa, a IA (/api/indicador) indica o serviço e o cartão abre na própria tela.
// Se a IA não responder, uma reserva por palavras-chave garante uma indicação.
(function () {
  var root = document.getElementById('indicador');
  if (!root) return;

  var EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  var T = EN ? {
    sv: {
      diagnostico: { no: '01', nome: 'Brand diagnosis', ancora: '#brand-diagnosis', cta: 'I want a diagnosis' },
      estrategia: { no: '02', nome: 'Strategy and positioning', ancora: '#strategy-and-positioning', cta: 'I want direction for my brand' },
      identidade: { no: '03', nome: 'Visual identity', ancora: '#visual-identity', cta: 'I want a new identity' },
      experiencias: { no: '04', nome: 'Brand experiences', ancora: '#brand-experiences', cta: 'I want to create an experience' }
    },
    contato: '/en/contact/?servico=',
    ex: ['Tell me, in your own words, what your brand needs today', 'E.g.: my brand looks smaller than my company', 'E.g.: we go to trade shows and our booth gets lost', 'E.g.: every salesperson pitches the company differently', 'E.g.: I am starting a company and want to get it right', 'E.g.: something is holding us back, but I cannot say what'],
    exCurto: 'Tell me what your brand needs',
    foco: 'Write it like you were telling me. Press Enter to see the suggestion.',
    curto: 'Tell me a bit more. One sentence about where the company is already helps.',
    lendo: 'Reading what you wrote...',
    kOk: 'From what you told me, the best place to start is', kVago: 'Hard to say for sure yet, but the best place to start is', kFora: 'That is a bit outside what I do',
    tambem: 'It can also come next:', ver: 'See what is included', mesmo: 'I want to talk anyway', denovo: 'Write again',
    local: {
      fora: 'That is not really what I do day to day. But if results are not coming, it is worth checking first whether the problem is in the brand, and the diagnosis is the best place to start.',
      vago: 'When it is still unclear where the knot is, the best start is understanding how your brand is doing today. The diagnosis shows what works, what is stuck and what to do first.',
      diagnostico: 'From what you told me, the first step is understanding what is going on with your brand before changing anything. The diagnosis shows where it loses strength and where to begin.',
      estrategia: 'It sounds like the company has already changed and the brand needs a clear direction: what it stands for, who it talks to and how it stands apart. That is what strategy sets.',
      identidade: 'What you described calls for a visual system that matches the size of your company, built from the business and ready to work everywhere.',
      experiencias: 'You are talking about making people live the brand. I build the concept and the creative direction of the experience together with your team.'
    }
  } : {
    sv: {
      diagnostico: { no: '01', nome: 'Diagnóstico de marca', ancora: '#diagnostico-de-marca', cta: 'Quero um diagnóstico' },
      estrategia: { no: '02', nome: 'Estratégia e posicionamento', ancora: '#estrategia-e-posicionamento', cta: 'Quero direção pra minha marca' },
      identidade: { no: '03', nome: 'Identidade visual', ancora: '#identidade-visual', cta: 'Quero uma nova identidade' },
      experiencias: { no: '04', nome: 'Experiências de marca', ancora: '#experiencias-de-marca', cta: 'Quero criar uma experiência' }
    },
    contato: '/contato/?servico=',
    ex: ['Me conta, do seu jeito, o que a sua marca precisa hoje', 'Ex.: minha marca parece menor do que a empresa', 'Ex.: vamos pra uma feira e o estande sempre se perde', 'Ex.: cada vendedor apresenta a empresa de um jeito', 'Ex.: estou abrindo uma empresa e quero começar certo', 'Ex.: sinto que algo trava, mas não sei dizer o quê'],
    exCurto: 'Me conta o que a sua marca precisa',
    foco: 'Escreva como se estivesse me contando. Enter pra ver a sugestão.',
    curto: 'Me conta um pouco mais. Uma frase sobre o momento da empresa já ajuda.',
    lendo: 'Lendo o que você escreveu...',
    kOk: 'Pelo que você contou, o melhor começo é', kVago: 'Ainda não dá pra cravar, mas o melhor começo é', kFora: 'Isso foge um pouco do que eu faço',
    tambem: 'Também pode entrar depois:', ver: 'Ver o que entra', mesmo: 'Quero conversar mesmo assim', denovo: 'Escrever de novo',
    local: {
      fora: 'Isso não é bem o que eu faço no dia a dia. Mas se o resultado não vem, vale entender antes se o problema está na marca, e aí o diagnóstico é o melhor começo.',
      vago: 'Quando ainda não está claro onde está o nó, o melhor começo é entender como a sua marca está hoje. O diagnóstico mostra o que funciona, o que trava e o que fazer primeiro.',
      diagnostico: 'Pelo que você contou, o primeiro passo é entender o que está acontecendo com a sua marca antes de mexer em qualquer coisa. O diagnóstico mostra onde ela perde força e por onde começar.',
      estrategia: 'Parece que a empresa já mudou e a marca precisa de um norte claro: o que ela defende, pra quem fala e como se diferencia. É isso que a estratégia organiza.',
      identidade: 'O que você descreveu pede um sistema visual à altura da empresa, construído a partir do negócio e pronto pra funcionar em todo lugar.',
      experiencias: 'Você está falando de fazer as pessoas viverem a marca. Eu construo o conceito e a direção criativa da experiência junto com a sua equipe.'
    }
  };
  var SV = T.sv;

  var ring = root.querySelector('.mt-ring');
  var form = root.querySelector('.mt-f');
  var q = root.querySelector('.mt-q');
  var ph = root.querySelector('.mt-ph');
  var hint = root.querySelector('.mt-hint');
  var res = root.querySelector('.mt-r');
  var slot = res.firstElementChild;
  var pills = document.querySelectorAll('.svc-index a');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = window.matchMedia && window.matchMedia('(max-width: 600px)');

  /* ---------- Contorno vivo: a luz corre pela borda em velocidade constante ----------
     Calcula o perímetro real do campo e move a luz quadro a quadro, em px.
     Não depende de pathLength nem de animação SVG nativa, que o Safari trata diferente. */
  var rects = Array.prototype.slice.call(root.querySelectorAll('.mt-lt rect'));
  var VOLTA = 5200, CABECA = 30;            /* ms por volta; ponta da luz em % do contorno */
  var per = 0, pos = 0, rate = calm ? .45 : 1, goal = rate, visivel = true, ultimo = 0;
  function layoutLuz() {
    var w = form.offsetWidth, h = form.offsetHeight;
    if (!w || !h) return;
    var rw = w - 1.5, rh = h - 1.5, r = Math.min(28, h / 2) - .75;
    per = 2 * (rw - 2 * r) + 2 * (rh - 2 * r) + 2 * Math.PI * r;
    root.querySelectorAll('.mt-lt').forEach(function (s) { s.setAttribute('viewBox', '0 0 ' + w + ' ' + h); });
    rects.forEach(function (el) {
      var L = parseFloat(el.getAttribute('data-l')) / 100 * per;
      el.setAttribute('x', .75); el.setAttribute('y', .75);
      el.setAttribute('width', rw); el.setAttribute('height', rh);
      el.setAttribute('rx', r); el.setAttribute('ry', r);
      el.setAttribute('stroke-dasharray', L.toFixed(2) + ' ' + (per - L).toFixed(2));
      el._L = L;
    });
    desenhar();
  }
  function desenhar() {
    if (!per) return;
    var cab = (pos + CABECA / 100) * per;
    rects.forEach(function (el) { el.setAttribute('stroke-dashoffset', (el._L - cab).toFixed(2)); });
  }
  function quadro(t) {
    if (ultimo) {
      var dt = Math.min(t - ultimo, 64);
      rate += (goal - rate) * Math.min(1, dt / 260);
      pos = (pos + dt / VOLTA * rate) % 1;
      desenhar();
    }
    ultimo = t;
    if (visivel) requestAnimationFrame(quadro); else ultimo = 0;
  }
  function velocidade(v) { goal = calm ? Math.min(v, 1) * .45 : v; }
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (en) {
      var era = visivel; visivel = en[0].isIntersecting;
      if (visivel && !era) requestAnimationFrame(quadro);
    }).observe(root);
  }
  if (window.ResizeObserver) { var roLuz = new ResizeObserver(layoutLuz); roLuz.observe(form); }
  window.addEventListener('load', layoutLuz);
  layoutLuz(); requestAnimationFrame(quadro);

  /* ---------- Texto de exemplo que alterna ---------- */
  var exI = 0;
  function exemplo() { return narrow && narrow.matches && exI === 0 ? T.exCurto : T.ex[exI]; }
  ph.textContent = exemplo();
  function cycle() {
    if (q.value || document.activeElement === q || (narrow && narrow.matches)) return;
    ph.classList.add('off');
    setTimeout(function () { exI = (exI + 1) % T.ex.length; ph.textContent = exemplo(); if (!q.value) ph.classList.remove('off'); }, 350);
  }
  if (!calm) setInterval(cycle, 3600);

  function sync() {
    ring.classList.toggle('has', q.value.length > 0);
    q.style.height = 'auto';
    q.style.height = Math.min(q.scrollHeight, 132) + 'px';
    if (hint.classList.contains('warn') && q.value.trim().split(/\s+/).length >= 3) setHint('');
  }
  function setHint(t, warn) { hint.textContent = t; hint.classList.toggle('warn', !!warn); }
  function shake() { ring.classList.remove('shake'); void ring.offsetWidth; ring.classList.add('shake'); }

  q.addEventListener('input', sync);
  q.addEventListener('focus', function () {
    if (!q.value) { exI = 0; ph.textContent = exemplo(); ph.classList.remove('off'); }
    if (!hint.textContent) setHint(T.foco);
    if (!busy) velocidade(1.35);
  });
  q.addEventListener('blur', function () {
    if (!hint.classList.contains('warn') && !busy) setHint('');
    if (!busy) velocidade(1);
  });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });

  var busy = false;
  function submit() {
    if (busy) return;
    var txt = q.value.trim();
    if (!txt) { shake(); q.focus(); return; }
    if (txt.length < 12 || txt.split(/\s+/).length < 3) { shake(); setHint(T.curto, true); q.focus(); return; }
    busy = true; root.classList.add('busy'); ring.classList.add('busy'); velocidade(3.2); setHint(T.lendo);
    fechar();
    var t0 = Date.now();
    ask(txt).then(null, function () { return local(txt); }).then(function (v) {
      /* um respiro mínimo pra luz aparecer, mesmo quando a resposta é instantânea */
      setTimeout(function () {
        show(v);
        busy = false; root.classList.remove('busy'); ring.classList.remove('busy');
        velocidade(document.activeElement === q ? 1.35 : 1); setHint('');
      }, Math.max(0, 700 - (Date.now() - t0)));
    });
  }

  function ask(txt) {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    return fetch('/api/indicador', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto: txt.slice(0, 600), lang: EN ? 'en' : 'pt' }),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (v) {
      if (!v || typeof v.motivo !== 'string' || !v.motivo) throw new Error('formato');
      if (v.principal && !SV[v.principal]) v.principal = null;
      if (v.complemento && !SV[v.complemento]) v.complemento = null;
      v.fonte = 'ia';
      return v;
    }, function (e) { clearTimeout(t); throw e; });
  }

  /* ---------- Reserva local por palavras-chave ---------- */
  var KW = {
    diagnostico: ['não sei', 'nao sei', 'trava', 'por onde começar', 'indicação', 'indicacao', 'preço', 'preco', 'mais barato', 'cobra menos', 'concorr', 'diferencial', 'percep', 'diagnóst', 'diagnost', 'perdendo', 'price', 'cheaper', 'competitor', 'stuck', "don't know", 'where to start'],
    estrategia: ['posicion', 'estratég', 'estrateg', 'cresce', 'mercado novo', 'novo mercado', 'produto', 'unidade', 'arquitetura', 'tom de voz', 'mensagem', 'propósito', 'proposito', 'cada um', 'história antiga', 'comunica', 'público', 'publico', 'território', 'positioning', 'strategy', 'new market', 'grow', 'message', 'audience'],
    identidade: ['logo', 'identidade', 'visual', 'cores', 'tipografia', 'manual', 'rebrand', 'nova marca', 'marca nova', 'nome novo', 'fusão', 'fusao', 'embalagem', 'fachada', 'frota', 'uniforme', 'abrindo', 'nascendo', 'menor do que', 'identity', 'colors', 'packaging', 'new name', 'merger', 'starting'],
    experiencias: ['evento', 'feira', 'estande', 'stand', 'ativação', 'ativacao', 'collab', 'parceria', 'relacionamento', 'encontro', 'convenção', 'lançamento', 'experiência', 'experiencia', 'event', 'trade show', 'booth', 'activation', 'experience']
  };
  var FORA = ['tráfego', 'trafego', 'anúncio', 'anuncio', 'ads', 'social media', 'gestão de redes', 'postagens', 'seo', 'site novo', 'criar um site', 'aplicativo', 'website', 'paid traffic'];
  function local(txt) {
    var t = txt.toLowerCase(), best = null, bs = 0, second = null, ss = 0;
    Object.keys(KW).forEach(function (k) {
      var s = 0; KW[k].forEach(function (w) { if (t.indexOf(w) > -1) s++; });
      if (s > bs) { second = best; ss = bs; best = k; bs = s; } else if (s > ss) { second = k; ss = s; }
    });
    var fora = FORA.some(function (w) { return t.indexOf(w) > -1; });
    if (fora && bs === 0) return { status: 'fora', principal: 'diagnostico', complemento: null, motivo: T.local.fora, fonte: 'local' };
    if (!best) return { status: 'vago', principal: 'diagnostico', complemento: null, motivo: T.local.vago, fonte: 'local' };
    return { status: 'ok', principal: best, complemento: ss > 0 ? second : null, motivo: T.local[best], fonte: 'local' };
  }

  /* ---------- Cartão do resultado ---------- */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  var ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

  function fechar() { res.classList.remove('open'); pills.forEach(function (p) { p.classList.remove('is-match'); }); }

  function show(v) {
    var s = v.principal ? SV[v.principal] : null;
    var card = el('div', 'mt-card');
    card.appendChild(el('span', 'mt-k', v.status === 'fora' ? T.kFora : v.status === 'vago' ? T.kVago : T.kOk));

    var main = el('div', 'mt-main');
    if (s) main.appendChild(el('i', 'mt-no', s.no));
    var body = el('div');
    if (s) body.appendChild(el('h3', 'mt-t', s.nome));
    body.appendChild(el('p', 'mt-why', v.motivo));
    main.appendChild(body);
    card.appendChild(main);

    if (v.complemento && SV[v.complemento] && v.complemento !== v.principal) {
      var c = SV[v.complemento];
      var also = el('div', 'mt-also');
      also.appendChild(el('span', null, T.tambem));
      var a = el('a'); a.href = c.ancora;
      a.appendChild(el('i', null, c.no)); a.appendChild(document.createTextNode(c.nome));
      also.appendChild(a);
      card.appendChild(also);
    }

    var acts = el('div', 'mt-acts');
    var cta = el('a', 'btn btn-lime btn-sm');
    cta.href = T.contato + (v.principal || 'nao-sei');
    cta.appendChild(document.createTextNode(s && v.status !== 'fora' ? s.cta : T.mesmo));
    var ar = el('span', 'ar'); ar.innerHTML = ARROW; cta.appendChild(ar);
    cta.addEventListener('click', function () { track('indicador_contato', { servico: v.principal || 'nenhum' }); });
    acts.appendChild(cta);
    if (s) { var l = el('a', 'mt-lnk', T.ver); l.href = s.ancora; acts.appendChild(l); }
    var again = el('button', 'mt-again', T.denovo); again.type = 'button';
    again.addEventListener('click', function () { fechar(); q.value = ''; sync(); q.focus(); });
    acts.appendChild(again);
    card.appendChild(acts);

    slot.innerHTML = ''; slot.appendChild(card);
    requestAnimationFrame(function () { requestAnimationFrame(function () { res.classList.add('open'); }); });
    pills.forEach(function (p) { p.classList.toggle('is-match', !!s && p.getAttribute('href') === s.ancora); });

    setTimeout(function () {
      var cr = card.getBoundingClientRect();
      if (cr.bottom > window.innerHeight || root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }, calm ? 0 : 450);

    track('indicador_servico', { servico: v.principal || 'nenhum', status: v.status, fonte: v.fonte });
  }

  function track(nome, params) { if (typeof window.gtag === 'function') window.gtag('event', nome, params); }

  /* Mesma largura da linha de pílulas, quando ela cabe numa linha só */
  function fit() {
    if (!pills.length) return;
    var a = pills[0].getBoundingClientRect(), b = pills[pills.length - 1].getBoundingClientRect();
    root.style.maxWidth = (Math.abs(a.top - b.top) < 4 && b.right - a.left > 520) ? Math.round(b.right - a.left) + 'px' : '';
  }
  window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  fit();
  sync();
})();
