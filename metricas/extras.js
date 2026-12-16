/* Painel de métricas | SEO e GEO, Referências do Instagram, blocos novos da aba Site e registros da Presença */
(function () {
  'use strict';
  const P = window.PAINEL;
  if (!P) return;
  const { $, n, compacto, pct, esc, soma, clamp, kpi, cardH, delta, deltaPts, barrasLista, mediana, ymdLocal, dataCurta, tagExemplo, janela, graficoCard, subnavIg, horaColeta, nomePagina, i } = P.h;
  const DIA = 864e5;
  const D = () => P.dados();

  Object.assign(P.TIPS, {
    seo_cliques: ['Cliques que o seu site recebeu no Google.', 'Search Console, no período escolhido. Tem 2 a 3 dias de atraso.'],
    seo_impr: ['Quantas vezes o seu site apareceu nos resultados do Google.', 'Search Console. Impressão conta mesmo quando a pessoa não rola até o seu resultado.'],
    seo_ctr: ['De cada 100 vezes que apareceu, quantas viraram clique.', 'Cliques ÷ impressões × 100. Título e descrição da página são o que mexe nesse número.'],
    seo_pos: ['Posição média do site nos resultados.', 'Média ponderada pelas impressões. Quanto menor, melhor: 1 a 10 é a primeira página.'],
    seo_marca: ['Buscas que já tinham o seu nome.', 'Impressões de buscas com "sturmer" ou "jacir". Mede quanta gente já te conhece e procura por você. Les Binet mostrou que a busca pela marca costuma antecipar o crescimento do negócio.'],
    seo_ia: ['Visitas que chegaram ao site vindas de assistentes de IA.', 'GA4: sessões cuja origem é ChatGPT, Perplexity, Gemini, Claude, Copilot e outros. AI Overviews e o Modo IA do Google entram como busca orgânica, não aqui. Ao lado, quantas dessas visitas viraram lead.'],
    seo_split: ['Quanto do Google vem de quem já te conhece e quanto vem de descoberta.', 'Marca: buscas com seu nome. Descoberta: todas as outras, de quem chegou pelo assunto. O site cresce de verdade quando a descoberta cresce.'],
    seo_quase: ['Buscas em que você está quase na primeira página.', 'Consultas sem o seu nome com posição média entre 8 e 20 no período, ordenadas por impressões. Reforçar o artigo dessas buscas (título com a pergunta, resposta no primeiro parágrafo, links internos) é a vitória mais barata de SEO.'],
    seo_desc: ['As buscas de descoberta que mais mostraram o site.', 'Consultas sem o seu nome, somando todas as páginas. Mostra quais assuntos o Google já associa a você.'],
    seo_paginas: ['Páginas do site com mais presença no Google.', 'Search Console por página no período: cliques, impressões, taxa de clique e posição média.'],
    seo_indexadas: ['Quanto do site o Google já mostra.', 'Páginas que tiveram pelo menos uma impressão nos últimos 90 dias ÷ endereços do sitemap. É uma aproximação: página que nunca apareceu pode estar indexada sem ser mostrada.'],
    seo_pilares: ['Como cada pilar de conteúdo da estratégia está no Google.', 'Artigos do blog agrupados pelos pilares da estratégia de tráfego orgânico (pelo título), com cliques e impressões do Search Console no período.'],
    seo_mix: ['Se o calendário segue 2 posts de busca para 1 de autoridade.', 'Posts dos últimos 30 dias. "Busca" quando o título é uma pergunta (termina com "?") ou começa como alguém digita no Google: "como fazer", "o que é", "quanto custa", "qual é", "vale a pena", "diferença entre". O resto conta como autoridade. É uma estimativa pelo título.'],
    seo_copilot: ['Quantas vezes o Copilot e os resumos do Bing usaram seu site como fonte.', 'Relatório AI Performance do Bing Webmaster Tools, registrado à mão na checagem mensal da aba Presença. Cobre só o ecossistema da Microsoft.'],
    site_funil: ['Onde as pessoas desistem no caminho até o contato.', 'Visitantes do site, quem abriu a página de contato, quem começou a preencher o formulário (formulario_inicio), quem clicou em enviar (formulario_envio) e os leads confirmados (generate_lead). Cada etapa mostra o % da anterior.'],
    site_rolagem: ['Até onde as pessoas rolam a página inicial.', 'De cada 100 visitantes da Início, quantos viram cada seção (evento secao_visualizada). A queda mostra onde o interesse acaba.'],
    site_servicos: ['Os serviços que mais chamam atenção.', 'Cliques nas linhas e no índice da página Serviços (servico_click).'],
    site_indicador: ['Uso do indicador de serviço com IA da página Serviços.', 'indicador_servico: cada vez que a IA indicou um serviço. indicador_contato: cliques no botão de contato depois da indicação. Abaixo, os serviços mais indicados.'],
    site_faq: ['As perguntas frequentes mais abertas.', 'Evento faq_abrir. Bom termômetro das dúvidas e objeções de quem visita.'],
    site_entrada: ['Por qual página as pessoas chegam ao site.', 'Página de entrada da sessão no GA4, com quantas dessas sessões viraram lead.'],
    site_publico: ['Quem visita: aparelho, novos e recorrentes, de onde.', 'GA4 no período. Estados vêm da localização aproximada do acesso.'],
    ref_tab: ['Seu perfil lado a lado com os perfis que você usa de referência.', 'Dados públicos lidos pela API da Meta (Business Discovery) uma vez por dia: seguidores, publicações e as últimas 40 postagens de cada um. Engajamento = (curtidas + comentários) ÷ seguidores, mediana dos posts. Perfis pequenos tendem a ter taxa maior: compare ritmo e formato com mais peso que a taxa.'],
    ref_top: ['Os posts das referências que mais fugiram da média do próprio perfil.', 'Interações (curtidas + comentários) de cada post ÷ mediana do perfil. 3x quer dizer que o post rendeu o triplo do normal daquela conta: é o que mais vale estudar como formato, gancho e tema.'],
    ref_fmt: ['Qual formato rende acima do normal nas suas referências.', 'Para cada formato, a média de "x da mediana do perfil" dos posts. Acima de 1,0x, o formato puxa mais que a média das próprias contas.'],
    ref_marc: ['Posts de outros perfis que marcaram o @juniorsturmer.', 'Endpoint de marcações da API do Instagram, lido uma vez por dia. Entra na Nota de Presença.'],
    pr_acoes: ['O que você plantou para ser citado: pautas, podcasts, palestras, créditos em sites de clientes.', 'Registro manual. A estratégia prevê pelo menos 1 ação de autoridade externa por mês, além dos créditos de clientes. O resultado aparece depois como menção.'],
    pr_ia_form: ['Registre a checagem do mês nas IAs.', 'Faça as 5 perguntas em ChatGPT, Gemini, Claude e Perplexity, com o modo de busca ligado e sem estar logado na sua conta, e marque onde você foi citado. A nota usa a checagem mais recente dos últimos 90 dias: citações ÷ 20.'],
  });

  // ---------- séries do SEO para o gráfico ----------
  P.GRAF.seoCliques = { nome: 'Cliques no Google', serie: 'seoCliques' };
  P.GRAF.seoImpressoes = { nome: 'Impressões', serie: 'seoImpressoes' };
  P.GRAF.seoMarca = { nome: 'Buscas pelo nome', serie: 'seoMarca' };
  (() => {
    const r = (seed) => { let a = seed; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; };
    const g = r(7);
    P.S.seoImpressoes = P.datas.map((_, k) => Math.round((k < 40 ? 0 : 8 + k * 0.9) * (0.7 + g() * 0.6)));
    P.S.seoCliques = P.S.seoImpressoes.map((v) => Math.round(v * (0.03 + g() * 0.04)));
    P.S.seoMarca = P.S.seoImpressoes.map((v) => Math.round(v * (0.2 + g() * 0.2)));
  })();
  P.aoCarregar((dd) => {
    const s = dd && dd.seo && dd.seo.serie;
    if (s && s.seoCliques.length === P.DIAS) Object.assign(P.S, s);
  });
  const realSeo = () => Boolean(D() && D().seo);
  const realSite = () => Boolean(D() && D().siteMais);

  // ---------- exemplos ----------
  const EX_SEO = {
    atual: { cliques: 46, impressoes: 2310, ctr: 2, posicao: 18.4 }, ant: { cliques: 21, impressoes: 1180, ctr: 1.8, posicao: 24.1 },
    marca: { cliques: 31, impressoes: 420, ctr: 7.4, posicao: 1.6 }, marcaAnt: { cliques: 18, impressoes: 260, ctr: 6.9, posicao: 1.9 },
    quaseLa: [['o que é posicionamento de marca', '/blog/posicionamento-de-marca/', 310, 4, 11.2], ['quando fazer rebranding', '/blog/rebranding/', 180, 2, 14.8], ['território de marca', '/blog/territorio-de-marca/', 140, 3, 9.1], ['marca forte cobra mais', '/blog/marca-e-preco/', 90, 1, 17.6]],
    descoberta: [['posicionamento de marca', 4, 520, 22.1], ['território de marca', 3, 210, 9.4], ['o que é marca', 1, 190, 41.2], ['rebranding de empresa', 2, 160, 16.3]],
    paginas: [['https://juniorsturmer.com.br/', 30, 610, 4.9, 4.2], ['https://juniorsturmer.com.br/blog/posicionamento-de-marca/', 6, 480, 1.3, 13.8], ['https://juniorsturmer.com.br/servicos/', 4, 220, 1.8, 9.7]],
    paginasComImpressao: 19,
  };
  const EX_SITE = {
    funil: { atual: { contato: 61, inicio: 22, envio: 7, lead: 6 }, ant: { contato: 40, inicio: 14, envio: 5, lead: 4 } },
    indicador: { usos: 38, usosAnt: 20, contato: 9, servicos: [['estrategia', 17], ['identidade', 12], ['diagnostico', 6], ['experiencias', 3]] },
    servicos: [['estrategia-e-posicionamento', 41], ['identidade-visual', 33], ['diagnostico-de-marca', 18], ['experiencias-de-marca', 9]],
    faq: [['Quanto tempo leva um projeto?', 14], ['Você faz só o logo?', 11], ['Preciso contratar todos os serviços?', 7]], faqTotal: 32,
    entrada: [['/', 380, 3], ['/blog/sua-marca-nao-e-o-seu-logo/', 120, 1], ['/servicos/', 64, 2], ['/blog/posicionamento-de-marca/', 51, 0]],
    dispositivo: [['mobile', 412], ['desktop', 230], ['tablet', 9]], novos: [['new', 540], ['returning', 111]],
    estados: [['Brazil', 'Parana', 260], ['Brazil', 'Sao Paulo', 140], ['Brazil', 'Santa Catarina', 51], ['Brazil', 'Rio Grande do Sul', 33]],
    homeUsuarios: 380, temSecoes: true,
    secoes: [{ pos: 1, nome: 'topo', usuarios: 380 }, { pos: 2, nome: 'destaque', usuarios: 262 }, { pos: 3, nome: 'lista', usuarios: 201 }, { pos: 4, nome: 'projetos', usuarios: 160 }, { pos: 5, nome: 'sobre', usuarios: 118 }, { pos: 6, nome: 'frase_assinatura', usuarios: 96 }, { pos: 7, nome: 'faq', usuarios: 80 }, { pos: 8, nome: 'contato', usuarios: 61 }],
    ias: { fontes: [['chatgpt.com', 7, 1], ['perplexity.ai', 2, 0], ['gemini.google.com', 1, 0]], sessoes: 10, sessoesAnt: 4, leads: 1 },
  };
  const seo = () => (realSeo() ? D().seo : EX_SEO);
  const siteM = () => (realSite() ? D().siteMais : EX_SITE);

  // ---------- SEO e GEO ----------
  const PILARES = [
    ['Posicionamento de marca', /posicion|diferenci|concorr/i],
    ['Identidade visual', /identidade|logo|manual de marca|cor |cores|tipograf|embalagem|visual/i],
    ['Rebranding', /rebrand|reposicion|marca ficou|cresceu/i],
    ['Diagnóstico e marca x preço', /diagn[oó]st|pre[cç]o|cobra|margem|valor da marca|ativo/i],
    ['Arquitetura e território', /arquitetura|territ[oó]rio|submarca|portf[oó]lio de marcas/i],
    ['Contratar estratégia de marca', /contratar|ag[eê]ncia|freela|estrategista|escolher quem|projeto de marca/i],
    ['Transporte, logística e agro', /transport|log[ií]stic|agro|caminh|frota|truck/i],
  ];
  const pilarDe = (t) => { const p = PILARES.find(([, re]) => re.test(t)); return p ? p[0] : 'Outros temas'; };
  // título de busca: pergunta de verdade (termina com "?") ou começa como o empresário digita no Google
  const ehBusca = (t) => /\?$|^(como (fazer|escolher|saber|criar|montar|definir|diferenciar|contratar|cobrar)|o que (é|são|faz|entra)|qual (é|o|a)|quais (são|os|as)|quanto (custa|cobrar|vale)|vale a pena|diferen[cç]a entre)\b/i.test(String(t).trim());
  let URLS_SITEMAP = null;
  async function contarSitemap() {
    if (URLS_SITEMAP !== null) return;
    URLS_SITEMAP = 0;
    try { const r = await fetch('/sitemap.xml', { cache: 'no-store' }); if (r.ok) { URLS_SITEMAP = ((await r.text()).match(/<loc>/g) || []).length; P.redesenhar(); } } catch (e) { /* sem sitemap */ }
  }
  const curta = (u) => { try { const x = new URL(u); return x.pathname; } catch (e) { return u; } };

  function cardIas(M) {
    const ia = M.ias || { fontes: [], sessoes: 0, sessoesAnt: 0, leads: 0 };
    const NOMES = [[/chatgpt|openai/, 'ChatGPT'], [/perplexity/, 'Perplexity'], [/gemini|bard/, 'Gemini'], [/claude|anthropic/, 'Claude'], [/copilot/, 'Copilot'], [/deepseek/, 'DeepSeek'], [/grok/, 'Grok'], [/meta\.ai/, 'Meta AI']];
    const agrup = {};
    ia.fontes.forEach(([f, s, l]) => { const nm = (NOMES.find(([re]) => re.test(f)) || [0, f])[1]; const o = agrup[nm] || (agrup[nm] = [0, 0]); o[0] += s; o[1] += l; });
    const lista = Object.entries(agrup).sort((a, b) => b[1][0] - a[1][0]);
    return `<div class="card">${cardH('Visitas vindas de IAs', `${n(ia.sessoes)} ${ia.sessoes === 1 ? 'sessão' : 'sessões'} ${delta(ia.sessoes, ia.sessoesAnt)}${ia.leads ? ` · ${n(ia.leads)} ${ia.leads === 1 ? 'lead' : 'leads'}` : ''}`, 'seo_ia', 'faisca')}
      ${lista.length ? `<div class="lst">${lista.map(([nm, [s, l]]) => `<div class="lst-i"><div>${esc(nm)}</div><div class="r"><b>${n(s)}</b> ${s === 1 ? 'sessão' : 'sessões'}${l ? ` · ${n(l)} lead${l === 1 ? '' : 's'}` : ''}</div></div>`).join('')}</div>` : '<div class="card-s">Nenhuma visita vinda de IA no período. Quando aparecer, é sinal de que alguma resposta citou e linkou o seu site.</div>'}
    </div>`;
  }

  P.VIEWS.seo = {
    nome: 'SEO e GEO', ico: 'lupa', sub: 'Como o site aparece no Google e nas IAs, e o que reforçar.',
    html() {
      contarSitemap();
      const s = seo();
      const M = siteM();
      const ia = M.ias || { sessoes: 0, sessoesAnt: 0, leads: 0 };
      const desc = { impressoes: s.atual.impressoes - s.marca.impressoes, cliques: s.atual.cliques - s.marca.cliques };
      const descAnt = { impressoes: s.ant.impressoes - s.marcaAnt.impressoes, cliques: s.ant.cliques - s.marcaAnt.cliques };
      const pctDesc = s.atual.impressoes ? (desc.impressoes / s.atual.impressoes) * 100 : 0;
      // pilares
      const posts = P.POSTS_BLOG || [];
      const pil = {};
      posts.forEach((p) => { const k = pilarDe(p.t); const o = pil[k] || (pil[k] = { posts: 0, c: 0, i: 0 }); o.posts += 1; if (p.g) { o.c += p.g.cliques || 0; o.i += p.g.impressoes || 0; } });
      const pilares = [...PILARES.map(([k]) => k), 'Outros temas'].map((k) => [k, pil[k] || { posts: 0, c: 0, i: 0 }]);
      const lista = P.listaPosts() || [];
      const corte = ymdLocal(new Date(Date.now() - 30 * DIA));
      const recentes = lista.filter((a) => a.data >= corte);
      const busca = recentes.filter((a) => ehBusca(a.titulo)).length;
      const copilot = (() => { const pr = D() && D().presenca && D().presenca.ia; const m = pr && pr.meses && pr.meses.find((x) => x.copilot !== null && x.copilot !== undefined); return m || null; })();
      const cobertura = URLS_SITEMAP ? clamp((s.paginasComImpressao / URLS_SITEMAP) * 100, 0, 100) : null;
      return `
      ${realSeo() ? '' : `<div class="callout" style="margin-bottom:16px">${tagExemplo} Números de exemplo nesta aba até o Search Console responder.</div>`}
      <div class="grid g-kpi">
        ${kpi({ ico: 'clique', label: 'Cliques no Google', tip: 'seo_cliques', valor: n(s.atual.cliques), delta: delta(s.atual.cliques, s.ant.cliques) })}
        ${kpi({ ico: 'olho', label: 'Impressões', tip: 'seo_impr', valor: compacto(s.atual.impressoes), delta: delta(s.atual.impressoes, s.ant.impressoes) })}
        ${kpi({ ico: 'faisca', label: 'Taxa de clique', tip: 'seo_ctr', valor: pct(s.atual.ctr), delta: deltaPts(s.atual.ctr, s.ant.ctr) })}
        ${kpi({ ico: 'trofeu', label: 'Posição média', tip: 'seo_pos', valor: s.atual.posicao ? n(s.atual.posicao, 1) : '–', delta: s.ant.posicao && s.atual.posicao ? `<span class="delta ${s.atual.posicao < s.ant.posicao ? 'up' : s.atual.posicao > s.ant.posicao ? 'down' : 'flat'}">${s.atual.posicao < s.ant.posicao ? 'subiu' : s.atual.posicao > s.ant.posicao ? 'caiu' : 'igual'}</span>` : '', nota: s.ant.posicao ? `antes ${n(s.ant.posicao, 1)}` : undefined })}
        ${kpi({ ico: 'pessoas', label: 'Buscas pelo seu nome', tip: 'seo_marca', valor: n(s.marca.impressoes), delta: delta(s.marca.impressoes, s.marcaAnt.impressoes) })}
        ${kpi({ ico: 'faisca', label: 'Visitas vindas de IAs', tip: 'seo_ia', valor: n(ia.sessoes), delta: delta(ia.sessoes, ia.sessoesAnt), nota: ia.leads ? `${n(ia.leads)} ${ia.leads === 1 ? 'virou lead' : 'viraram lead'}` : undefined })}
      </div>
      <div class="grid g-main mt">
        ${graficoCard('seo', ['seoCliques', 'seoImpressoes', 'seoMarca'], 'Google ao longo do tempo', 'Search Console, diário (2 a 3 dias de atraso)')}
        <div class="card">${cardH('Marca e descoberta', 'Impressões no período', 'seo_split', 'grafico')}
          <div class="split"><span style="width:${100 - pctDesc}%" class="split-m"></span><span style="width:${pctDesc}%" class="split-d"></span></div>
          <div class="lst">
            <div class="lst-i"><div><b>Descoberta</b><small>quem chegou pelo assunto</small></div><div class="r"><b>${n(desc.impressoes)}</b> impr. ${delta(desc.impressoes, descAnt.impressoes)}<small>${n(desc.cliques)} cliques</small></div></div>
            <div class="lst-i"><div><b>Marca</b><small>quem buscou seu nome</small></div><div class="r"><b>${n(s.marca.impressoes)}</b> impr. ${delta(s.marca.impressoes, s.marcaAnt.impressoes)}<small>${n(s.marca.cliques)} cliques</small></div></div>
          </div>
          <div class="callout-s mt-s">${pctDesc >= 60 ? '<b>A maior parte já é descoberta.</b> O site está sendo achado pelo assunto, não só por quem te conhece.' : '<b>Ainda depende do seu nome.</b> Artigos de busca (perguntas reais do empresário) são o que faz a descoberta crescer.'}</div>
          <div class="mt">${cardH('Cobertura no Google', '', 'seo_indexadas')}${cobertura === null ? `<div class="card-s">${n(s.paginasComImpressao)} páginas apareceram no Google nos últimos 90 dias.</div>` : `<div class="hbar"><span>${n(s.paginasComImpressao)} de ${n(URLS_SITEMAP)} páginas</span><div class="bar"><span style="width:${cobertura}%"></span></div><b>${n(cobertura, 0)}%</b></div>`}</div>
        </div>
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Quase na primeira página', 'Posição 8 a 20, sem o seu nome', 'seo_quase', 'alvo')}
          ${s.quaseLa.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Busca</th><th>Página</th><th class="n">Impr.</th><th class="n">Cliques</th><th class="n">Posição</th></tr></thead><tbody>${s.quaseLa.map(([q, pg, im, c, po]) => `<tr><td><b>${esc(q)}</b></td><td><small>${esc(nomePagina(curta(pg)))}</small></td><td class="n">${n(im)}</td><td class="n">${n(c)}</td><td class="n">${n(po, 1)}</td></tr>`).join('')}</tbody></table></div>
          <div class="callout-s mt-s"><b>O que fazer:</b> abra o artigo da primeira linha, coloque a busca no título e no primeiro parágrafo, responda direto nas primeiras linhas e linke ele a partir de 2 ou 3 artigos mais lidos.</div>` : '<div class="card-s">Nenhuma busca nessa faixa ainda. Com o domínio novo, ela costuma aparecer depois de 4 a 8 semanas de Search Console.</div>'}
        </div>
        ${cardIas(M)}
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Páginas no Google', 'No período escolhido', 'seo_paginas', 'site')}
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Página</th><th class="n">Cliques</th><th class="n">Impr.</th><th class="n">Taxa</th><th class="n">Posição</th></tr></thead><tbody>${s.paginas.slice(0, 10).map(([pg, c, im, ctr, po]) => `<tr><td>${esc(nomePagina(curta(pg)))}<small class="card-s" style="display:block">${esc(curta(pg))}</small></td><td class="n">${n(c)}</td><td class="n">${n(im)}</td><td class="n">${pct(ctr)}</td><td class="n">${n(po, 1)}</td></tr>`).join('') || '<tr><td colspan="5" class="card-s">Sem páginas no período.</td></tr>'}</tbody></table></div>
        </div>
        <div class="card">${cardH('Assuntos que o Google liga a você', 'Buscas de descoberta', 'seo_desc', 'lupa')}
          <div class="lst">${s.descoberta.slice(0, 8).map(([q, c, im, po]) => `<div class="lst-i"><div>${esc(q)}<small>posição ${n(po, 1)}</small></div><div class="r"><b>${n(im)}</b> impr.${c ? `<small>${n(c)} cliques</small>` : ''}</div></div>`).join('') || '<div class="lst-i"><div><small>Ainda sem buscas de descoberta.</small></div></div>'}</div>
        </div>
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Pilares de conteúdo', 'Artigos do blog por pilar da estratégia', 'seo_pilares', 'livro')}
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pilar</th><th class="n">Artigos</th><th class="n">Impressões</th><th class="n">Cliques</th></tr></thead><tbody>${pilares.filter(([k, o]) => o.posts || k !== 'Outros temas').map(([k, o]) => `<tr class="${o.posts ? '' : 'apagado'}"><td>${esc(k)}</td><td class="n">${n(o.posts)}</td><td class="n">${n(o.i)}</td><td class="n">${n(o.c)}</td></tr>`).join('')}</tbody></table></div>
          <div class="card-s" style="margin-top:8px">Pilar sem artigo é espaço livre: cada um pede um guia completo e 3 ou 4 artigos de pergunta em volta.</div>
        </div>
        <div class="card">${cardH('Busca e autoridade', 'Posts dos últimos 30 dias', 'seo_mix', 'grafico')}
          ${recentes.length ? `<div class="bdet-n"><div><b>${n(busca)}</b><small>de busca</small></div><div><b>${n(recentes.length - busca)}</b><small>de autoridade</small></div><div><b>${n(recentes.length)}</b><small>no total</small></div></div>
          <div class="callout-s mt-s">${busca * 1 >= (recentes.length - busca) * 2 ? '<b>Na proporção.</b> 2 de busca para 1 de autoridade.' : `<b>Faltam posts de busca.</b> A estratégia pede 2 para cada 1 de autoridade. Para equilibrar, os próximos ${Math.max(1, (recentes.length - busca) * 2 - busca)} poderiam ser perguntas reais do empresário.`}</div>
          <div class="lst mt-s">${recentes.slice(0, 6).map((a) => `<div class="lst-i"><div>${esc(a.titulo)}<small>${dataCurta(a.data)}</small></div><div class="r">${ehBusca(a.titulo) ? '<span class="tag ok">busca</span>' : '<span class="tag crm-et">autoridade</span>'}</div></div>`).join('')}</div>` : '<div class="card-s">Nenhum post nos últimos 30 dias.</div>'}
          <div class="mt">${cardH('Copilot e Bing', copilot ? `${n(copilot.copilot)} citações em ${copilot.mes.split('-').reverse().join('/')}` : 'Sem registro ainda', 'seo_copilot')}<div class="card-s">Veja no Bing Webmaster Tools, em AI Performance, e registre na checagem mensal da aba <a class="lnk" href="#/presenca">Presença</a>.</div></div>
        </div>
      </div>`;
    },
  };

  // ---------- aba Site: blocos novos ----------
  const NOME_SECAO = { topo: 'Topo', destaque: 'Diferencial', lista: 'Serviços', projetos: 'Projetos', sobre: 'Sobre', frase_assinatura: 'Frase', faq: 'Perguntas', contato: 'Contato', bastidores: 'Bastidores' };
  const NOME_SERV = { estrategia: 'Estratégia e posicionamento', 'estrategia-e-posicionamento': 'Estratégia e posicionamento', identidade: 'Identidade visual', 'identidade-visual': 'Identidade visual', diagnostico: 'Diagnóstico', 'diagnostico-de-marca': 'Diagnóstico', experiencias: 'Experiências', 'experiencias-de-marca': 'Experiências', pagina_servicos: 'Índice de serviços', nenhum: 'Nenhum' };
  const NOME_DISP = { mobile: 'Celular', desktop: 'Computador', tablet: 'Tablet' };
  function etapa(nome, v, base, ant) {
    return `<div class="hbar"><span>${nome}</span><div class="bar"><span style="width:${base ? clamp((v / base) * 100, 0, 100) : 0}%"></span></div><b>${n(v)}${ant !== undefined && ant ? ` <small class="card-s">${n((v / ant) * 100, 0)}%</small>` : ''}</b></div>`;
  }
  function blocosSite() {
    const M = siteM();
    const R = P.real('site') ? D().site : null;
    const visitantes = R ? R.atual.usuarios : 651;
    const f = M.funil.atual;
    const conv = (a, b) => (b ? (a / b) * 100 : 0);
    const totD = soma(M.dispositivo.map((x) => x[1])) || 1;
    const totN = soma(M.novos.map((x) => x[1])) || 1;
    const secoes = M.secoes || [];
    const base = M.homeUsuarios || (secoes[0] && secoes[0].usuarios) || 0;
    const ind = M.indicador || { usos: 0, contato: 0, servicos: [] };
    const piorEtapa = [['página de contato → começar o formulário', conv(f.inicio, f.contato)], ['começar → enviar', conv(f.envio, f.inicio)]].filter((x) => x[1] > 0).sort((a, b) => a[1] - b[1])[0];
    return `
      ${realSite() ? '' : `<div class="callout mt">${tagExemplo} Os blocos abaixo usam exemplo até o GA4 responder.</div>`}
      <div class="grid g-2 mt">
        <div class="card">${cardH('Caminho até o contato', 'No período', 'site_funil', 'alvo')}
          ${etapa('Visitaram o site', visitantes, visitantes)}${etapa('Abriram a página de contato', f.contato, visitantes, visitantes)}${etapa('Começaram o formulário', f.inicio, visitantes, f.contato)}${etapa('Clicaram em enviar', f.envio, visitantes, f.inicio)}${etapa('Viraram lead', f.lead, visitantes, f.envio)}
          ${piorEtapa ? `<div class="callout-s mt-s">Maior perda: <b>${piorEtapa[0]}</b> (${n(piorEtapa[1], 0)}% seguem).${piorEtapa[0].startsWith('página') ? ' Vale mostrar na página de contato o que acontece depois do envio e em quanto tempo você responde.' : ' Vale revisar o tamanho do formulário e os campos obrigatórios.'}</div>` : ''}
        </div>
        <div class="card">${cardH('Até onde rolam na Início', 'De cada 100 visitantes da página', 'site_rolagem', 'grafico')}
          ${secoes.length ? secoes.map((s0) => { const v = base ? (s0.usuarios / base) * 100 : 0; return `<div class="hbar"><span>${s0.pos}. ${esc(NOME_SECAO[s0.nome] || s0.nome)}</span><div class="bar"><span style="width:${clamp(v, 0, 100)}%"></span></div><b>${n(Math.min(100, v), 0)}</b></div>`; }).join('') : `<div class="card-s">${M.temSecoes ? 'Sem visitas na Início no período.' : 'Aparece quando as dimensões "secao" e "secao_posicao" estiverem registradas no GA4.'}</div>`}
        </div>
      </div>
      <div class="grid g-3 mt">
        <div class="card">${cardH('Serviços mais clicados', 'Página Serviços', 'site_servicos')}${barrasLista(M.servicos.map(([k, q]) => [NOME_SERV[k] || k, q]))}</div>
        <div class="card">${cardH('Indicador com IA', 'Página Serviços', 'site_indicador', 'faisca')}
          <div class="bdet-n"><div><b>${n(ind.usos)}</b><small>indicações ${delta(ind.usos, ind.usosAnt)}</small></div><div><b>${n(ind.contato)}</b><small>foram ao contato</small></div><div><b>${ind.usos ? n((ind.contato / ind.usos) * 100, 0) : 0}%</b><small>conversão</small></div></div>
          <div class="mt-s">${ind.servicos.length ? barrasLista(ind.servicos.map(([k, q]) => [NOME_SERV[k] || k, q])) : '<div class="card-s">Sem uso no período.</div>'}</div></div>
        <div class="card">${cardH('Dúvidas mais abertas', `${n(M.faqTotal || 0)} aberturas`, 'site_faq')}${barrasLista(M.faq)}</div>
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Por onde entram', 'Página de entrada', 'site_entrada', 'site')}
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Página</th><th class="n">Sessões</th><th class="n">Leads</th></tr></thead><tbody>${M.entrada.map(([pg, s0, l]) => `<tr><td>${esc(nomePagina(pg))}<small class="card-s" style="display:block">${esc(pg)}</small></td><td class="n">${n(s0)}</td><td class="n">${l ? `<b>${n(l)}</b>` : '–'}</td></tr>`).join('') || '<tr><td colspan="3" class="card-s">Sem sessões.</td></tr>'}</tbody></table></div></div>
        <div class="card">${cardH('Quem visita', 'Aparelho, retorno e estado', 'site_publico', 'pessoas')}
          ${M.dispositivo.map(([d0, q]) => `<div class="hbar"><span>${esc(NOME_DISP[d0] || d0)}</span><div class="bar"><span style="width:${(q / totD) * 100}%"></span></div><b>${n((q / totD) * 100, 0)}%</b></div>`).join('')}
          <div class="mt-s">${M.novos.map(([k, q]) => `<div class="hbar"><span>${k === 'new' ? 'Primeira visita' : k === 'returning' ? 'Voltaram' : esc(k)}</span><div class="bar"><span style="width:${(q / totN) * 100}%"></span></div><b>${n((q / totN) * 100, 0)}%</b></div>`).join('')}</div>
          <div class="mt-s">${barrasLista(M.estados.map(([pais, uf, q]) => [pais === 'Brazil' ? uf : `${uf || pais} (${pais})`, q]))}</div></div>
      </div>
      <div class="grid g-main mt">${cardIas(M)}<div class="card">${cardH('Google', 'Mais na aba SEO e GEO', '', 'lupa', '<a class="btn" href="#/seo">Abrir</a>')}<div class="card-s">Tendência, marca e descoberta, buscas quase na primeira página e pilares de conteúdo.</div></div></div>`;
  }
  const siteOrig = P.VIEWS.site.html;
  P.VIEWS.site.html = function () { return siteOrig.call(this) + blocosSite(); };

  // ---------- Instagram: Referências ----------
  const realRef = () => Boolean(D() && D().referenciasIg);
  const NOME_FMT = { reel: 'Reels', carrossel: 'Carrosséis', estatico: 'Estáticos' };
  let MSG_REF = '';
  function analisarPerfil(p, seguidores) {
    const ms = (p.midias || []).filter((m) => m.dia);
    const hoje = ymdLocal(new Date());
    const inter = (m) => (m.curtidas || 0) + (m.comentarios || 0);
    const med = mediana(ms.map(inter)) || 1;
    const corte28 = ymdLocal(new Date(Date.now() - 28 * DIA));
    const em28 = ms.filter((m) => m.dia >= corte28).length;
    const datas = ms.map((m) => m.dia).sort();
    const span = datas.length > 1 ? Math.max(7, (new Date(datas[datas.length - 1]) - new Date(datas[0])) / DIA) : 28;
    const porSemana = em28 && em28 < ms.length ? em28 / 4 : ms.length ? (ms.length / span) * 7 : 0;
    const mix = {}; ms.forEach((m) => { mix[m.formato] = (mix[m.formato] || 0) + 1; });
    const horas = {}; ms.forEach((m) => { if (m.hora !== null && m.hora !== undefined) horas[m.hora] = (horas[m.hora] || 0) + 1; });
    const horaTop = Object.entries(horas).sort((a, b) => b[1] - a[1])[0];
    const fotos = p.fotos || [];
    const f30 = fotos.filter(([d]) => d >= ymdLocal(new Date(Date.now() - 30 * DIA)));
    const cresc = f30.length >= 2 ? f30[f30.length - 1][1] - f30[0][1] : null;
    const curtidasOcultas = ms.length && ms.every((m) => m.curtidas === null);
    return {
      usuario: p.usuario, nome: p.nome, seguidores: seguidores ?? p.seguidores, erro: p.erro, posts: ms.length,
      porSemana, mix: Object.fromEntries(Object.entries(mix).map(([k, q]) => [k, (q / (ms.length || 1)) * 100])),
      eng: seguidores || p.seguidores ? mediana(ms.map((m) => (inter(m) / (seguidores || p.seguidores)) * 100)) : null,
      comentarios: mediana(ms.map((m) => m.comentarios || 0)),
      views: mediana(ms.filter((m) => m.formato === 'reel' && m.views).map((m) => m.views)) || null,
      legenda: mediana(ms.map((m) => m.legenda || 0)),
      hora: horaTop ? Number(horaTop[0]) : null,
      cresc, crescPct: cresc !== null && f30[0][1] ? (cresc / f30[0][1]) * 100 : null,
      curtidasOcultas,
      tops: ms.filter((m) => (new Date(hoje) - new Date(m.dia)) / DIA >= 2).map((m) => ({ ...m, usuario: p.usuario, x: inter(m) / med })),
      med,
    };
  }
  function meuPerfil() {
    const I = D() && D().instagram;
    if (!I || !I.perfil) return null;
    const midias = (I.midias || []).filter((m) => m.formato !== 'story').sort((a, b) => String(b.dia).localeCompare(String(a.dia))).slice(0, 40)
      .map((m) => ({ formato: m.formato, dia: m.dia, hora: m.hora, curtidas: (m.i && m.i.likes) ?? null, comentarios: (m.i && m.i.comments) ?? null, views: (m.i && m.i.views) ?? null, legenda: m.legenda || 0, link: m.link, texto: m.texto }));
    return analisarPerfil({ usuario: I.perfil.usuario || 'juniorsturmer', midias, fotos: [] }, I.perfil.seguidores);
  }
  const EX_REF = () => ['taynavinci', 'rafabri7o', 'hyeser', 'e.b.a.c', 'penoni', 'williancelso', 'filipe.viana', 'olivamktig'].map((u, k) => {
    const seg = [48000, 31000, 126000, 89000, 210000, 64000, 23000, 15000][k];
    const midias = Array.from({ length: 30 }, (_, j) => ({ formato: ['reel', 'carrossel', 'reel', 'estatico', 'carrossel'][(j + k) % 5], dia: ymdLocal(new Date(Date.now() - (j * (2 + (k % 3)) + 1) * DIA)), hora: [8, 12, 18, 19, 21][(j + k) % 5], curtidas: Math.round(seg * (0.008 + ((j * 7 + k * 3) % 11) / 400)), comentarios: Math.round(seg * 0.0006 * (1 + ((j + k) % 4))), views: Math.round(seg * 0.4 * (1 + ((j * 3) % 5))), legenda: 300 + ((j * 97 + k * 41) % 1200), link: 'https://www.instagram.com/', texto: ['O erro que faz sua marca parecer pequena', 'Ninguém compra o que não entende', '3 sinais de que seu posicionamento está fraco', 'Bastidores de um rebranding', 'Pare de competir por preço'][(j + k) % 5] }));
    return { usuario: u, nome: '', seguidores: seg, midias, fotos: [[ymdLocal(new Date(Date.now() - 29 * DIA)), Math.round(seg * 0.97)], [ymdLocal(new Date()), seg]] };
  });
  function telaRef() {
    const R = realRef() ? D().referenciasIg : { perfis: [], dados: EX_REF(), marcacoes: { itens: [] }, coleta: null };
    const refs = R.dados.map((p) => analisarPerfil(p));
    const eu = meuPerfil() || (realRef() ? null : analisarPerfil({ usuario: 'juniorsturmer', midias: EX_REF()[6].midias.slice(0, 18).map((m) => ({ ...m, curtidas: Math.round(m.curtidas / 9), comentarios: Math.round(m.comentarios / 6) })), fotos: [] }, 3184));
    const validos = refs.filter((r) => r.posts);
    const medRef = (f) => mediana(validos.map(f).filter((v) => v !== null && v !== undefined));
    const fmtX = {};
    validos.forEach((r) => r.tops.forEach((m) => { (fmtX[m.formato] = fmtX[m.formato] || []).push(m.x); }));
    const fmtLista = Object.entries(fmtX).map(([k, xs]) => [k, soma(xs) / xs.length, xs.length]).sort((a, b) => b[1] - a[1]);
    const tops = validos.flatMap((r) => r.tops).filter((m) => m.x >= 1.5).sort((a, b) => b.x - a.x).slice(0, 12);
    const linha = (r, voce) => `<tr class="${voce ? 'ref-eu' : ''} ${r.erro ? 'apagado' : ''}"><td><a class="lnk" href="https://www.instagram.com/${esc(r.usuario)}/" target="_blank" rel="noopener noreferrer">@${esc(r.usuario)}</a>${voce ? ' <span class="tag feito">você</span>' : ''}${r.erro ? `<small class="card-s" style="display:block">${esc(/business|professional|not found|cannot be found|does not exist/i.test(r.erro) ? 'conta pessoal ou não encontrada: a Meta só mostra contas profissionais' : r.erro)}</small>` : ''}</td>
      <td class="n">${r.seguidores ? compacto(r.seguidores) : '–'}</td>
      <td class="n">${r.cresc !== null && r.cresc !== undefined ? `${r.cresc >= 0 ? '+' : ''}${compacto(r.cresc)}<small class="card-s">${r.crescPct !== null ? ` ${n(r.crescPct, 1)}%` : ''}</small>` : '–'}</td>
      <td class="n">${r.posts ? n(r.porSemana, 1) : '–'}</td>
      <td>${r.posts ? ['reel', 'carrossel', 'estatico'].map((f) => `<span class="mix-${f}" style="width:${r.mix[f] || 0}%"></span>`).join('') : ''}${r.posts ? `<small class="card-s">${['reel', 'carrossel', 'estatico'].filter((f) => r.mix[f]).map((f) => `${NOME_FMT[f].slice(0, 4)} ${n(r.mix[f], 0)}%`).join(' · ')}</small>` : ''}</td>
      <td class="n">${r.eng !== null && r.posts ? pct(r.eng, 2) : '–'}${r.curtidasOcultas ? '<small class="card-s">curtidas ocultas</small>' : ''}</td>
      <td class="n">${r.posts ? n(r.comentarios) : '–'}</td>
      <td class="n">${r.views ? compacto(r.views) : '–'}</td>
      <td class="n">${r.posts ? n(r.legenda) : '–'}</td>
      <td class="n">${r.hora !== null ? `${r.hora}h` : '–'}</td></tr>`;
    const leit = [];
    if (eu && validos.length) {
      const ritmo = medRef((r) => r.porSemana);
      if (eu.porSemana < ritmo * 0.7) leit.push(['alerta', `Você publica ${n(eu.porSemana, 1)} vezes por semana. As referências publicam ${n(ritmo, 1)} (mediana). Frequência é um dos fatores que mais separam perfis que crescem.`]);
      else leit.push(['ok', `Seu ritmo (${n(eu.porSemana, 1)} por semana) está no nível das referências (${n(ritmo, 1)}).`]);
      const reelsRef = medRef((r) => r.mix.reel || 0), reelsEu = eu.mix.reel || 0;
      if (Math.abs(reelsRef - reelsEu) >= 15) leit.push(['info', `Reels são ${n(reelsEu, 0)}% dos seus posts e ${n(reelsRef, 0)}% dos posts das referências.`]);
      if (fmtLista[0]) leit.push(['ok', `Nas referências, ${NOME_FMT[fmtLista[0][0]].toLowerCase()} são o formato que mais rende acima do normal (${n(fmtLista[0][1], 1)}x a mediana de cada perfil).`]);
      const legRef = medRef((r) => r.legenda);
      if (legRef && Math.abs(eu.legenda - legRef) > legRef * 0.4) leit.push(['info', `Sua legenda mediana tem ${n(eu.legenda)} caracteres; a das referências, ${n(legRef)}.`]);
      const horaRef = mediana(validos.map((r) => r.hora).filter((h) => h !== null));
      if (horaRef) leit.push(['info', `Horário mais comum de publicação das referências: por volta das ${n(horaRef, 0)}h.`]);
    }
    const marc = R.marcacoes || { itens: [] };
    const corte90 = ymdLocal(new Date(Date.now() - 90 * DIA));
    const marc90 = (marc.itens || []).filter((m) => m.dia >= corte90);
    return `${subnavIg('ref')}
      ${realRef() ? '' : `<div class="callout" style="margin-bottom:16px">${tagExemplo} Perfis de exemplo. No painel publicado, a Meta é consultada uma vez por dia.</div>`}
      ${MSG_REF ? `<div class="callout" style="margin-bottom:16px">${esc(MSG_REF)}</div>` : ''}
      <div class="card">${cardH('Você e as referências', R.coleta ? `Atualizado ${horaColeta(R.coleta.em)} · últimas 40 publicações de cada perfil` : 'Primeira leitura em até 1 hora depois da publicação', 'ref_tab', 'pessoas', '<button class="btn" type="button" id="ref-coletar">Atualizar agora</button>')}
        <div class="tbl-wrap"><table class="tbl ref-tbl"><thead><tr><th>Perfil</th><th class="n">Seguidores</th><th class="n">30 dias</th><th class="n">Posts/semana</th><th>Formatos</th><th class="n">Engaj./seguidor</th><th class="n">Coment./post</th><th class="n">Views/reel</th><th class="n">Legenda</th><th class="n">Hora</th></tr></thead><tbody>
        ${eu ? linha(eu, true) : ''}${refs.map((r) => linha(r, false)).join('')}
        ${validos.length ? `<tr class="ref-med"><td>Mediana das referências</td><td class="n">${compacto(medRef((r) => r.seguidores))}</td><td class="n">–</td><td class="n">${n(medRef((r) => r.porSemana), 1)}</td><td></td><td class="n">${pct(medRef((r) => r.eng), 2)}</td><td class="n">${n(medRef((r) => r.comentarios))}</td><td class="n">${medRef((r) => r.views) ? compacto(medRef((r) => r.views)) : '–'}</td><td class="n">${n(medRef((r) => r.legenda))}</td><td class="n">–</td></tr>` : ''}
        </tbody></table></div>
        <div class="legend mt-s"><span><i class="mix-reel"></i>Reels</span><span><i class="mix-carrossel"></i>Carrosséis</span><span><i class="mix-estatico"></i>Estáticos</span></div>
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Posts das referências que mais renderam', 'Acima de 1,5x a mediana do próprio perfil', 'ref_top', 'trofeu')}
          ${tops.length ? `<div class="lst">${tops.map((m) => `<div class="lst-i"><div><a class="pr-t" href="${esc(m.link)}" target="_blank" rel="noopener noreferrer">${esc(m.texto || 'Sem legenda')}</a><small>@${esc(m.usuario)} · ${({ reel: 'Reel', carrossel: 'Carrossel', estatico: 'Estático' })[m.formato] || m.formato} · ${dataCurta(m.dia)}${m.views ? ` · ${compacto(m.views)} views` : ''}</small></div><div class="r"><b>${n(m.x, 1)}x</b><small>${compacto((m.curtidas || 0) + (m.comentarios || 0))} interações</small></div></div>`).join('')}</div>` : '<div class="card-s">Aparece depois da primeira leitura.</div>'}
        </div>
        <div class="card">${cardH('O que dá para aprender', 'Leitura automática', 'ref_fmt', 'faisca')}
          ${leit.length ? `<ul class="leit">${leit.map(([c, t]) => `<li class="lo-${c}">${t}</li>`).join('')}</ul>` : '<div class="card-s">Aparece depois da primeira leitura.</div>'}
          ${fmtLista.length ? `<div class="mt">${cardH('Formato que rende acima do normal', 'Nas referências', 'ref_fmt')}${fmtLista.map(([f, x, q]) => `<div class="hbar"><span>${NOME_FMT[f] || f} (${q})</span><div class="bar"><span style="width:${clamp((x / 2) * 100, 0, 100)}%"></span></div><b>${n(x, 1)}x</b></div>`).join('')}</div>` : ''}
        </div>
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Perfis acompanhados', 'Só contas profissionais (comercial ou criador de conteúdo)', '', 'pessoas')}
          <form id="ref-form" class="ref-form"><textarea class="inp" name="perfis" rows="3">${esc((R.perfis && R.perfis.length ? R.perfis : R.dados.map((p) => p.usuario)).map((u) => '@' + u).join(' '))}</textarea><button class="btn dark" type="submit">Salvar e atualizar</button></form>
        </div>
        <div class="card">${cardH('Marcações no Instagram', `${n(marc90.length)} nos últimos 90 dias`, 'ref_marc', 'mega')}
          ${marc.erro ? `<div class="callout-s">A Meta ainda não liberou as marcações para o painel: ${esc(marc.erro)}</div>` : ''}
          <div class="lst">${marc90.slice(0, 6).map((m) => `<div class="lst-i"><div><a class="pr-t" href="${esc(m.link)}" target="_blank" rel="noopener noreferrer">${esc(m.texto || 'Post')}</a><small>@${esc(m.usuario)} · ${dataCurta(m.dia)}</small></div></div>`).join('') || (marc.erro ? '' : '<div class="lst-i"><div><small>Nenhuma marcação nos últimos 90 dias.</small></div></div>')}</div>
        </div>
      </div>`;
  }
  P.VIEWS['instagram-ref'] = { nome: 'Instagram', ico: 'instagram', oculto: true, pai: 'instagram', sub: 'Referências: o que os perfis que você admira fazem e o que dá para trazer para o seu.', html: telaRef };

  async function postRef(rota, corpo, botao) {
    if (!D()) { MSG_REF = 'No modo de exemplo nada é salvo.'; P.redesenhar(); return; }
    if (botao) { botao.disabled = true; botao.textContent = 'lendo os perfis...'; }
    try {
      const r = await fetch(`/api/painel/referencias/${rota}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo || {}) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { location.reload(); return; }
      if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
      P.definirDados('referenciasIg', j.referencias);
      MSG_REF = '';
    } catch (e) { MSG_REF = `Não foi possível: ${e.message}`; }
    P.redesenhar();
  }

  // ---------- Presença: checagem nas IAs e ações de autoridade ----------
  const PERGUNTAS = () => P.PRESENCA.ia.perguntas;
  const realPr = () => Boolean(D() && D().presenca && D().presenca.conectado);
  let MSG_PR = '';
  function blocosPresenca() {
    const pr = realPr() ? D().presenca : null;
    const ias = (pr && pr.ia && pr.ia.ias) || P.PRESENCA.ia.ias;
    const meses = (pr && pr.ia && pr.ia.meses) || [];
    const hoje = new Date();
    const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
    const doMes = meses.find((m) => m.mes === mesAtual);
    const res = doMes ? doMes.res : PERGUNTAS().map(() => ias.map(() => 0));
    const acoes = (pr && pr.acoes) || [];
    const tipos = (pr && pr.tiposAcao) || { pauta: 'Pauta ou artigo enviado', podcast: 'Podcast', palestra: 'Palestra ou evento', credito: 'Crédito no site de cliente', perfil: 'Perfil ou diretório', outro: 'Outro' };
    const status = (pr && pr.statusAcao) || { enviado: 'Enviado', conversa: 'Em conversa', aceito: 'Aceito', publicado: 'Publicado', recusado: 'Sem retorno ou recusado' };
    const acoesMes = acoes.filter((a) => String(a.data).slice(0, 7) === mesAtual).length;
    const opts = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${esc(v)}</option>`).join('');
    return `
      ${MSG_PR ? `<div class="callout mt">${esc(MSG_PR)}</div>` : ''}
      <div class="grid g-main mt">
        <div class="card">${cardH('Registrar a checagem nas IAs', doMes ? `Checagem de ${P.h.MESES_L[hoje.getMonth()]} registrada · pode atualizar` : `Ainda não registrada em ${P.h.MESES_L[hoje.getMonth()]}`, 'pr_ia_form', 'faisca')}
          <form id="ia-form">
            <input type="hidden" name="mes" value="${mesAtual}">
            <div class="tbl-wrap"><table class="ia"><thead><tr><th>Pergunta</th>${ias.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>
            ${PERGUNTAS().map((q, a) => `<tr><td>${esc(q)}</td>${ias.map((_, b) => `<td><input type="checkbox" class="ck-ia" name="r${a}_${b}" ${res[a] && res[a][b] ? 'checked' : ''} aria-label="${esc(ias[b])} citou"></td>`).join('')}</tr>`).join('')}
            </tbody></table></div>
            <div class="ia-rod"><label class="crm-f"><span>Citações no Copilot (Bing AI Performance)</span><input class="inp" name="copilot" inputmode="numeric" value="${doMes && doMes.copilot !== null && doMes.copilot !== undefined ? doMes.copilot : ''}" placeholder="opcional"></label><button class="btn dark" type="submit">Salvar checagem</button></div>
          </form>
          ${meses.length ? `<div class="lst mt-s">${meses.slice(0, 6).map((m) => `<div class="lst-i"><div>${m.mes.split('-').reverse().join('/')}<small>${soma(m.res.map((r) => soma(r)))} de ${m.res.length * (m.res[0] || []).length} citações${m.copilot !== null && m.copilot !== undefined ? ` · ${n(m.copilot)} no Copilot` : ''}</small></div></div>`).join('')}</div>` : ''}
        </div>
        <div class="card">${cardH('Ações de autoridade', `${acoesMes} de 1 neste mês`, 'pr_acoes', 'mega')}
          <form id="acao-form" class="pr-form">
            <input class="inp" name="titulo" required maxlength="200" placeholder="Ex.: pauta sobre marca B2B para o Meio & Mensagem">
            <div class="pr-form-l"><select class="sel" name="tipo">${opts(tipos, 'pauta')}</select><select class="sel" name="status">${opts(status, 'enviado')}</select></div>
            <div class="pr-form-l"><input class="inp" type="date" name="data" value="${ymdLocal(hoje)}"><input class="inp" name="contato" maxlength="120" placeholder="Contato (opcional)"></div>
            <div class="acoes"><button class="btn dark" type="submit">Registrar ação</button></div>
          </form>
          <div class="lst pr-lst mt-s">${acoes.slice(0, 12).map((a) => `<div class="lst-i"><div>${esc(a.titulo)}<small>${esc(tipos[a.tipo] || a.tipo)} · ${dataCurta(a.data)}${a.contato ? ` · ${esc(a.contato)}` : ''}</small></div><div class="acoes"><select class="sel" data-acao-status="${esc(a.id)}">${opts(status, a.status)}</select><button type="button" class="lnk" data-acao-apagar="${esc(a.id)}">apagar</button></div></div>`).join('') || '<div class="lst-i"><div><small>Nada registrado ainda. Uma por mês já muda o jogo em 12 meses.</small></div></div>'}</div>
        </div>
      </div>`;
  }
  const presOrig = P.VIEWS.presenca.html;
  P.VIEWS.presenca.html = function () { return presOrig.call(this) + blocosPresenca(); };
  async function postPr(rota, corpo) {
    if (!realPr()) { MSG_PR = 'Disponível no painel publicado.'; P.redesenhar(); return; }
    try {
      const r = await fetch(`/api/painel/presenca/${rota}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo || {}) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { location.reload(); return; }
      if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
      P.definirDados('presenca', j.presenca);
      MSG_PR = 'Salvo.';
      P.atualizarPresenca();
    } catch (e) { MSG_PR = `Não foi possível salvar: ${e.message}`; }
    P.redesenhar();
  }

  // ---------- ligações ----------
  P.aoRenderizar((k) => {
    if (k === 'instagram-ref') {
      const b = $('#ref-coletar');
      if (b) b.addEventListener('click', () => postRef('coletar', {}, b));
      const f = $('#ref-form');
      if (f) f.addEventListener('submit', (e) => { e.preventDefault(); postRef('perfis', { perfis: f.perfis.value }, f.querySelector('button')); });
    }
    if (k === 'presenca') {
      const f = $('#ia-form');
      if (f) f.addEventListener('submit', (e) => {
        e.preventDefault();
        const ias = f.querySelectorAll('thead th').length - 1;
        const res = PERGUNTAS().map((_, a) => Array.from({ length: ias }, (__, b) => (f.querySelector(`[name="r${a}_${b}"]`).checked ? 1 : 0)));
        postPr('ia', { mes: f.mes.value, res, copilot: f.copilot.value });
      });
      const fa = $('#acao-form');
      if (fa) fa.addEventListener('submit', (e) => { e.preventDefault(); postPr('acao', Object.fromEntries(new FormData(fa))); });
      document.querySelectorAll('[data-acao-status]').forEach((s) => s.addEventListener('change', () => {
        const a = D().presenca.acoes.find((x) => x.id === s.dataset.acaoStatus);
        if (a) postPr('acao', { ...a, status: s.value });
      }));
      document.querySelectorAll('[data-acao-apagar]').forEach((b) => b.addEventListener('click', () => postPr('apagar-acao', { id: b.dataset.acaoApagar })));
    }
  });

  // usado pela Visão geral
  P.extras = {
    seo: () => ({ real: realSeo(), ...seo() }),
    ias: () => siteM().ias || { sessoes: 0, sessoesAnt: 0, leads: 0 },
    acoes() {
      const out = [];
      const s = seo();
      if (s.quaseLa && s.quaseLa[0]) out.push({ cor: 'ok', t: `Reforce o artigo da busca "${s.quaseLa[0][0]}"`, d: `Está na posição ${n(s.quaseLa[0][4], 1)} com ${n(s.quaseLa[0][2])} impressões: título com a pergunta, resposta no primeiro parágrafo e links internos.`, link: '#/seo' });
      const lista = P.listaPosts() || [];
      const rec = lista.filter((a) => a.data >= ymdLocal(new Date(Date.now() - 30 * DIA)));
      const b = rec.filter((a) => ehBusca(a.titulo)).length;
      if (rec.length >= 3 && b < (rec.length - b) * 2) out.push({ cor: 'info', t: 'Próximos posts do blog: perguntas reais do empresário', d: `Nos últimos 30 dias foram ${b} de busca e ${rec.length - b} de autoridade. A estratégia pede 2 para 1.`, link: '#/seo' });
      const pr = D() && D().presenca;
      const hoje = new Date();
      const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
      if (pr && pr.conectado && !(pr.ia && pr.ia.meses || []).some((m) => m.mes === mesAtual)) out.push({ cor: 'info', t: 'Faça a checagem do mês nas IAs', d: '5 perguntas em 4 IAs, uns 15 minutos. Vale 15% da Nota de Presença.', link: '#/presenca' });
      if (pr && pr.conectado && !(pr.acoes || []).some((a) => String(a.data).slice(0, 7) === mesAtual)) out.push({ cor: 'alerta', t: 'Nenhuma ação de autoridade externa neste mês', d: 'Uma pauta, um podcast ou um pedido de crédito a cliente. É o que gera menção daqui a 2 ou 3 meses.', link: '#/presenca' });
      return out;
    },
  };
})();
