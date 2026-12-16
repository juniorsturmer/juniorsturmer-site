/* Painel de métricas | aba LinkedIn
   O LinkedIn não libera API para perfil pessoal: os dados entram pelas planilhas que ele mesmo exporta
   (Análises > Exportar). Pode subir arquivos de meses atrás: tudo é somado por data, sem duplicar. */
(function () {
  'use strict';
  const P = window.PAINEL;
  if (!P) return;
  const { $, n, compacto, pct, esc, soma, kpi, cardH, delta, deltaPts, barrasLista, mediana, ymdLocal, dataCurta, tagExemplo, janela, fatia, graficoCard, i } = P.h;
  const DIA = 864e5;
  const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  let MSG = '';
  let ENVIANDO = false;

  Object.assign(P.TIPS, {
    ln_impr: ['Quantas vezes suas publicações apareceram no feed de alguém.', 'Soma diária de impressões da planilha de publicações do LinkedIn, no período escolhido.'],
    ln_eng: ['Reações, comentários, compartilhamentos e cliques nas suas publicações.', 'Soma diária de engajamentos da planilha do LinkedIn.'],
    ln_taxa: ['De cada 100 vezes que apareceu, quantas geraram interação.', 'Engajamentos ÷ impressões × 100 no período.'],
    ln_seg: ['Seguidores ganhos no período.', 'Soma de "novos seguidores" da planilha de público. Ao lado, o total mais recente registrado.'],
    ln_news: ['Inscritos na newsletter Além do Logo.', 'Número mais recente entre os prints da aba Newsletter e o registro rápido (a exportação do LinkedIn não traz). A variação compara com o registro de cerca de 30 dias antes.'],
    ln_perfil: ['Pessoas que viram o seu perfil.', 'O total de visitas ao perfil não vem no relatório do LinkedIn: o número dos últimos 90 dias entra pelo registro rápido. Sem ele, o painel mostra as visitas vindas das publicações do período, que o relatório traz post a post na aba "Publicações mais recentes".'],
    ln_posts: ['Suas publicações com mais resultado.', 'Lista de "principais publicações" das exportações. O LinkedIn manda até 50 por exportação, então posts fracos podem não aparecer. Taxa = engajamentos ÷ impressões.'],
    ln_dias: ['Em que dia da semana seus posts rendem mais.', 'Média de engajamentos por post, pelo dia da publicação. Só aparece com 2 posts ou mais no dia.'],
    ln_publico: ['Quem te segue no LinkedIn.', 'Principais cargos, setores, senioridade, porte de empresa e localização da última exportação de público. Mostra se você está falando com quem decide.'],
    ln_import: ['De onde vêm os números desta tela.', 'Cada arquivo importado soma ao histórico por data. Reimportar o mesmo período só atualiza os números. Os registros manuais cobrem o que a exportação não traz.'],
    ln_ritmo: ['Quantos posts você publica por semana.', 'Publicações das exportações nas últimas 4 semanas ÷ 4. Como o LinkedIn manda só as 50 principais, o número real pode ser um pouco maior.'],
  });
  P.GRAF.lnImpressoes = { nome: 'Impressões', serie: 'lnImpressoes' };
  P.GRAF.lnEngajamentos = { nome: 'Engajamentos', serie: 'lnEngajamentos' };
  P.GRAF.lnSeguidores = { nome: 'Novos seguidores', serie: 'lnSeguidores' };
  ['lnImpressoes', 'lnEngajamentos', 'lnSeguidores'].forEach((k) => { P.S[k] = Array(P.DIAS).fill(0); });

  const L = () => (P.dados() && P.dados().linkedin) || null;
  const temDados = () => Boolean(L() && L().temDados);

  P.aoCarregar((D) => {
    const ln = D && D.linkedin;
    if (!ln || !ln.serie || ln.serie.impressoes.length !== P.DIAS) return;
    P.S.lnImpressoes = ln.serie.impressoes; P.S.lnEngajamentos = ln.serie.engajamentos; P.S.lnSeguidores = ln.serie.novosSeg;
  });

  function totais() {
    const j = janela();
    const t = (k) => ({ atual: soma(fatia(P.S[k], j.ini, j.fim)), ant: soma(fatia(P.S[k], j.pIni, j.pFim)) });
    return { impr: t('lnImpressoes'), eng: t('lnEngajamentos'), seg: t('lnSeguidores') };
  }
  const ultimo = (lista, k) => { const x = (lista || []).find((m) => m[k] !== undefined); return x ? { v: x[k], data: x.data } : null; };
  const anterior = (lista, k) => { const xs = (lista || []).filter((m) => m[k] !== undefined); return xs[1] ? xs[1][k] : null; };

  // abas da área LinkedIn: perfil (exportações) e newsletter (prints)
  const subnav = (ativo) => `<div class="subnav" role="tablist"><a href="#/linkedin" role="tab" aria-selected="${ativo === 'perfil'}">Perfil</a><a href="#/linkedin-newsletter" role="tab" aria-selected="${ativo === 'newsletter'}">Newsletter</a></div>`;

  // resumo para a Visão geral
  P.linkedin = {
    subnav,
    temDados,
    resumo() { if (!temDados()) return null; const t = totais(); return { impr: t.impr, eng: t.eng, seg: t.seg }; },
    acoes() {
      const out = [];
      const ln = L();
      const ult = ln && ln.importacoes && ln.importacoes[0];
      const dias = ult ? Math.floor((Date.now() - ult.em) / DIA) : null;
      if (!ult) out.push({ cor: 'info', t: 'Suba as exportações do LinkedIn', d: 'Pode ser de vários meses atrás. A aba LinkedIn explica onde baixar.', link: '#/linkedin' });
      else if (dias >= 8) out.push({ cor: 'alerta', t: `LinkedIn sem atualização há ${dias} dias`, d: 'Exporte as análises dos últimos 7 ou 30 dias e suba na aba LinkedIn.', link: '#/linkedin' });
      return out;
    },
  };

  async function enviar(rota, corpo) {
    if (!P.dados()) { MSG = 'No modo de exemplo nada é salvo. Use o painel publicado.'; P.redesenhar(); return null; }
    try {
      const r = await fetch(`/api/painel/linkedin/${rota}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo || {}) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { location.reload(); return null; }
      if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
      P.definirDados('linkedin', j.linkedin);
      const ln = j.linkedin;
      if (ln.serie && ln.serie.impressoes.length === P.DIAS) { P.S.lnImpressoes = ln.serie.impressoes; P.S.lnEngajamentos = ln.serie.engajamentos; P.S.lnSeguidores = ln.serie.novosSeg; }
      return j;
    } catch (e) { MSG = `Não foi possível: ${e.message}`; return null; }
  }

  async function importarArquivos(arquivos, substituir) {
    ENVIANDO = true; MSG = `${substituir ? 'Apagando os relatórios antigos e lendo' : 'Lendo'} ${arquivos.length} ${arquivos.length === 1 ? 'arquivo' : 'arquivos'}...`; P.redesenhar();
    if (substituir && !(await enviar('limpar-importacoes'))) { ENVIANDO = false; P.redesenhar(); return; }
    const resumos = [];
    for (const f of arquivos) {
      try {
        const { abas } = await window.Planilha.lerArquivo(f);
        const j = await enviar('importar', { arquivo: f.name, abas });
        if (j) resumos.push(`${f.name}: ${[j.importacao.dias && `${j.importacao.dias} dias`, j.importacao.posts && `${j.importacao.posts} posts`, j.importacao.seguidores && 'total de seguidores', j.importacao.publico && 'público'].filter(Boolean).join(', ')}`);
        else resumos.push(`${f.name}: ${MSG}`);
      } catch (e) { resumos.push(`${f.name}: ${e.message}`); }
    }
    ENVIANDO = false;
    MSG = `${substituir ? 'Histórico refeito só com os arquivos novos.' : 'Importado.'} ${resumos.join(' · ')}`;
    P.redesenhar();
  }

  function comoExportar() {
    return `<details class="ln-como"><summary>Onde baixar os arquivos do LinkedIn</summary>
      <ol>
        <li><b>Publicações:</b> no LinkedIn, abra seu perfil, clique em <b>Análises</b> (ou "Ver todas as análises") e depois em <b>Impressões de publicações</b>. Escolha o período (dá para pegar até 365 dias de uma vez) e clique em <b>Exportar</b>. O arquivo traz impressões e engajamentos por dia, o desempenho geral e as principais publicações.</li>
        <li><b>Seguidores e público:</b> em Análises, clique em <b>Seguidores</b>, escolha o período e clique em <b>Exportar</b>. Traz o total, os novos seguidores por dia e quem te segue.</li>
        <li>Suba os dois arquivos aqui, do jeito que vieram. Pode subir vários de uma vez e de meses diferentes. Para manter em dia, exporte os últimos 7 dias toda semana ou os últimos 30 dias todo mês.</li>
        <li>As edições da newsletter que aparecem no relatório (tipo "Newsletter") vão sozinhas para a aba <a class="lnk" href="#/linkedin-newsletter">Newsletter</a>; inscritos e a visão geral entram por prints lá. O total de visitas ao perfil (90 dias) vai no registro rápido ao lado.</li>
      </ol></details>`;
  }

  function topPosts(ln) {
    const posts = (ln.posts || []).filter((p) => p.impressoes || p.engajamentos);
    if (!posts.length) return '<div class="card-s">As principais publicações aparecem depois de importar a exportação de publicações.</div>';
    const j = janela();
    const ini = ymdLocal(P.datas[j.ini]);
    const doPeriodo = posts.filter((p) => p.data && p.data >= ini);
    const base = doPeriodo.length >= 3 ? doPeriodo : posts;
    const taxas = base.filter((p) => p.impressoes).map((p) => (p.engajamentos || 0) / p.impressoes);
    const medTaxa = mediana(taxas);
    const lista = [...base].sort((a, b) => (b.engajamentos || 0) - (a.engajamentos || 0) || (b.impressoes || 0) - (a.impressoes || 0)).slice(0, 12);
    return `${doPeriodo.length >= 3 ? '' : '<div class="card-s" style="margin-bottom:8px">Poucos posts no período escolhido: mostrando os de todo o histórico.</div>'}
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Publicação</th><th>Data</th><th class="n">Impressões</th><th class="n">Engajamentos</th><th class="n">Taxa</th></tr></thead><tbody>
      ${lista.map((p) => { const tx = p.impressoes ? ((p.engajamentos || 0) / p.impressoes) * 100 : null; const cls = tx === null || !medTaxa ? '' : tx / 100 >= medTaxa * 1.3 ? 'up-s' : tx / 100 <= medTaxa * 0.7 ? 'dn-s' : ''; return `<tr><td><a class="lnk" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Abrir no LinkedIn</a><small class="card-s" style="display:block">${esc(p.url.replace(/^https?:\/\/(www\.)?linkedin\.com\/(feed\/update\/)?/, '').slice(0, 48))}</small></td><td class="nw">${dataCurta(p.data)}</td><td class="n">${p.impressoes !== undefined ? n(p.impressoes) : '–'}</td><td class="n">${p.engajamentos !== undefined ? n(p.engajamentos) : '–'}</td><td class="n ${cls}">${tx === null ? '–' : pct(tx)}</td></tr>`; }).join('')}
      </tbody></table></div>
      <div class="card-s" style="margin-top:8px">O LinkedIn não manda o texto do post na exportação. Clique para ver qual foi. Verde: taxa 30% acima da sua mediana (${pct(medTaxa * 100)}); vermelho: 30% abaixo.</div>`;
  }

  function diasSemana(ln) {
    const posts = (ln.posts || []).filter((p) => p.data && p.engajamentos !== undefined);
    if (posts.length < 4) return '<div class="card-s">Aparece com 4 posts ou mais nas exportações.</div>';
    const g = SEMANA.map(() => []);
    posts.forEach((p) => g[new Date(p.data + 'T12:00:00').getDay()].push(p.engajamentos));
    const lista = g.map((xs, k) => [SEMANA[k], xs.length ? Math.round(soma(xs) / xs.length) : 0, xs.length]).filter((x) => x[2]);
    const melhor = [...lista].filter((x) => x[2] >= 2).sort((a, b) => b[1] - a[1])[0];
    return `${barrasLista(lista.map(([d, v, q]) => [`${d} (${q} ${q === 1 ? 'post' : 'posts'})`, v]))}${melhor ? `<div class="callout-s mt-s"><b>${melhor[0]}</b> é o dia em que seus posts mais engajam, em média ${n(melhor[1])} engajamentos.</div>` : '<div class="card-s" style="margin-top:6px">O destaque aparece quando algum dia tiver 2 posts ou mais.</div>'}`;
  }

  function publico(ln) {
    const p = ln.publico;
    if (!p || !p.cats) return '<div class="card-s">Aparece depois de importar a exportação de seguidores.</div>';
    const NOMES = { cargos: 'Cargos', setores: 'Setores', senioridade: 'Senioridade', porte: 'Porte da empresa', localizacao: 'Localização', empresas: 'Empresas' };
    const blocos = Object.entries(p.cats).map(([k, itens]) => `<div><div class="bdet-t">${esc(NOMES[k] || k)}</div>${itens.slice(0, 5).map(([nome, v]) => `<div class="hbar"><span>${esc(nome)}</span><div class="bar"><span style="width:${Math.min(100, v * 2)}%"></span></div><b>${n(v, v < 10 ? 1 : 0)}%</b></div>`).join('')}</div>`).join('');
    return `<div class="ln-pub">${blocos}</div><div class="card-s" style="margin-top:8px">Exportação de ${dataCurta(p.em)}.</div>`;
  }

  function leituras(ln, t) {
    const out = [];
    const posts = (ln.posts || []).filter((p) => p.data);
    const corte4 = ymdLocal(new Date(Date.now() - 28 * DIA));
    const ult4 = posts.filter((p) => p.data >= corte4).length;
    if (posts.length) out.push(['info', `Ritmo: ${n(ult4 / 4, 1)} ${ult4 / 4 === 1 ? 'post' : 'posts'} por semana nas últimas 4 semanas`, i('ln_ritmo')]);
    if (t.impr.atual && t.impr.ant) {
      const tx = (t.eng.atual / t.impr.atual) * 100, txA = t.eng.ant ? (t.eng.ant / t.impr.ant) * 100 : 0;
      if (t.impr.atual > t.impr.ant * 1.2) out.push(['ok', `Alcance subindo: ${n(((t.impr.atual - t.impr.ant) / t.impr.ant) * 100, 0)}% mais impressões que no período anterior`, '']);
      else if (t.impr.atual < t.impr.ant * 0.8) out.push(['alerta', `Alcance caindo: ${n(((t.impr.ant - t.impr.atual) / t.impr.ant) * 100, 0)}% menos impressões que no período anterior`, '']);
      if (txA && tx < txA * 0.8) out.push(['alerta', `A taxa de engajamento caiu de ${pct(txA)} para ${pct(tx)}: os posts estão aparecendo, mas puxando menos conversa`, '']);
    }
    const semNews = !(P.newsletter ? P.newsletter.inscritosAtual() : ultimo(ln.manual, 'newsletter'));
    if (semNews) out.push(['info', 'Suba os prints da newsletter na aba Newsletter para acompanhar inscritos, edições e e-mail', '']);
    return out.length ? `<ul class="leit">${out.map(([c, t2, tip]) => `<li class="lo-${c}">${t2} ${tip}</li>`).join('')}</ul>` : '';
  }

  P.VIEWS.linkedin = {
    nome: 'LinkedIn', ico: 'linkedin', sub: 'Perfil e newsletter Além do Logo, pelas planilhas que o próprio LinkedIn exporta.',
    html() {
      const ln = L() || { posts: [], manual: [], importacoes: [], seguidores: [] };
      const t = totais();
      const tx = t.impr.atual ? (t.eng.atual / t.impr.atual) * 100 : 0, txA = t.impr.ant ? (t.eng.ant / t.impr.ant) * 100 : 0;
      const segTotal = (ln.seguidores || []).length ? ln.seguidores[ln.seguidores.length - 1] : null;
      const ni = P.newsletter ? P.newsletter.inscritosAtual() : null;
      const news = ni ? { v: ni.v, data: ni.data } : ultimo(ln.manual, 'newsletter');
      const newsAnt = ni ? (ni.ant ? ni.ant.v : null) : anterior(ln.manual, 'newsletter');
      const perfil = ultimo(ln.manual, 'visitasPerfil'), perfilAnt = anterior(ln.manual, 'visitasPerfil');
      // sem registro à mão: visitas ao perfil vindas das publicações do período (coluna da lista "Publicações mais recentes")
      const jP = janela(), iniP = ymdLocal(P.datas[jP.ini]);
      const postsVis = (ln.posts || []).filter((p) => p.visitasPerfil !== undefined && p.data && p.data >= iniP);
      const visPosts = postsVis.length ? postsVis.reduce((s2, p) => s2 + p.visitasPerfil, 0) : null;
      const ult = ln.importacoes && ln.importacoes[0];
      const diasImp = ult ? Math.floor((Date.now() - ult.em) / DIA) : null;
      const hoje = ymdLocal(new Date());
      const vazio = !temDados();
      return `${subnav('perfil')}
      ${P.dados() ? '' : `<div class="callout" style="margin-bottom:16px">${tagExemplo} Sem conexão com o servidor (teste local). No painel publicado, a importação fica disponível aqui.</div>`}
      ${MSG ? `<div class="callout" style="margin-bottom:16px">${esc(MSG)}</div>` : ''}
      <div class="grid g-main">
        <div class="card">${cardH('Relatórios do LinkedIn', ult ? `Última importação ${dataCurta(ymdLocal(new Date(ult.em)))}${diasImp >= 8 ? ` · <span class="dn-s">há ${diasImp} dias</span>` : ''}${ln.diarioDe ? ` · histórico de ${dataCurta(ln.diarioDe)} a ${dataCurta(ln.diarioAte)}` : ''}` : 'Nenhum arquivo importado ainda', 'ln_import', 'linkedin')}
          <label class="ln-drop" id="ln-drop"><input type="file" id="ln-arq" accept=".xlsx,.csv" multiple hidden><b>${ENVIANDO ? 'Importando...' : '+ Adicionar relatórios'}</b><span>Escolha ou arraste os arquivos exportados · .xlsx ou .csv · vários de uma vez · soma ao que já existe</span></label>
          <div class="ln-acoes">
            <label class="btn ${ENVIANDO ? 'desliga' : ''}" title="Apaga os relatórios importados e monta o histórico só com os arquivos que você escolher agora">Recomeçar com arquivos novos<input type="file" id="ln-substituir" accept=".xlsx,.csv" multiple hidden></label>
            ${(ln.importacoes || []).length ? '<button type="button" class="btn" id="ln-limpar" title="Apaga todos os relatórios importados. Os registros manuais continuam.">Apagar todos os relatórios</button>' : ''}
          </div>
          ${comoExportar()}
          ${(ln.importacoes || []).length ? `<div class="lst mt-s ln-imps">${ln.importacoes.map((x) => `<div class="lst-i"><div>${esc(x.arquivo)}<small>${[x.dias && `${x.dias} dias${x.de ? ` (${dataCurta(x.de)} a ${dataCurta(x.ate)})` : ''}`, x.posts && `${x.posts} posts`, x.seguidores && 'total de seguidores', x.diasNovosSeg ? 'novos seguidores por dia' : x.diasNovosSeg === 0 && x.dias ? 'sem novos seguidores por dia' : '', x.publico && 'público'].filter(Boolean).join(' · ')}${x.legado ? ' · importado antes da atualização de hoje: apagar remove os antigos juntos' : ''}</small></div><div class="r"><small>${dataCurta(ymdLocal(new Date(x.em)))}</small><button type="button" class="lnk ln-apagar" data-ln-imp="${esc(x.id || 'legado')}">apagar</button></div></div>`).join('')}</div>
          <div class="card-s" style="margin-top:8px">Apagar um relatório refaz o histórico com os que sobraram. Os registros manuais ao lado não são afetados.</div>` : ''}
        </div>
        <div class="card">${cardH('Registro rápido', 'O que a exportação não traz', 'ln_news', 'calendario')}
          <form id="ln-manual" class="ln-manual">
            <label class="crm-f"><span>Data</span><input class="inp" type="date" name="data" value="${hoje}"></label>
            <label class="crm-f"><span>Inscritos na newsletter</span><input class="inp" name="newsletter" inputmode="numeric" placeholder="${news ? n(news.v) : 'ex.: 1.240'}"></label>
            <label class="crm-f"><span>Seguidores no total</span><input class="inp" name="seguidores" inputmode="numeric" placeholder="${segTotal ? n(segTotal[1]) : ''}"></label>
            <label class="crm-f"><span>Visualizações do perfil (90 dias)</span><input class="inp" name="visitasPerfil" inputmode="numeric" placeholder="${perfil ? n(perfil.v) : ''}"></label>
            <label class="crm-f"><span>Aparições em buscas (semana)</span><input class="inp" name="aparicoesBusca" inputmode="numeric"></label>
            <button class="btn dark" type="submit">Registrar</button>
          </form>
          ${(ln.manual || []).length ? `<div class="lst mt-s">${ln.manual.slice(0, 4).map((m) => `<div class="lst-i"><div><small>${dataCurta(m.data)}</small>${[m.newsletter !== undefined && `${n(m.newsletter)} inscritos`, m.seguidores !== undefined && `${n(m.seguidores)} seguidores`, m.visitasPerfil !== undefined && `${n(m.visitasPerfil)} visitas ao perfil`, m.aparicoesBusca !== undefined && `${n(m.aparicoesBusca)} em buscas`].filter(Boolean).join(' · ')}</div><button type="button" class="lnk" data-ln-apagar="${m.data}">apagar</button></div>`).join('')}</div>` : ''}
        </div>
      </div>
      ${vazio ? '<div class="callout mt"><b>Ainda sem dados</b>Suba a exportação de publicações e a de seguidores. Se puder, comece pelos últimos 365 dias: o painel monta o histórico e as comparações na hora.</div>' : `
      <div class="grid g-kpi mt">
        ${kpi({ ico: 'olho', label: 'Impressões', tip: 'ln_impr', valor: compacto(t.impr.atual), delta: delta(t.impr.atual, t.impr.ant) })}
        ${kpi({ ico: 'faisca', label: 'Engajamentos', tip: 'ln_eng', valor: n(t.eng.atual), delta: delta(t.eng.atual, t.eng.ant) })}
        ${kpi({ ico: 'grafico', label: 'Taxa de engajamento', tip: 'ln_taxa', valor: pct(tx), delta: t.impr.ant ? deltaPts(tx, txA) : '' })}
        ${kpi({ ico: 'pessoas', label: 'Novos seguidores', tip: 'ln_seg', valor: n(t.seg.atual), delta: delta(t.seg.atual, t.seg.ant), nota: segTotal ? `${n(segTotal[1])} no total em ${dataCurta(segTotal[0])}` : undefined })}
        ${kpi({ ico: 'livro', label: 'Inscritos na newsletter', tip: 'ln_news', valor: news ? n(news.v) : '–', delta: news && newsAnt ? delta(news.v, newsAnt) : '', nota: news ? `registro de ${dataCurta(news.data)}` : 'suba os prints na aba Newsletter' })}
        ${perfil ? kpi({ ico: 'olho', label: 'Visitas ao perfil', tip: 'ln_perfil', valor: n(perfil.v), delta: perfilAnt ? delta(perfil.v, perfilAnt) : '', nota: `90 dias, registro de ${dataCurta(perfil.data)}${visPosts !== null ? ` · ${n(visPosts)} vindas de posts no período` : ''}` })
          : kpi({ ico: 'olho', label: 'Visitas ao perfil', tip: 'ln_perfil', valor: visPosts !== null ? n(visPosts) : '–', nota: visPosts !== null ? `vindas de ${postsVis.length} ${postsVis.length === 1 ? 'post' : 'posts'} do período (relatório)` : 'o relatório não trouxe; registre no formulário acima' })}
      </div>
      <div class="grid g-main mt">
        ${graficoCard('linkedin', ['lnImpressoes', 'lnEngajamentos', 'lnSeguidores'], 'Evolução', 'Diário, pelas exportações importadas')}
        <div class="card">${cardH('O que os números mostram', 'Leitura automática', '', 'faisca')}${leituras(ln, t) || '<div class="card-s">Importe mais semanas para comparar períodos.</div>'}
          <div class="mt">${cardH('Melhor dia para publicar', 'Engajamentos médios por post', 'ln_dias')}${diasSemana(ln)}</div></div>
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Publicações que mais renderam', 'Principais publicações das exportações', 'ln_posts', 'trofeu')}${topPosts(ln)}</div>
        <div class="card">${cardH('Quem te segue', 'Público da última exportação', 'ln_publico', 'pessoas')}${publico(ln)}</div>
      </div>`}`;
    },
  };

  P.aoRenderizar((k) => {
    if (k !== 'linkedin') return;
    const arq = $('#ln-arq');
    if (arq) arq.addEventListener('change', () => { if (arq.files.length) importarArquivos([...arq.files]); });
    const sub = $('#ln-substituir');
    if (sub) sub.addEventListener('change', () => { if (sub.files.length) importarArquivos([...sub.files], true); });
    // apagar pede um segundo clique para confirmar
    const confirmar = (b, texto) => { if (b.dataset.certeza === '1') return true; b.dataset.certeza = '1'; b.textContent = texto; setTimeout(() => { if (document.body.contains(b)) { b.dataset.certeza = ''; b.textContent = b.dataset.original; } }, 5000); return false; };
    const limparB = $('#ln-limpar');
    if (limparB) { limparB.dataset.original = limparB.textContent; limparB.addEventListener('click', async () => { if (!confirmar(limparB, 'Clique de novo para apagar todos')) return; limparB.disabled = true; const j = await enviar('limpar-importacoes'); if (j) MSG = 'Todos os relatórios foram apagados. Os registros manuais continuam.'; P.redesenhar(); }); }
    document.querySelectorAll('[data-ln-imp]').forEach((b) => { b.dataset.original = b.textContent; b.addEventListener('click', async () => { if (!confirmar(b, 'confirmar')) return; b.disabled = true; const j = await enviar('apagar-importacao', { id: b.dataset.lnImp }); if (j) MSG = 'Relatório apagado e histórico refeito.'; P.redesenhar(); }); });
    const drop = $('#ln-drop');
    if (drop) {
      ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('sobre'); }));
      ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('sobre'); }));
      drop.addEventListener('drop', (e) => { const fs = [...(e.dataTransfer.files || [])]; if (fs.length) importarArquivos(fs); });
    }
    const f = $('#ln-manual');
    if (f) f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      const j = await enviar('manual', d);
      if (j) MSG = 'Registrado.';
      P.redesenhar();
    });
    document.querySelectorAll('[data-ln-apagar]').forEach((b) => b.addEventListener('click', async () => { await enviar('apagar-manual', { data: b.dataset.lnApagar }); P.redesenhar(); }));
  });
})();
