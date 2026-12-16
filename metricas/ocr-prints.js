/* Painel de métricas | leitura de prints no navegador (sem IA)
   Usada na newsletter quando a leitura por IA não está disponível (chave ausente, recusada ou sem crédito).
   Roda o Tesseract.js (arquivos em /metricas/ocr/, copiados no build) e monta a leitura pela posição
   das palavras: no LinkedIn, cada número grande fica logo acima do seu rótulo ("1.152" / "Visualizações de artigo").
   window.OcrPrints.ler(arquivos, aoProgredir) → leitura no mesmo formato da leitura por IA. */
(function () {
  'use strict';
  const BASE = '/metricas/ocr';
  let carregando = null;
  let worker = null;

  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9%., ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // rótulo do LinkedIn → campo (a ordem importa: o mais específico primeiro)
  const ROTULOS = [
    ['novosInscritos', /novos? inscrit|novos? assinant|new subscriber/],
    ['visitasPerfil', /(visualiza\w* |visitas? )(d[oa] |ao )?perfil|profile view/],
    ['novosSeguidores', /novos? seguidor|followers? gained|new follower/],
    ['aberturaEmail', /abertura|open rate|taxa de abert/],
    ['envios', /envios?( de)? e ?mail|e ?mails? enviad|email sends?|^envios?$|sends?$/],
    ['inscritos', /^(total de )?inscrit|^assinant|^subscriber|^total subscriber/],
    ['visualizacoes', /visualiza|article view|^views?$/],
    ['impressoes', /impress/],
    ['alcance', /membros alcan|members reached|alcance/],
    ['reacoes', /rea[cç]|reaction/],
    ['comentarios', /coment|comment/],
    ['compartilhamentos', /compartilh|repost|share/],
    ['salvos', /salv|saves?$/],
    ['engajamentos', /engaj|engagement|interac/],
  ];
  const NOMES = { inscritos: 'Inscritos', novosInscritos: 'Novos inscritos', visualizacoes: 'Visualizações', impressoes: 'Impressões', alcance: 'Membros alcançados', engajamentos: 'Engajamentos', reacoes: 'Reações', comentarios: 'Comentários', compartilhamentos: 'Compartilhamentos', salvos: 'Salvos', envios: 'E-mails enviados', aberturaEmail: 'Abertura do e-mail', novosSeguidores: 'Novos seguidores', visitasPerfil: 'Visitas ao perfil' };
  const campoDoRotulo = (t) => { const h = norm(t); const r = ROTULOS.find(([, re]) => re.test(h)); return r ? r[0] : null; };

  const RE_NUM = /^\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?%?$|^\d+(?:[.,]\d+)?%?$/;
  function numero(txt, mil) {
    let s = String(txt).replace('%', '');
    if (mil) return Math.round(Number(s.replace(/\./g, '').replace(',', '.')) * 1000);
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return Number(s.replace(/[.,]/g, ''));
    return Number(s.replace(',', '.'));
  }

  function carregarScript() {
    if (window.Tesseract) return Promise.resolve();
    if (!carregando) carregando = new Promise((ok, falha) => { const s = document.createElement('script'); s.src = `${BASE}/tesseract.min.js`; s.onload = ok; s.onerror = () => falha(new Error('não consegui carregar o leitor de prints')); document.head.appendChild(s); });
    return carregando;
  }
  async function obterWorker(aoProgredir) {
    await carregarScript();
    if (worker) return worker;
    worker = await window.Tesseract.createWorker('por', 1, {
      workerPath: `${BASE}/worker.min.js`, corePath: BASE, langPath: BASE, gzip: true,
      logger: (m) => { if (aoProgredir && m && typeof m.progress === 'number') aoProgredir(m.status, m.progress); },
    });
    await worker.setParameters({ tessedit_pageseg_mode: '11', preserve_interword_spaces: '1' });
    return worker;
  }

  // amplia prints pequenos (texto de interface lê melhor em ~2x) e passa para tons de cinza
  async function preparar(arquivo) {
    const bmp = await createImageBitmap(arquivo);
    const esc = Math.max(1, Math.min(3, 2200 / bmp.width));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * esc); c.height = Math.round(bmp.height * esc);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.filter = 'grayscale(1) contrast(1.15)';
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    // cópia sem filtro, no tamanho original, para a segunda leitura dos números
    const o = document.createElement('canvas');
    o.width = bmp.width; o.height = bmp.height;
    o.getContext('2d').drawImage(bmp, 0, 0);
    bmp.close && bmp.close();
    c.original = o; c.escala = esc;
    return c;
  }

  function palavras(data) {
    const out = [];
    (data.blocks || []).forEach((b) => (b.paragraphs || []).forEach((p) => (p.lines || []).forEach((l) => (l.words || []).forEach((w) => {
      const t = String(w.text || '').trim();
      if (t && w.confidence > 20) out.push({ t, x0: w.bbox.x0, x1: w.bbox.x1, y0: w.bbox.y0, y1: w.bbox.y1, h: w.bbox.y1 - w.bbox.y0, cy: (w.bbox.y0 + w.bbox.y1) / 2 });
    }))));
    return out;
  }
  // agrupa as palavras em linhas visuais pela altura
  function linhasVisuais(ws) {
    const ord = [...ws].sort((a, b) => a.cy - b.cy);
    const linhas = [];
    ord.forEach((w) => {
      const l = linhas.find((x) => Math.abs(x.cy - w.cy) < Math.max(4, Math.min(x.h, w.h) * 0.55));
      if (l) { l.ws.push(w); l.cy = (l.cy * (l.ws.length - 1) + w.cy) / l.ws.length; l.y0 = Math.min(l.y0, w.y0); l.y1 = Math.max(l.y1, w.y1); }
      else linhas.push({ cy: w.cy, h: w.h, y0: w.y0, y1: w.y1, ws: [w] });
    });
    linhas.forEach((l) => l.ws.sort((a, b) => a.x0 - b.x0));
    return linhas.sort((a, b) => a.y0 - b.y0);
  }

  function interpretar(ws, largura) {
    const linhas = linhasVisuais(ws);
    const achados = [];
    const textoLinhas = linhas.map((l) => l.ws.map((w) => w.t).join(' '));
    linhas.forEach((l, li) => {
      l.ws.forEach((w, wi) => {
        if (!RE_NUM.test(w.t)) return;
        const prox = l.ws[wi + 1];
        const mil = prox && /^(mil|k)$/i.test(prox.t);
        // número seguido do rótulo na mesma linha: "498 inscritos"
        const resto = l.ws.slice(wi + (mil ? 2 : 1)).map((x) => x.t).join(' ');
        const caixa = { x0: w.x0, x1: (mil ? prox : w).x1, y0: w.y0, y1: w.y1 };
        if (/^(inscrit|assinant|subscriber)/i.test(norm(resto))) { achados.push({ campo: 'inscritos', valor: numero(w.t, mil), mil, caixa: { ...caixa, x1: w.x1 }, h: w.h, y: w.y0, x: w.x0, rotulo: resto, pct: false }); return; }
        // rótulo logo abaixo do número, alinhado à esquerda dele e antes do próximo número da linha
        const limiteDir = (l.ws.slice(wi + 1).find((x) => RE_NUM.test(x.t) && x.x0 > w.x1 + w.h) || { x0: largura }).x0 - 4;
        const abaixo = linhas.slice(li + 1).find((x) => x.y0 > w.y1 - 2 && x.y0 < w.y1 + w.h * 2.6 && x.ws.some((y) => y.x0 >= w.x0 - w.h * 0.8 && y.x0 < limiteDir));
        if (!abaixo) return;
        const cand = abaixo.ws.filter((y) => y.x0 >= w.x0 - w.h * 0.8 && y.x0 < limiteDir);
        const rot = [];
        cand.forEach((y, k) => { if (k && y.x0 - cand[k - 1].x1 > Math.max(y.h, 8) * 2.2) return; if (rot.length === k) rot.push(y.t); });
        const rotulo = rot.join(' ');
        const campo = campoDoRotulo(rotulo);
        if (!campo) return;
        const ehPct = /%$/.test(w.t);
        if (campo === 'aberturaEmail' ? (!ehPct && numero(w.t) > 100) : ehPct) return;
        achados.push({ campo, valor: numero(w.t, mil), mil, caixa: { ...caixa, x1: w.x1 }, h: w.h, y: w.y0, x: w.x0, rotulo, pct: ehPct || campo === 'aberturaEmail' });
      });
    });
    return { achados, textoLinhas };
  }

  // segunda leitura só do número: recorte em 5 alturas pequenas, só dígitos, e vale o que aparecer mais
  // (na leitura da página inteira o 7 em negrito às vezes sai como 1)
  async function conferirNumero(w, ampliado, caixa) {
    const canvas = ampliado.original || ampliado, e = ampliado.original ? ampliado.escala : 1;
    const cx = { x0: caixa.x0 / e, x1: caixa.x1 / e, y0: caixa.y0 / e, y1: caixa.y1 / e };
    const pad = Math.max(6, (cx.y1 - cx.y0) * 0.55);
    const sx = Math.max(0, cx.x0 - pad), sy = Math.max(0, cx.y0 - pad);
    const sw = Math.min(canvas.width - sx, cx.x1 - cx.x0 + pad * 2), sh = Math.min(canvas.height - sy, cx.y1 - cx.y0 + pad * 2);
    if (sw < 4 || sh < 4) return null;
    const votos = {};
    for (const alt of [36, 42, 48, 54, 60]) {
      const k = alt / sh;
      const c = document.createElement('canvas');
      c.width = Math.round(sw * k) + 40; c.height = alt + 40;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.filter = 'grayscale(1)';
      ctx.drawImage(canvas, sx, sy, sw, sh, 20, 20, Math.round(sw * k), alt);
      const { data } = await w.recognize(c);
      const t = String(data.text || '').replace(/\s+/g, '').replace(/[.,]+$/, '');
      if (RE_NUM.test(t)) votos[t] = (votos[t] || 0) + 1;
    }
    const melhor = Object.entries(votos).sort((a, b) => b[1] - a[1])[0];
    return melhor ? melhor[0] : null;
  }

  function periodo(textos) {
    for (const t of textos) {
      const m = norm(t).match(/(ultimos|past|last)\s+(\d{1,3})\s+(dias|days)/);
      if (m) {
        const n = Number(m[2]);
        const ate = new Date();
        const de = new Date(ate.getTime() - (n - 1) * 864e5);
        return { de: ymd(de), ate: ymd(ate), texto: `Últimos ${n} dias` };
      }
    }
    return { de: '', ate: '', texto: '' };
  }

  async function ler(arquivos, aoProgredir) {
    const w = await obterWorker(aoProgredir);
    const panorama = {};
    const vistos = {};
    const avisos = [];
    let per = { de: '', ate: '', texto: '' };
    for (const arq of arquivos) {
      const canvas = await preparar(arq);
      const { data } = await w.recognize(canvas, {}, { blocks: true, text: true });
      const { achados, textoLinhas } = interpretar(palavras(data), canvas.width);
      if (!per.texto) per = periodo(textoLinhas);
      await w.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789.,%' });
      try {
        for (const a of achados) {
          const t = await conferirNumero(w, canvas, a.caixa);
          if (t) { const v = numero(t, a.mil); if (Number.isFinite(v) && (a.campo !== 'aberturaEmail' || /%$/.test(t) || v <= 100)) a.valor = v; }
        }
      } finally { await w.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '' }); }
      // o primeiro valor de cada campo vale (ordem de leitura: de cima para baixo)
      achados.sort((a, b) => a.y - b.y || a.x - b.x).forEach((a) => {
        if (!Number.isFinite(a.valor)) return;
        if (panorama[a.campo] === undefined) { panorama[a.campo] = a.campo === 'aberturaEmail' ? a.valor / 100 : a.valor; vistos[a.campo] = [a.valor]; }
        else if (!vistos[a.campo].includes(a.valor)) vistos[a.campo].push(a.valor);
      });
    }
    Object.entries(vistos).forEach(([k, vs]) => { if (vs.length > 1) avisos.push(`${NOMES[k]} aparece com mais de um valor nos prints (${vs.map((v) => v.toLocaleString('pt-BR')).join(', ')}). Usei o primeiro, de cima para baixo.`); });
    if (!Object.keys(panorama).length) throw new Error('Não encontrei números da análise do LinkedIn nesses prints');
    if (!per.texto) avisos.push('Não achei o período no print. Preencha as datas de início e fim.');
    avisos.push('Leitura feita no navegador, sem IA: confira os números. Títulos de edições não são lidos assim.');
    return { periodo: per, panorama, edicoes: [], publico: null, avisos, telas: ['visão geral'], dataCaptura: ymd(new Date()), prints: arquivos.length, ocr: true };
  }

  window.OcrPrints = { ler, _interpretar: interpretar, _campoDoRotulo: campoDoRotulo };
})();
