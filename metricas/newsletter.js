/* Painel de métricas | LinkedIn > Newsletter Além do Logo
   O LinkedIn não exporta a análise da newsletter. O Junior sobe prints (arrastando, escolhendo ou colando
   com Ctrl+V), a leitura transcreve os números (/api/painel/linkedin/ler-prints), ele confere e salva.
   A tela cruza a newsletter com o perfil (seguidores, impressões por dia, posts) e com o CRM. */
(function () {
  'use strict';
  const P = window.PAINEL;
  if (!P) return;
  const { $, n, compacto, pct, esc, soma, clamp, kpi, cardH, delta, deltaPts, mediana, ymdLocal, dataCurta, tagExemplo, i } = P.h;
  const DIA = 864e5;
  const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MAX_PARTES = 12;
  let MSG = '';
  let LENDO = false;
  let LENDO_TXT = '';
  let IA_FORA = '';
  let REVISAO = null;   // { leitura, miniaturas: [url], prints }
  let ABERTA = null;    // edição com detalhe aberto

  Object.assign(P.TIPS, {
    nl_insc: ['Total de inscritos na newsletter Além do Logo.', 'Número mais recente entre os prints da visão geral e o registro rápido da aba Perfil. A variação compara com o registro de cerca de 30 dias antes.'],
    nl_novos: ['Inscritos novos no período do print.', 'Como o LinkedIn mostra na visão geral da newsletter, no período escolhido lá. A variação compara com o print anterior de mesmo tamanho.'],
    nl_vis: ['Quantas vezes as edições foram abertas para leitura.', 'Visualizações de artigo no período do print (no LinkedIn ou pelo e-mail).'],
    nl_abert: ['De cada 100 e-mails da newsletter, quantos foram abertos.', 'Taxa de abertura do e-mail no período, estimada pelo próprio LinkedIn.'],
    nl_impr: ['Quantas vezes a newsletter apareceu no feed.', 'Impressões no período do print.'],
    nl_inter: ['Reações, comentários, compartilhamentos e salvos por 100 leitores.', 'Soma das interações ÷ visualizações × 100. Mostra se o texto puxa conversa depois de lido.'],
    nl_cruz: ['Como a newsletter conversa com o resto do LinkedIn.', 'Cruza os prints da newsletter com as exportações do perfil (impressões, seguidores e posts por dia) e com os contatos do CRM.'],
    nl_edicoes: ['Desempenho de cada edição.', 'Índice 0 a 100: cada sinal comparado com a mediana das suas edições (mediana = 50, o dobro = 100). Pesos: visualizações 30%, abertura do e-mail 20%, leitura por impressão 15%, interações por leitor 15%, novos inscritos 20%. Sinal que não aparece no print sai da conta.'],
    nl_diag: ['O que fazer com cada edição.', 'Dois eixos contra a mediana das edições: distribuição (impressões ou envios) e interesse (visualizações ÷ impressões ou abertura do e-mail). Edições com menos de 7 dias ficam como "ainda rodando".'],
    nl_halo: ['Se a edição puxa o perfil junto.', 'Novos seguidores e impressões do perfil no dia da edição e nos 2 seguintes, comparados com a média dos 14 dias anteriores. Usa a série diária das exportações do perfil.'],
    nl_prints: ['De onde vêm os números desta tela.', 'Cada envio de prints vira uma leitura salva. Ler o mesmo período de novo atualiza os números; uma edição lida de novo guarda a evolução das visualizações. Apagar uma leitura tira só os números dela.'],
    nl_publico: ['Quem assina a newsletter.', 'Porcentagens do print de público dos inscritos, da leitura mais recente que trouxe esse dado.'],
  });

  const L = () => (P.dados() && P.dados().linkedin) || null;
  const real = () => Boolean(P.dados());
  // edições que vêm no relatório do perfil (publicações do tipo "Newsletter") entram sozinhas;
  // se a mesma edição também foi lida por print (mesma data), os números do print valem e o relatório completa o resto
  let cacheNL = null, cacheBase = null;
  function edicoesDoRelatorio(ln) {
    return ((ln && ln.posts) || []).filter((p) => /newsletter/i.test(p.tipo || '') && p.data).map((p) => {
      const tags = (p.url.match(/juniorsturmer_([^/]*?)-(ugcPost|share|activity)/) || [])[1] || '';
      return {
        chave: `rel ${p.data}`, titulo: `Edição de ${dataCurta(p.data)}`, tags: tags.split('-').filter(Boolean).slice(0, 4).join(', '), url: p.url, data: p.data, fonte: 'relatório', historico: [], lidoEm: 0,
        impressoes: p.impressoes, alcance: p.alcance, visualizacoes: p.visualizacoes, envios: p.enviosEmail, aberturaEmail: p.aberturaEmail, novosSeguidores: p.segGanhos, visitasPerfil: p.visitasPerfil,
        reacoes: p.reacoes, comentarios: p.comentarios, compartilhamentos: p.compartilhamentos, salvos: p.salvos,
      };
    });
  }
  const limpo = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null));
  function NL() {
    if (!real()) return EXEMPLO();
    const ln = L();
    const base = (ln && ln.newsletter) || { temDados: false, panoramas: [], edicoes: [], publico: null, leituras: [] };
    if (cacheBase === base && cacheNL) return cacheNL;
    const eds = base.edicoes.map((e) => ({ ...e }));
    edicoesDoRelatorio(ln).forEach((r) => {
      const igual = eds.find((e) => e.data === r.data);
      if (igual) { Object.entries(limpo(r)).forEach(([k, v]) => { if (igual[k] === undefined && !['chave', 'titulo', 'historico', 'lidoEm', 'fonte'].includes(k)) igual[k] = v; }); igual.url = igual.url || r.url; }
      else eds.push(limpo(r));
    });
    eds.sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
    cacheBase = base;
    cacheNL = { ...base, edicoes: eds, temDados: Boolean(base.temDados || eds.length) };
    return cacheNL;
  }
  const ymdDe = (ms) => ymdLocal(new Date(ms));
  const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DIA);
  const somaInter = (x) => (x.reacoes !== undefined || x.comentarios !== undefined || x.compartilhamentos !== undefined || x.salvos !== undefined ? (x.reacoes || 0) + (x.comentarios || 0) + (x.compartilhamentos || 0) + (x.salvos || 0) : x.engajamentos);
  const perFrase = (p) => (p.de && p.ate ? `de ${dataCurta(p.de)} a ${dataCurta(p.ate)}` : p.texto ? `no período "${p.texto}"` : `até ${dataCurta(p.data)}`);
  const per = (p) => (p.texto ? p.texto : p.de && p.ate ? `${dataCurta(p.de)} a ${dataCurta(p.ate)}` : `print de ${dataCurta(p.data)}`);

  // ---------- dados de exemplo (só no teste local, sem servidor) ----------
  function EXEMPLO() {
    const h = new Date();
    const d = (k) => ymdLocal(new Date(h.getTime() - k * DIA));
    const ed = (titulo, k, o) => ({ chave: titulo.toLowerCase(), titulo, data: d(k), lidoEm: h.getTime() - 2 * DIA, historico: [], ...o });
    return {
      temDados: true, exemplo: true,
      panoramas: [
        { id: 'a', em: h.getTime() - 2 * DIA, data: d(2), de: d(29), ate: d(2), texto: 'Últimos 28 dias', inscritos: 1284, novosInscritos: 96, impressoes: 6400, visualizacoes: 812, envios: 2360, aberturaEmail: 0.372, reacoes: 88, comentarios: 17, compartilhamentos: 9, ids: ['a'] },
        { id: 'b', em: h.getTime() - 30 * DIA, data: d(30), de: d(57), ate: d(30), texto: 'Últimos 28 dias', inscritos: 1188, novosInscritos: 71, impressoes: 5200, visualizacoes: 690, envios: 2210, aberturaEmail: 0.351, reacoes: 70, comentarios: 11, compartilhamentos: 6, ids: ['b'] },
      ],
      edicoes: [
        ed('Sua marca não é o seu logo', 6, { impressoes: 2100, visualizacoes: 340, aberturaEmail: 0.39, envios: 1180, reacoes: 31, comentarios: 6, compartilhamentos: 3, salvos: 4, novosInscritos: 41 }),
        ed('Posicionamento não é slogan', 20, { impressoes: 1500, visualizacoes: 190, aberturaEmail: 0.334, envios: 1150, reacoes: 22, comentarios: 3, compartilhamentos: 1, salvos: 2, novosInscritos: 18 }),
        ed('O preço é uma decisão de marca', 34, { impressoes: 2600, visualizacoes: 270, aberturaEmail: 0.31, envios: 1120, reacoes: 40, comentarios: 9, compartilhamentos: 5, salvos: 6, novosInscritos: 25 }),
        ed('Por que o cliente compara você pelo preço', 48, { impressoes: 1100, visualizacoes: 205, aberturaEmail: 0.41, envios: 1090, reacoes: 19, comentarios: 4, compartilhamentos: 2, salvos: 5, novosInscritos: 22 }),
        ed('Marca forte começa dentro de casa', 62, { impressoes: 900, visualizacoes: 98, aberturaEmail: 0.29, envios: 1050, reacoes: 9, comentarios: 1, compartilhamentos: 0, salvos: 1, novosInscritos: 6 }),
      ],
      publico: { em: d(2), cats: { cargos: [['Diretor', 18.2], ['Sócio', 12.4], ['Gerente de marketing', 9.1]], senioridade: [['Diretor', 24], ['Proprietário', 19], ['Gerente', 17]], setores: [['Transporte e logística', 21], ['Marketing e publicidade', 15], ['Indústria', 11]] } },
      leituras: [{ id: 'a', em: h.getTime() - 2 * DIA, origem: 'print', prints: 3, texto: 'Últimos 28 dias', panorama: true, nEdicoes: 1, edicoes: ['Sua marca não é o seu logo'], publico: true }],
    };
  }

  // ---------- séries e comparações ----------
  function serieInscritos() {
    const pts = new Map();
    NL().panoramas.forEach((p) => { if (p.inscritos !== undefined) pts.set(p.data || ymdDe(p.em), { data: p.data || ymdDe(p.em), v: p.inscritos, em: p.em }); });
    ((L() && L().manual) || []).forEach((m) => { if (m.newsletter !== undefined && !pts.has(m.data)) pts.set(m.data, { data: m.data, v: m.newsletter, em: 0 }); });
    return [...pts.values()].sort((a, b) => a.data.localeCompare(b.data));
  }
  function inscritosAtual() {
    const s = serieInscritos();
    if (!s.length) return null;
    const ult = s[s.length - 1];
    const alvo = ymdDe(new Date(ult.data + 'T12:00:00').getTime() - 30 * DIA);
    const antes = [...s].reverse().find((x) => x.data <= alvo) || (s.length > 1 ? s[0] : null);
    return { v: ult.v, data: ult.data, ant: antes && antes !== ult ? antes : null };
  }
  function panoramas() {
    const ps = NL().panoramas || [];
    const atual = ps[0] || null;
    if (!atual) return { atual: null, ant: null };
    const tam = atual.de && atual.ate ? diasEntre(atual.de, atual.ate) : null;
    const ant = ps.slice(1).find((p) => (tam === null || !p.de || Math.abs(diasEntre(p.de, p.ate) - tam) <= 1) && (!atual.de || !p.ate || p.ate < atual.ate)) || null;
    return { atual, ant };
  }
  // soma de uma série diária do perfil num intervalo, com a cobertura das exportações
  function perfilNoPeriodo(chave, de, ate) {
    const ln = L();
    if (!ln || !ln.diarioDe || !de || !ate) return null;
    const total = diasEntre(de, ate) + 1;
    const cobertos = Math.max(0, diasEntre(de > ln.diarioDe ? de : ln.diarioDe, ate < ln.diarioAte ? ate : ln.diarioAte) + 1);
    const c = ln.diarioCompleto;
    const campo = { lnSeguidores: 'novosSeg', lnImpressoes: 'impressoes', lnEngajamentos: 'engajamentos' }[chave];
    let v = 0;
    if (c && c.de && c[campo]) {
      // série completa das exportações (cobre períodos maiores que o gráfico do painel)
      c[campo].forEach((x, k) => { const y = ymdLocal(new Date(new Date(c.de + 'T12:00:00').getTime() + k * DIA)); if (y >= de && y <= ate) v += x || 0; });
    } else P.datas.forEach((dt, k) => { const y = ymdLocal(dt); if (y >= de && y <= ate) v += (P.S[chave] && P.S[chave][k]) || 0; });
    return { v, cobertura: total ? Math.min(1, cobertos / total) : 0 };
  }
  function seguidoresPerfil() { const s = (L() && L().seguidores) || []; return s.length ? { v: s[s.length - 1][1], data: s[s.length - 1][0] } : null; }

  // ---------- índice e diagnóstico das edições ----------
  function analisarEdicoes() {
    const eds = (NL().edicoes || []).map((e) => {
      const inter = somaInter(e);
      return { ...e, ctr: e.impressoes && e.visualizacoes !== undefined ? e.visualizacoes / e.impressoes : undefined, interPorLeitor: e.visualizacoes && inter !== undefined ? inter / e.visualizacoes : undefined, inter };
    });
    const med = (k) => mediana(eds.map((e) => e[k]).filter((v) => typeof v === 'number' && v > 0));
    const M = { visualizacoes: med('visualizacoes'), aberturaEmail: med('aberturaEmail'), ctr: med('ctr'), interPorLeitor: med('interPorLeitor'), novosInscritos: med('novosInscritos'), impressoes: med('impressoes'), envios: med('envios') };
    const PESOS = [['visualizacoes', 30], ['aberturaEmail', 20], ['ctr', 15], ['interPorLeitor', 15], ['novosInscritos', 20]];
    const hoje = ymdLocal(new Date());
    const comparaveis = eds.length >= 3;
    eds.forEach((e) => {
      let s = 0, w = 0;
      PESOS.forEach(([k, p]) => { if (typeof e[k] === 'number' && M[k]) { s += clamp((e[k] / M[k]) * 50, 0, 100) * p; w += p; } });
      e.indice = comparaveis && w ? Math.round(s / w) : null;
      const recente = e.data && diasEntre(e.data, hoje) < 7;
      const dist = e.impressoes !== undefined && M.impressoes ? e.impressoes / M.impressoes : e.envios !== undefined && M.envios ? e.envios / M.envios : null;
      const inter = e.ctr !== undefined && M.ctr ? e.ctr / M.ctr : e.aberturaEmail !== undefined && M.aberturaEmail ? e.aberturaEmail / M.aberturaEmail : null;
      if (recente) e.diag = ['recente', 'Ainda rodando'];
      else if (!comparaveis || dist === null || inter === null) e.diag = ['sem', 'Poucos dados'];
      else if (dist >= 1 && inter >= 1) e.diag = ['repetir', 'Repetir o tema'];
      else if (dist >= 1) e.diag = ['ajustar', 'Rever título e capa'];
      else if (inter >= 1) e.diag = ['distribuir', 'Divulgar mais'];
      else e.diag = ['revisar', 'Repensar a pauta'];
    });
    return { eds, M, comparaveis };
  }

  // efeito da edição no perfil: 3 dias a partir da edição contra a média dos 14 dias anteriores
  function efeitoNoPerfil(eds) {
    const ln = L();
    if (!ln || !ln.diarioDe) return [];
    const idx = new Map(P.datas.map((dt, k) => [ymdLocal(dt), k]));
    return eds.filter((e) => e.data && idx.has(e.data)).map((e) => {
      const k = idx.get(e.data);
      const antes = (ch) => { const xs = P.S[ch].slice(Math.max(0, k - 14), k); return xs.length >= 10 ? soma(xs) / xs.length : null; };
      const depois = (ch) => { const xs = P.S[ch].slice(k, k + 3); return xs.length === 3 ? soma(xs) / 3 : null; };
      const fimJanela = ymdLocal(new Date(new Date(e.data + 'T12:00:00').getTime() + 2 * DIA));
      if (e.data < ln.diarioDe || fimJanela > ln.diarioAte) return null;
      const seg = [antes('lnSeguidores'), depois('lnSeguidores')], imp = [antes('lnImpressoes'), depois('lnImpressoes')];
      return { titulo: e.titulo, data: e.data, seg: seg[0] ? seg[1] / seg[0] : null, segAntes: seg[0], segDepois: seg[1], imp: imp[0] ? imp[1] / imp[0] : null };
    }).filter(Boolean);
  }

  function leadsDaNewsletter() {
    const cs = (P.dados() && P.dados().crm && P.dados().crm.contatos) || [];
    const news = cs.filter((c) => /newsletter|al[eé]m do logo/i.test(String(c.comoConheceu || '')));
    const ln = cs.filter((c) => c.canal === 'linkedin');
    const fechado = news.reduce((s, c) => s + (c.etapa === 'fechado' ? Number(c.valorFechado || c.valorProposta || 0) : 0), 0);
    return { news, ln, fechado, temCrm: Boolean(P.dados() && P.dados().crm) };
  }

  function melhorDiaPosts() {
    const posts = ((L() && L().posts) || []).filter((p) => p.data && p.engajamentos !== undefined);
    const g = SEMANA.map(() => []);
    posts.forEach((p) => g[new Date(p.data + 'T12:00:00').getDay()].push(p.engajamentos));
    const lista = g.map((xs, k) => [k, xs.length >= 2 ? soma(xs) / xs.length : 0, xs.length]).filter((x) => x[2] >= 2).sort((a, b) => b[1] - a[1]);
    return lista[0] ? lista[0][0] : null;
  }

  // ---------- peças da tela ----------
  function graficoInscritos(s) {
    if (s.length < 2) return '<div class="card-s">A curva aparece com 2 registros de inscritos ou mais (prints da visão geral ou registro rápido na aba Perfil).</div>';
    const W = 380, H = 210, pl = 40, pr = 10, pt = 22, pb = 24;
    const t0 = new Date(s[0].data + 'T12:00:00').getTime(), t1 = new Date(s[s.length - 1].data + 'T12:00:00').getTime() || t0 + 1;
    const vs = s.map((x) => x.v), min = Math.min(...vs), max = Math.max(...vs);
    const lo = Math.max(0, min - (max - min) * 0.15 - 1), hi = max + (max - min) * 0.1 + 1;
    const x = (d) => pl + ((new Date(d + 'T12:00:00').getTime() - t0) / Math.max(1, t1 - t0)) * (W - pl - pr);
    const y = (v) => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
    const linha = s.map((p, k) => `${k ? 'L' : 'M'}${x(p.data).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
    const grade = [0, 0.5, 1].map((f) => { const v = lo + (hi - lo) * f; return `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="#efefea"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#8c8c86">${compacto(Math.round(v))}</text>`; }).join('');
    const pontos = s.map((p) => `<circle cx="${x(p.data).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3.5" fill="#111"><title>${dataCurta(p.data)}: ${n(p.v)} inscritos</title></circle>`).join('');
    const rot = [s[0], s[s.length - 1]].map((p, k) => `<text x="${x(p.data)}" y="${H - 6}" text-anchor="${k ? 'end' : 'start'}" font-size="11" fill="#8c8c86">${dataCurta(p.data)}</text><text x="${x(p.data)}" y="${y(p.v) - 9}" text-anchor="${k ? 'end' : 'start'}" font-size="12" font-weight="700" fill="#111">${n(p.v)}</text>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="nl-graf" role="img" aria-label="Evolução dos inscritos">${grade}<path d="${linha}" fill="none" stroke="#111" stroke-width="2"/>${pontos}${rot}</svg>`;
  }

  function cruzamento(pa) {
    const out = [];
    const ins = inscritosAtual(), seg = seguidoresPerfil();
    if (ins && seg && seg.v) out.push(['Seguidores que assinam a newsletter', pct((ins.v / seg.v) * 100), `${n(ins.v)} inscritos para ${n(seg.v)} seguidores. Quanto maior, mais da sua audiência virou leitora fiel.`]);
    if (pa && pa.de && pa.ate) {
      const segP = perfilNoPeriodo('lnSeguidores', pa.de, pa.ate), impP = perfilNoPeriodo('lnImpressoes', pa.de, pa.ate);
      const parcial = (c) => (c && c.cobertura < 0.9 ? ` As exportações do perfil cobrem ${n(c.cobertura * 100, 0)}% desse período.` : '');
      if (pa.novosInscritos !== undefined && segP && segP.v) out.push(['Novos inscritos a cada 100 novos seguidores', n((pa.novosInscritos / segP.v) * 100, 0), `${n(pa.novosInscritos)} inscritos e ${n(segP.v)} seguidores novos ${perFrase(pa)}. Acima de 100, a newsletter cresce mais rápido que o perfil.${parcial(segP)}`]);
      if (pa.impressoes !== undefined && impP && impP.v) out.push(['Alcance da newsletter perto dos posts', pct((pa.impressoes / impP.v) * 100, 0), `${compacto(pa.impressoes)} impressões da newsletter contra ${compacto(impP.v)} dos posts no mesmo período.${parcial(impP)}`]);
      if (!segP && !impP) out.push(['Perfil no mesmo período', '–', 'Suba as exportações do perfil na aba Perfil que cubram esse período para cruzar seguidores e impressões.']);
    }
    if (pa && pa.envios && pa.aberturaEmail !== undefined && ins) {
      const aberturas = pa.envios * pa.aberturaEmail;
      out.push(['Aberturas de e-mail no período', n(Math.round(aberturas)), `${n(pa.envios)} e-mails enviados × ${pct(pa.aberturaEmail * 100)} de abertura. O e-mail é o canal que não depende do algoritmo do feed.`]);
    }
    const lead = leadsDaNewsletter();
    if (lead.temCrm) out.push(['Leads que citaram a newsletter', n(lead.news.length), `${lead.news.length ? `${lead.news.map((c) => esc(c.empresa || c.nome)).slice(0, 3).join(', ')}${lead.news.length > 3 ? ' e outros' : ''}. ` : ''}${n(lead.ln.length)} ${lead.ln.length === 1 ? 'contato veio' : 'contatos vieram'} do LinkedIn no total, pelo "Como você me conheceu?" do formulário e pelo CRM.${lead.fechado ? ` Fechado com quem citou a newsletter: R$ ${n(lead.fechado)}.` : ''}`]);
    return out.length ? `<div class="nl-cruz">${out.map(([t, v, d]) => `<div class="nl-cruz-i"><b>${v}</b><div><strong>${t}</strong><small>${d}</small></div></div>`).join('')}</div>` : '<div class="card-s">O cruzamento aparece com um print da visão geral e as exportações do perfil.</div>';
  }

  function halo(ef) {
    const comSeg = ef.filter((x) => x.seg !== null);
    if (!comSeg.length) return '<div class="card-s">Aparece quando houver edições com data dentro do período das exportações do perfil (com 14 dias antes e 2 depois).</div>';
    const medSeg = mediana(comSeg.map((x) => x.seg)), medImp = mediana(ef.filter((x) => x.imp !== null).map((x) => x.imp));
    const fmt = (r) => (r >= 1 ? `+${n((r - 1) * 100, 0)}%` : `${n((r - 1) * 100, 0)}%`);
    return `<div class="callout-s">${comSeg.length >= 2 ? 'Mediana das edições' : 'Na única edição com dados'}: nos 3 dias a partir da edição, <b>${fmt(medSeg)}</b> de novos seguidores${medImp ? ` e <b>${fmt(medImp)}</b> de impressões do perfil` : ''} contra os dias anteriores.</div>
      <div class="lst mt-s">${comSeg.slice(0, 5).map((x) => `<div class="lst-i"><div>${esc(x.titulo || 'Edição')}<small>${dataCurta(x.data)} · ${n(x.segDepois, 1)} seguidores por dia, contra ${n(x.segAntes, 1)} antes</small></div><b class="${x.seg >= 1.2 ? 'nl-up' : x.seg <= 0.8 ? 'nl-dn' : ''}">${fmt(x.seg)}</b></div>`).join('')}</div>`;
  }

  function tabelaEdicoes(A) {
    if (!A.eds.length) return '<div class="card-s">As edições aparecem quando você subir prints da análise de cada edição ou da lista de edições.</div>';
    const cel = (v, med, f) => { if (v === undefined || v === null) return '<td class="n">–</td>'; const cls = med && A.comparaveis ? (v >= med * 1.3 ? 'nl-up' : v <= med * 0.7 ? 'nl-dn' : '') : ''; return `<td class="n ${cls}">${f(v)}</td>`; };
    return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Edição</th><th>Data</th><th class="n">Impressões</th><th class="n">Visualizações</th><th class="n">Leitura</th><th class="n">Abertura</th><th class="n">Interações por 100</th><th class="n">Novos inscritos</th><th class="n">Índice</th><th>O que fazer ${i('nl_diag')}</th></tr></thead><tbody>
      ${A.eds.map((e) => `<tr class="nl-lin${ABERTA === e.chave ? ' aberto' : ''}" data-nl-ed="${esc(e.chave)}"><td><b>${esc(e.titulo || 'Sem título')}</b>${e.fonte === 'relatório' ? `<small class="card-s" style="display:block">do relatório do perfil${e.tags ? ` · ${esc(e.tags)}` : ''}</small>` : ''}</td><td class="nw">${e.data ? dataCurta(e.data) : '–'}</td>${cel(e.impressoes, A.M.impressoes, n)}${cel(e.visualizacoes, A.M.visualizacoes, n)}${cel(e.ctr, A.M.ctr, (v) => pct(v * 100))}${cel(e.aberturaEmail, A.M.aberturaEmail, (v) => pct(v * 100))}${cel(e.interPorLeitor, A.M.interPorLeitor, (v) => n(v * 100, 1))}${cel(e.novosInscritos, A.M.novosInscritos, n)}<td class="n"><b>${e.indice === null ? '–' : e.indice}</b></td><td><span class="tag diag-tag diag-${e.diag[0]}">${e.diag[1]}</span></td></tr>
      ${ABERTA === e.chave ? `<tr class="nl-det"><td colspan="10">${detalheEdicao(e, A)}</td></tr>` : ''}`).join('')}
      </tbody></table></div>
      <div class="card-s" style="margin-top:8px">Leitura = visualizações ÷ impressões. Verde: 30% acima da mediana das edições; vermelho: 30% abaixo.${A.comparaveis ? '' : ' Índice e diagnóstico aparecem com 3 edições ou mais.'} Clique numa edição para ver o detalhe.</div>`;
  }
  function detalheEdicao(e, A) {
    const linhas = [['Impressões', e.impressoes, A.M.impressoes, n], ['Membros alcançados', e.alcance, null, n], ['Visualizações', e.visualizacoes, A.M.visualizacoes, n], ['E-mails enviados', e.envios, A.M.envios, n], ['Abertura do e-mail', e.aberturaEmail, A.M.aberturaEmail, (v) => pct(v * 100)], ['Reações', e.reacoes, null, n], ['Comentários', e.comentarios, null, n], ['Compartilhamentos', e.compartilhamentos, null, n], ['Salvos', e.salvos, null, n], ['Novos inscritos', e.novosInscritos, A.M.novosInscritos, n], ['Novos seguidores', e.novosSeguidores, null, n], ['Visitas ao perfil', e.visitasPerfil, null, n]].filter((x) => x[1] !== undefined);
    const hist = (e.historico || []).filter((x) => x.visualizacoes !== undefined);
    const dica = { repetir: 'Distribuiu bem e prendeu quem viu. Volte a esse tema com outro ângulo e use a edição como base de posts.', ajustar: 'Apareceu bastante, mas pouca gente abriu. O tema pode estar certo; o título e a capa não convenceram. Teste uma promessa mais concreta no título.', distribuir: 'Quem viu abriu, faltou chegar em mais gente. Divulgue de novo num post com um trecho forte e chame para a edição.', revisar: 'Abaixo da mediana nos dois eixos. Antes de repetir o tema, veja se ele resolve uma dor clara de quem decide.', recente: 'Ainda acumulando leitura. Leia de novo daqui a uma semana para comparar com as outras.', sem: 'Com 3 edições ou mais, com impressões ou e-mails no print, o diagnóstico aparece.' }[e.diag[0]];
    return `<div class="nl-det-g"><div>${linhas.map(([t, v, med, f]) => `<div class="hbar"><span>${t}</span>${med ? `<div class="bar"><span style="width:${clamp((v / (med * 2)) * 100, 2, 100)}%"></span></div>` : '<div></div>'}<b>${f(v)}${med ? ` <small class="card-s">${n(v / med, 1)}x</small>` : ''}</b></div>`).join('')}</div>
      <div><div class="callout-s"><b>${e.diag[1]}.</b> ${dica}</div>${hist.length > 1 ? `<div class="bdet-t mt-s">Visualizações ao longo das leituras</div>${hist.map((x) => `<div class="lst-i"><small>${dataCurta(ymdDe(x.em))}</small><b>${n(x.visualizacoes)}</b></div>`).join('')}` : ''}${e.lidoEm ? `<div class="card-s mt-s">Números do print de ${dataCurta(ymdDe(e.lidoEm))}.</div>` : e.fonte === 'relatório' ? '<div class="card-s mt-s">Números do relatório .xlsx do perfil. Para ter o título e os novos inscritos, mande o print da análise da edição.</div>' : ''}${e.url ? `<div class="mt-s"><a class="lnk" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">Abrir no LinkedIn</a></div>` : ''}</div></div>`;
  }

  function leituras(A, ef) {
    const out = [];
    const ins = inscritosAtual();
    if (ins && ins.ant) {
      const dif = ins.v - ins.ant.v, dias = Math.max(1, diasEntre(ins.ant.data, ins.data));
      out.push([dif > 0 ? 'ok' : 'alerta', `${dif >= 0 ? '+' : ''}${n(dif)} inscritos em ${dias} dias (${n((dif / dias) * 30, 0)} por mês nesse ritmo)`]);
    }
    const { atual: pa, ant: pb } = panoramas();
    if (pa && pb && pa.aberturaEmail !== undefined && pb.aberturaEmail !== undefined) {
      const d2 = (pa.aberturaEmail - pb.aberturaEmail) * 100;
      if (Math.abs(d2) >= 2) out.push([d2 > 0 ? 'ok' : 'alerta', `Abertura do e-mail ${d2 > 0 ? 'subiu' : 'caiu'} de ${pct(pb.aberturaEmail * 100)} para ${pct(pa.aberturaEmail * 100)} entre os dois últimos períodos`]);
    }
    const ultEd = A.eds.find((e) => e.envios !== undefined);
    if (ultEd && ins && ins.v && ultEd.envios < ins.v * 0.85) out.push(['info', `A última edição foi enviada por e-mail para ${n(ultEd.envios)} pessoas, ${n((1 - ultEd.envios / ins.v) * 100, 0)}% a menos que o total de inscritos: parte da base desligou as notificações. Vale lembrar no post da edição que o e-mail traz o texto completo.`]);
    const top = A.comparaveis ? [...A.eds].filter((e) => e.indice !== null).sort((a, b) => b.indice - a.indice)[0] : null;
    if (top) out.push(['ok', `Edição mais forte: "${esc(top.titulo)}" (índice ${top.indice}). O tema dela é candidato a nova edição, post e artigo no blog.`]);
    const datas = A.eds.map((e) => e.data).filter(Boolean).sort();
    const corte = ymdLocal(new Date(Date.now() - 90 * DIA));
    const ult90 = datas.filter((d) => d >= corte).length;
    if (datas.length >= 2) {
      let maior = 0; for (let k = 1; k < datas.length; k++) maior = Math.max(maior, diasEntre(datas[k - 1], datas[k]));
      out.push(['info', `Ritmo: ${n(ult90 / 3, 1)} ${ult90 / 3 === 1 ? 'edição' : 'edições'} por mês nos últimos 90 dias; maior intervalo entre edições: ${maior} dias`]);
    }
    const comSeg = ef.filter((x) => x.seg !== null);
    if (comSeg.length >= 2) { const m = mediana(comSeg.map((x) => x.seg)); out.push([m >= 1.2 ? 'ok' : 'info', m >= 1.2 ? `As edições puxam o perfil: ${n((m - 1) * 100, 0)}% mais seguidores novos nos 3 dias depois de publicar` : 'As edições ainda não mexem no ganho de seguidores do perfil. Divulgar a edição num post no mesmo dia ajuda a levar o leitor até o perfil.']); }
    const melhor = melhorDiaPosts();
    const diasEd = A.eds.filter((e) => e.data).map((e) => new Date(e.data + 'T12:00:00').getDay());
    if (melhor !== null && diasEd.length >= 2) {
      const maisUsado = [...new Set(diasEd)].sort((a, b) => diasEd.filter((x) => x === b).length - diasEd.filter((x) => x === a).length)[0];
      if (maisUsado !== melhor) out.push(['info', `Suas edições saem mais na ${SEMANA[maisUsado]}, e seus posts engajam mais na ${SEMANA[melhor]}. Vale testar a próxima edição na ${SEMANA[melhor]}.`]);
    }
    const ult = (NL().leituras || [])[0];
    const dias = ult ? Math.floor((Date.now() - ult.em) / DIA) : null;
    if (!ult) out.push(['alerta', 'Suba os prints da análise da newsletter para começar o acompanhamento']);
    else if (dias >= 14) out.push(['alerta', `Último print da newsletter há ${dias} dias. Atualize para não perder a evolução das edições.`]);
    return out.length ? `<ul class="leit">${out.map(([c, t]) => `<li class="lo-${c}">${t}</li>`).join('')}</ul>` : '<div class="card-s">Com mais prints, as leituras aparecem aqui.</div>';
  }

  function publico() {
    const p = NL().publico;
    if (!p || !p.cats) return '<div class="card-s">Se o LinkedIn mostrar o público dos inscritos, mande o print dessa tela junto.</div>';
    const NOMES = { cargos: 'Cargos', setores: 'Setores', senioridade: 'Senioridade', porte: 'Porte da empresa', localizacao: 'Localização', empresas: 'Empresas' };
    return `<div class="ln-pub">${Object.entries(p.cats).map(([k, itens]) => `<div><div class="bdet-t">${esc(NOMES[k] || k)}</div>${itens.slice(0, 5).map(([nome, v]) => `<div class="hbar"><span>${esc(nome)}</span><div class="bar"><span style="width:${Math.min(100, v * 2)}%"></span></div><b>${n(v, v < 10 ? 1 : 0)}%</b></div>`).join('')}</div>`).join('')}</div><div class="card-s" style="margin-top:8px">Print de ${dataCurta(p.em)}.</div>`;
  }

  function comoTirar() {
    return `<details class="ln-como"><summary>Quais prints tirar</summary>
      <ol>
        <li><b>Visão geral da newsletter:</b> no LinkedIn, abra <b>Análises</b> no seu perfil e escolha a área da newsletter (ou abra a página da Além do Logo e clique em ver análises). Deixe o período visível no print. Traz inscritos, novos inscritos, impressões, visualizações e o e-mail (envios e abertura).</li>
        <li><b>Cada edição:</b> abra a análise da edição e tire print com o título à mostra. Se a tela for comprida, pode mandar em mais de um print.</li>
        <li><b>Lista de edições e público dos inscritos</b>, se aparecerem: também entram.</li>
        <li>Para manter em dia: a visão geral dos últimos 28 dias uma vez por mês e o print de cada edição uma semana depois de publicar.</li>
      </ol></details>`;
  }

  // ---------- revisão da leitura (editável antes de salvar) ----------
  const CAMPOS_P = [['inscritos', 'Inscritos (total)'], ['novosInscritos', 'Novos inscritos'], ['impressoes', 'Impressões'], ['alcance', 'Membros alcançados'], ['visualizacoes', 'Visualizações'], ['envios', 'E-mails enviados'], ['aberturaEmail', 'Abertura do e-mail (%)'], ['reacoes', 'Reações'], ['comentarios', 'Comentários'], ['compartilhamentos', 'Compartilhamentos'], ['salvos', 'Salvos'], ['engajamentos', 'Engajamentos (total)'], ['novosSeguidores', 'Novos seguidores'], ['visitasPerfil', 'Visitas ao perfil']];
  const CAMPOS_E = [['impressoes', 'Impressões'], ['visualizacoes', 'Visualizações'], ['envios', 'E-mails'], ['aberturaEmail', 'Abertura %'], ['reacoes', 'Reações'], ['comentarios', 'Coment.'], ['compartilhamentos', 'Compart.'], ['salvos', 'Salvos'], ['novosInscritos', 'Novos inscritos'], ['novosSeguidores', 'Novos seg.'], ['visitasPerfil', 'Visitas perfil'], ['alcance', 'Alcance']];
  const valorCampo = (k, v) => (v === undefined || v === null ? '' : k === 'aberturaEmail' ? String(Math.round(v * 1000) / 10).replace('.', ',') : String(v));

  function revisao() {
    const r = REVISAO, l = r.leitura;
    const eds = l.edicoes.length ? l.edicoes : [];
    return `<div class="card nl-rev mt" id="nl-rev">${cardH('Confira antes de salvar', `${r.manual ? 'Registro à mão' : `${r.ocr ? 'Lido no navegador' : 'Lido pela IA'}: ${r.prints} ${r.prints === 1 ? 'print' : 'prints'}`}${l.telas && l.telas.length ? ` · ${esc(l.telas.join(', '))}` : ''}. Os números já estão preenchidos: confira e clique em Salvar leitura.`, '', 'check')}
      ${r.miniaturas.length ? `<div class="nl-mini">${r.miniaturas.map((u) => `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="Print enviado"></a>`).join('')}</div>` : ''}
      ${l.avisos && l.avisos.length ? `<div class="callout-s nl-aviso mt-s"><b>Atenção na leitura:</b> ${l.avisos.map(esc).join(' ')}</div>` : ''}
      <form id="nl-form">
        <div class="bdet-t mt-s">Período da visão geral</div>
        <div class="nl-campos">
          <label class="crm-f"><span>De</span><input class="inp" type="date" name="p_de" value="${esc(l.periodo.de || '')}"></label>
          <label class="crm-f"><span>Até</span><input class="inp" type="date" name="p_ate" value="${esc(l.periodo.ate || '')}"></label>
          <label class="crm-f"><span>Como aparece</span><input class="inp" name="p_texto" value="${esc(l.periodo.texto || '')}" placeholder="ex.: Últimos 28 dias"></label>
        </div>
        <div class="bdet-t mt-s">Visão geral</div>
        <div class="nl-campos">${CAMPOS_P.map(([k, t]) => `<label class="crm-f"><span>${t}</span><input class="inp" name="pn_${k}" inputmode="decimal" value="${esc(valorCampo(k, l.panorama[k]))}"></label>`).join('')}</div>
        <div class="bdet-t mt-s">Edições</div>
        <div class="tbl-wrap"><table class="tbl nl-ed-form"><thead><tr><th>Título</th><th>Data</th>${CAMPOS_E.map(([, t]) => `<th class="n">${t}</th>`).join('')}<th></th></tr></thead><tbody id="nl-ed-corpo">
          ${eds.map((e, k) => linhaEdicao(e, k)).join('')}
        </tbody></table></div>
        <button type="button" class="btn btn-s mt-s" id="nl-ed-mais">+ edição</button>
        ${l.publico ? `<label class="nl-chk mt-s"><input type="checkbox" name="salvarPublico" checked> Salvar o público dos inscritos (${Object.keys(l.publico).length} ${Object.keys(l.publico).length === 1 ? 'grupo' : 'grupos'} lidos)</label>` : ''}
        <div class="ln-acoes mt"><button class="btn dark" type="submit">Salvar leitura</button><button class="btn" type="button" id="nl-descartar">Descartar</button></div>
      </form></div>`;
  }
  function linhaEdicao(e, k) {
    return `<tr data-k="${k}"><td><input class="inp" name="e_titulo" value="${esc(e.titulo || '')}" placeholder="Título da edição"></td><td><input class="inp" type="date" name="e_data" value="${esc(e.data || '')}"></td>${CAMPOS_E.map(([c]) => `<td><input class="inp n" name="e_${c}" inputmode="decimal" value="${esc(valorCampo(c, e[c]))}"></td>`).join('')}<td><button type="button" class="lnk nl-ed-tirar">tirar</button></td></tr>`;
  }
  function lerFormulario(f) {
    const g = (nome) => { const el = f.elements[nome]; return el ? el.value.trim() : ''; };
    const panorama = {};
    CAMPOS_P.forEach(([k]) => { const v = g(`pn_${k}`); if (v) panorama[k] = v; });
    const edicoes = [...f.querySelectorAll('#nl-ed-corpo tr')].map((tr) => {
      const v = (nome) => (tr.querySelector(`[name="${nome}"]`) || { value: '' }).value.trim();
      const e = { titulo: v('e_titulo'), data: v('e_data') };
      CAMPOS_E.forEach(([c]) => { const x = v(`e_${c}`); if (x) e[c] = x; });
      return e;
    }).filter((e) => e.titulo || e.data);
    const salvarPublico = f.elements.salvarPublico ? f.elements.salvarPublico.checked : false;
    return { periodo: { de: g('p_de'), ate: g('p_ate'), texto: g('p_texto') }, panorama, edicoes, publico: salvarPublico ? REVISAO.leitura.publico : null, dataCaptura: REVISAO.leitura.dataCaptura };
  }

  // ---------- envio dos prints ----------
  // prints largos são reduzidos e os compridos cortados em partes (a leitura enxerga melhor até ~1500 px)
  async function prepararImagens(arquivos) {
    const partes = [];
    for (const f of arquivos) {
      const bmp = await createImageBitmap(f);
      const esc2 = Math.min(1, 1400 / bmp.width);
      const w = Math.round(bmp.width * esc2), hTot = Math.round(bmp.height * esc2);
      const ALT = 1500, SOBRA = 80;
      for (let y = 0; y < hTot; y += ALT - SOBRA) {
        const h = Math.min(ALT, hTot - y);
        if (h < 120 && y > 0) break;
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(bmp, 0, -y, w, hTot);
        partes.push({ tipo: 'image/jpeg', dados: c.toDataURL('image/jpeg', 0.88).split(',')[1] });
        if (y + h >= hTot) break;
      }
      bmp.close && bmp.close();
    }
    return partes;
  }

  async function chamar(rota, corpo) {
    const r = await fetch(`/api/painel/linkedin/${rota}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo || {}) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { location.reload(); throw new Error('sessão expirada'); }
    if (!r.ok) { const e = new Error(j.erro || `erro ${r.status}`); e.codigo = j.codigo; throw e; }
    return j;
  }
  function atualizarDados(j) { if (j && j.linkedin) P.definirDados('linkedin', j.linkedin); }

  async function lerArquivos(arquivos) {
    const imgs = arquivos.filter((f) => /^image\/(png|jpe?g|webp)$/.test(f.type));
    if (!imgs.length) { MSG = 'Mande imagens PNG, JPG ou WebP.'; P.redesenhar(); return; }
    if (!real()) { MSG = 'No modo de exemplo nada é lido nem salvo. Use o painel publicado.'; P.redesenhar(); return; }
    LENDO = true; MSG = ''; P.redesenhar();
    const miniaturas = imgs.map((f) => URL.createObjectURL(f));
    try {
      if (IA_FORA) { const e = new Error(IA_FORA); e.codigo = 'ia_fora'; throw e; }
      const partes = await prepararImagens(imgs);
      if (partes.length > MAX_PARTES) throw new Error(`Os prints somam ${partes.length} partes; o limite é ${MAX_PARTES} por vez. Mande menos prints ou prints mais curtos.`);
      const j = await chamar('ler-prints', { imagens: partes });
      REVISAO = { leitura: j.leitura, miniaturas, prints: imgs.length };
      MSG = '';
    } catch (e) {
      // sem IA (chave ausente, recusada, sem crédito ou fora do ar): lê no próprio navegador
      if (e.codigo || /erro 5\d\d|failed to fetch|network/i.test(e.message)) {
        IA_FORA = e.message;
        try {
          const leitura = await lerNoNavegador(imgs);
          REVISAO = { leitura, miniaturas, prints: imgs.length, ocr: true };
          MSG = '';
        } catch (e2) {
          REVISAO = { leitura: vazia(), miniaturas, prints: imgs.length, manual: true };
          MSG = `Não consegui ler os números (${e2.message}). Os prints estão ao lado para consulta.`;
        }
      } else MSG = `Não foi possível ler: ${e.message}`;
    }
    LENDO = false; LENDO_TXT = ''; P.redesenhar();
    const rev = $('#nl-rev'); if (rev) rev.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  async function lerNoNavegador(imgs) {
    if (!window.OcrPrints) throw new Error('leitor do navegador não carregou');
    LENDO_TXT = 'Lendo no navegador. Na primeira vez baixa o leitor (uns 5 MB).'; P.redesenhar();
    let ultimo = 0;
    return window.OcrPrints.ler(imgs, (status, prog) => {
      const t = /recogniz/.test(status) ? `Lendo os números... ${Math.round(prog * 100)}%` : 'Preparando o leitor de prints...';
      if (Date.now() - ultimo > 400) { ultimo = Date.now(); const el = document.querySelector('#nl-drop span'); if (el) el.textContent = t; }
    });
  }
  const vazia = () => ({ periodo: { de: '', ate: '', texto: '' }, panorama: {}, edicoes: [], publico: null, avisos: [], telas: [], dataCaptura: ymdLocal(new Date()) });

  // ---------- resumo para a Visão geral e para a aba Perfil ----------
  P.newsletter = {
    inscritosAtual,
    acoes() {
      if (!real()) return [];
      const ult = (NL().leituras || [])[0];
      const dias = ult ? Math.floor((Date.now() - ult.em) / DIA) : null;
      if (!ult) return [{ cor: 'info', t: 'Comece a acompanhar a newsletter', d: 'Suba os prints da análise da Além do Logo na aba LinkedIn > Newsletter.', link: '#/linkedin-newsletter' }];
      if (dias >= 21) return [{ cor: 'alerta', t: `Newsletter sem print há ${dias} dias`, d: 'Suba a visão geral dos últimos 28 dias e as edições novas.', link: '#/linkedin-newsletter' }];
      return [];
    },
  };
  if (P.linkedin && P.linkedin.acoes) { const orig = P.linkedin.acoes; P.linkedin.acoes = () => [...orig(), ...P.newsletter.acoes()]; }

  P.VIEWS['linkedin-newsletter'] = {
    nome: 'LinkedIn', ico: 'linkedin', pai: 'linkedin', oculto: true, sub: 'Newsletter Além do Logo: prints da análise lidos e cruzados com o perfil e o CRM.',
    html() {
      const nl = NL();
      const sub = P.linkedin && P.linkedin.subnav ? P.linkedin.subnav('newsletter') : '';
      const { atual: pa, ant: pb } = panoramas();
      const ins = inscritosAtual();
      const A = analisarEdicoes();
      const ef = efeitoNoPerfil(A.eds);
      const ult = (nl.leituras || [])[0];
      const inter = pa && pa.visualizacoes ? somaInter(pa) : undefined, interB = pb && pb.visualizacoes ? somaInter(pb) : undefined;
      const taxaInter = inter !== undefined ? (inter / pa.visualizacoes) * 100 : null, taxaInterB = interB !== undefined ? (interB / pb.visualizacoes) * 100 : null;
      const notaP = pa ? per(pa) : 'suba o print da visão geral';
      const d = (k) => (pa && pb && pa[k] !== undefined && pb[k] !== undefined ? delta(pa[k], pb[k]) : '');
      return `${sub}
      ${nl.exemplo ? `<div class="callout" style="margin-bottom:16px">${tagExemplo} Sem conexão com o servidor (teste local). No painel publicado, a leitura dos prints fica disponível aqui.</div>` : ''}
      ${MSG ? `<div class="callout" style="margin-bottom:16px">${esc(MSG)}</div>` : ''}
      <div class="grid g-main">
        <div class="card">${cardH('Prints da newsletter', ult ? `Último envio ${dataCurta(ymdDe(ult.em))}` : 'Nenhum print ainda', 'nl_prints', 'linkedin')}
          <label class="ln-drop" id="nl-drop"><input type="file" id="nl-arq" accept="image/png,image/jpeg,image/webp" multiple hidden><b>${LENDO ? 'Lendo os prints...' : '+ Enviar prints'}</b><span>${LENDO ? esc(LENDO_TXT || 'Leva uns segundos. Não feche a página.') : 'Escolha, arraste ou cole com Ctrl+V · PNG ou JPG · vários de uma vez'}</span></label>
          <div class="ln-acoes"><button type="button" class="btn" id="nl-manual" ${LENDO ? 'disabled' : ''}>Preencher à mão</button></div>
          ${comoTirar()}
          ${(nl.leituras || []).length ? `<div class="lst mt-s">${nl.leituras.slice(0, 8).map((x) => `<div class="lst-i"><div>${x.origem === 'manual' ? 'Registro à mão' : `${x.prints || ''} ${x.prints === 1 ? 'print' : 'prints'}`}<small>${[x.panorama && `visão geral${x.texto ? ` (${esc(x.texto)})` : x.de ? ` (${dataCurta(x.de)} a ${dataCurta(x.ate)})` : ''}`, x.nEdicoes && `${x.nEdicoes} ${x.nEdicoes === 1 ? 'edição' : 'edições'}`, x.publico && 'público'].filter(Boolean).join(' · ')}</small></div><div class="r"><small>${dataCurta(ymdDe(x.em))}</small><button type="button" class="lnk ln-apagar" data-nl-apagar="${esc(x.id)}">apagar</button></div></div>`).join('')}</div>` : ''}
        </div>
        <div class="card">${cardH('Inscritos ao longo do tempo', ins ? `${n(ins.v)} em ${dataCurta(ins.data)}` : 'Sem registro ainda', 'nl_insc', 'pessoas')}${graficoInscritos(serieInscritos())}</div>
      </div>
      ${REVISAO ? revisao() : ''}
      ${!nl.temDados && !REVISAO ? `<div class="callout mt"><b>Ainda sem dados da newsletter</b>Mande o print da visão geral da newsletter e os prints das últimas edições. A leitura tira os números, você confere e salva. Daí em diante a tela cruza tudo com o perfil e o CRM.</div>` : nl.temDados ? `
      <div class="grid g-kpi mt">
        ${kpi({ ico: 'pessoas', label: 'Inscritos', tip: 'nl_insc', valor: ins ? n(ins.v) : '–', delta: ins && ins.ant ? delta(ins.v, ins.ant.v) : '', nota: ins ? (ins.ant ? `vs ${dataCurta(ins.ant.data)}` : `em ${dataCurta(ins.data)}`) : 'sem registro' })}
        ${kpi({ ico: 'alvo', label: 'Novos inscritos', tip: 'nl_novos', valor: pa && pa.novosInscritos !== undefined ? n(pa.novosInscritos) : '–', delta: d('novosInscritos'), nota: notaP })}
        ${kpi({ ico: 'livro', label: 'Visualizações', tip: 'nl_vis', valor: pa && pa.visualizacoes !== undefined ? n(pa.visualizacoes) : '–', delta: d('visualizacoes'), nota: notaP })}
        ${kpi({ ico: 'envio', label: 'Abertura do e-mail', tip: 'nl_abert', valor: pa && pa.aberturaEmail !== undefined ? pct(pa.aberturaEmail * 100) : '–', delta: pa && pb && pa.aberturaEmail !== undefined && pb.aberturaEmail !== undefined ? deltaPts(pa.aberturaEmail * 100, pb.aberturaEmail * 100) : '', nota: pa && pa.envios !== undefined ? `${n(pa.envios)} e-mails enviados` : notaP })}
        ${kpi({ ico: 'olho', label: 'Impressões', tip: 'nl_impr', valor: pa && pa.impressoes !== undefined ? compacto(pa.impressoes) : '–', delta: d('impressoes'), nota: notaP })}
        ${kpi({ ico: 'faisca', label: 'Interações por 100 leitores', tip: 'nl_inter', valor: taxaInter !== null ? n(taxaInter, 1) : '–', delta: taxaInter !== null && taxaInterB !== null ? deltaPts(taxaInter, taxaInterB, '') : '', nota: notaP })}
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Newsletter x perfil e negócio', 'O que a newsletter faz pelo resto do LinkedIn', 'nl_cruz', 'grafico')}${cruzamento(pa)}</div>
        <div class="card">${cardH('O que os números mostram', 'Leitura automática', '', 'faisca')}${leituras(A, ef)}</div>
      </div>
      <div class="card mt">${cardH('Edições', `${A.eds.length} ${A.eds.length === 1 ? 'edição registrada' : 'edições registradas'}`, 'nl_edicoes', 'trofeu')}${tabelaEdicoes(A)}</div>
      <div class="grid g-main mt">
        <div class="card">${cardH('A edição puxa o perfil?', 'Seguidores e impressões do perfil depois de cada edição', 'nl_halo', 'pessoas')}${halo(ef)}</div>
        <div class="card">${cardH('Quem assina', 'Público dos inscritos', 'nl_publico', 'pessoas')}${publico()}</div>
      </div>` : ''}`;
    },
  };

  // colar print com Ctrl+V em qualquer lugar da tela da newsletter
  document.addEventListener('paste', (e) => {
    if ((location.hash || '') !== '#/linkedin-newsletter' || LENDO) return;
    if (e.target && e.target.closest && e.target.closest('input, textarea')) return;
    const fs = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => f.type.startsWith('image/'));
    if (fs.length) { e.preventDefault(); lerArquivos(fs); }
  });

  P.aoRenderizar((k) => {
    if (k !== 'linkedin-newsletter') return;
    const arq = $('#nl-arq');
    if (arq) arq.addEventListener('change', () => { if (arq.files.length) lerArquivos([...arq.files]); });
    const drop = $('#nl-drop');
    if (drop) {
      ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('sobre'); }));
      ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('sobre'); }));
      drop.addEventListener('drop', (e) => { const fs = [...(e.dataTransfer.files || [])]; if (fs.length && !LENDO) lerArquivos(fs); });
    }
    const man = $('#nl-manual');
    if (man) man.addEventListener('click', () => { REVISAO = { leitura: vazia(), miniaturas: [], prints: 0, manual: true }; MSG = ''; P.redesenhar(); const rev = $('#nl-rev'); if (rev) rev.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    const f = $('#nl-form');
    if (f) {
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!real()) { MSG = 'No modo de exemplo nada é salvo.'; P.redesenhar(); return; }
        const b = f.querySelector('[type="submit"]'); b.disabled = true;
        try {
          const j = await chamar('newsletter-salvar', { leitura: lerFormulario(f), prints: REVISAO.prints, origem: REVISAO.manual && !REVISAO.prints ? 'manual' : 'print' });
          atualizarDados(j);
          REVISAO.miniaturas.forEach((u) => URL.revokeObjectURL(u));
          REVISAO = null; MSG = 'Leitura salva.';
        } catch (err) { MSG = `Não foi possível salvar: ${err.message}`; b.disabled = false; }
        P.redesenhar();
      });
      $('#nl-descartar').addEventListener('click', () => { REVISAO.miniaturas.forEach((u) => URL.revokeObjectURL(u)); REVISAO = null; MSG = ''; P.redesenhar(); });
      $('#nl-ed-mais').addEventListener('click', () => { const corpo = $('#nl-ed-corpo'); corpo.insertAdjacentHTML('beforeend', linhaEdicao({}, corpo.children.length)); });
      f.addEventListener('click', (e) => { const t = e.target.closest('.nl-ed-tirar'); if (t) t.closest('tr').remove(); });
    }
    document.querySelectorAll('[data-nl-ed]').forEach((tr) => tr.addEventListener('click', () => { ABERTA = ABERTA === tr.dataset.nlEd ? null : tr.dataset.nlEd; P.redesenhar(); }));
    document.querySelectorAll('[data-nl-apagar]').forEach((b) => {
      b.dataset.original = b.textContent;
      b.addEventListener('click', async () => {
        if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = 'confirmar'; setTimeout(() => { if (document.body.contains(b)) { b.dataset.certeza = ''; b.textContent = b.dataset.original; } }, 5000); return; }
        if (!real()) return;
        b.disabled = true;
        try { atualizarDados(await chamar('newsletter-apagar', { id: b.dataset.nlApagar })); MSG = 'Leitura apagada.'; } catch (err) { MSG = `Não foi possível apagar: ${err.message}`; }
        P.redesenhar();
      });
    });
  });
})();
