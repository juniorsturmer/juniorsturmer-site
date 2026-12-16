/* Painel de métricas | aba "Leads e clientes" (CRM)
   Leads do formulário do site entram sozinhos (função submission-created). O resto é cadastrado aqui.
   Dados no Netlify Blobs via /api/painel/crm/*. */
(function () {
  'use strict';
  const P = window.PAINEL;
  if (!P) return;
  const { $, n, esc, soma, clamp, MESES, kpi, cardH, delta, barrasLista, mediana, ymdLocal, dataCurta, tagExemplo, janela, i } = P.h;

  const ETAPAS = [['novo', 'Novo'], ['conversa', 'Em conversa'], ['reuniao', 'Reunião'], ['proposta', 'Proposta'], ['negociacao', 'Negociação'], ['fechado', 'Fechado'], ['perdido', 'Perdido']];
  const NOME_ETAPA = Object.fromEntries(ETAPAS);
  const IDX = { novo: 0, conversa: 1, reuniao: 2, proposta: 3, negociacao: 4, fechado: 5 };
  const CANAIS = { google: 'Google', ia: 'IA (ChatGPT e outras)', instagram: 'Instagram', linkedin: 'LinkedIn', blog: 'Blog', indicacao: 'Indicação', evento: 'Evento ou palestra', truckpag: 'TruckPag', outro: 'Outro' };
  const SERVICOS = { diagnostico: 'Diagnóstico', estrategia: 'Estratégia e posicionamento', identidade: 'Identidade visual', experiencias: 'Experiências', 'nao-sei': 'Ainda não sabe', outro: 'Outro' };
  const MOTIVOS = { preco: 'Preço', momento: 'Não era o momento', escopo: 'Escopo não encaixou', concorrente: 'Fechou com outro', 'sem-resposta': 'Parou de responder', 'sem-fit': 'Sem fit com o meu trabalho', outro: 'Outro' };
  const PORTES = { mei: 'MEI ou autônomo', pequena: 'Pequena', media: 'Média', grande: 'Grande' };
  const FITS = { alto: 'Alto', medio: 'Médio', baixo: 'Baixo' };
  const STATUS_PROJ = { andamento: 'Em andamento', entregue: 'Entregue', pausado: 'Pausado' };
  const brl = (v) => (v === null || v === undefined || v === '' ? '–' : `R$ ${n(v, Number(v) % 1 ? 2 : 0)}`);
  const brlC = (v) => (v >= 1e6 ? `R$ ${n(v / 1e6, 1)} mi` : v >= 1e4 ? `R$ ${n(v / 1e3, 0)} mil` : brl(v));
  const DIA = 864e5;
  const hojeYmd = () => ymdLocal(new Date());
  const diasDesde = (ymd) => (ymd ? Math.floor((new Date(hojeYmd() + 'T12:00:00') - new Date(ymd + 'T12:00:00')) / DIA) : null);

  Object.assign(P.TIPS, {
    crm_norte: ['Sua métrica principal: empresários de fora do seu círculo próximo que viraram conversa de verdade.', 'Contatos criados no período, marcados como "fora do círculo", que chegaram pelo menos à etapa "Em conversa" (mesmo que depois tenham sido perdidos). A meta mensal você define aqui no painel.'],
    crm_leads: ['Contatos novos no período.', 'Leads do formulário do site (entram sozinhos) mais os que você cadastrou à mão, pela data de criação.'],
    crm_fora: ['Quantos dos contatos novos vieram de fora do seu círculo próximo.', 'Contatos do período marcados como "fora do círculo". Os sem marcação ficam de fora da conta: marque no cadastro de cada um.'],
    crm_aberto: ['Oportunidades em andamento e quanto valem.', 'Contatos nas etapas Em conversa, Reunião, Proposta e Negociação, de qualquer data. Valor = soma das propostas enviadas.'],
    crm_propostas: ['Propostas enviadas no período.', 'Pela data da proposta. O valor é a soma do campo "valor da proposta".'],
    crm_fechados: ['Projetos fechados no período e o valor.', 'Pela data de fechamento. Valor = soma do "valor fechado".'],
    crm_taxa: ['De cada 100 propostas que já tiveram resposta, quantas viraram projeto.', 'Fechados ÷ (fechados + perdidos depois de receber proposta), considerando todo o histórico.'],
    crm_ticket: ['Valor médio de um projeto fechado.', 'Média do valor fechado de todos os projetos fechados. Ao lado, o tempo médio entre o primeiro contato e o fechamento.'],
    crm_origem: ['De onde vêm os contatos, pela resposta da própria pessoa.', '"Como você me conheceu?" do formulário, classificado sozinho em canais (você pode corrigir no cadastro). Mostra o que o software não vê: indicação, conversa no direct, eventos. Considera todo o histórico para não sumir com poucos dados.'],
    crm_servicos: ['O que os contatos pedem.', 'Serviços marcados no formulário ou no cadastro, de todo o histórico.'],
    crm_momento: ['Em que momento da marca as empresas chegam.', 'Campo "Momento da marca" do formulário, de todo o histórico.'],
    crm_artigos: ['Artigos do blog lidos antes de a pessoa pedir contato.', 'O formulário guarda o último artigo que a pessoa leu neste navegador nos 60 dias anteriores ao envio.'],
    crm_passos: ['O que você combinou de fazer e quando.', 'Campo "Próximo passo" de cada contato em aberto, do mais atrasado para o mais distante.'],
    crm_perdas: ['Por que as oportunidades não avançaram.', 'Motivo marcado nos contatos na etapa Perdido, de todo o histórico.'],
  });

  // ---------- exemplo para quando não há API (teste local) ----------
  const EXEMPLO = (() => {
    const d = (k) => ymdLocal(new Date(Date.now() - k * DIA));
    const c = (o) => ({ servicos: [], projetos: [], notas: [], circulo: '', fit: '', ...o, criadoTs: new Date(o.criadoEm + 'T12:00:00').getTime() });
    return [
      c({ id: 'e1', nome: 'Marina Costa', empresa: 'Alfa Logística', criadoEm: d(2), etapa: 'novo', etapaMax: 0, canal: 'google', circulo: 'fora', comoConheceu: 'Pesquisei no Google', servicos: ['estrategia'], momento: 'A empresa cresceu e a marca ficou pra trás', entrada: 'formulario', ultimoArtigo: { id: 'x', titulo: 'Sua marca não é o seu logo' } }),
      c({ id: 'e2', nome: 'Rafael Lima', empresa: 'Grão Forte Agro', criadoEm: d(9), etapa: 'reuniao', etapaMax: 2, canal: 'instagram', circulo: 'fora', comoConheceu: 'Reels no Instagram', servicos: ['identidade', 'estrategia'], proximoPasso: 'Mandar proposta', proximoData: d(-2), entrada: 'formulario' }),
      c({ id: 'e3', nome: 'Paula Reis', empresa: 'Clínica Viva', criadoEm: d(16), etapa: 'proposta', etapaMax: 3, canal: 'indicacao', circulo: 'proximo', comoConheceu: 'Indicação de um cliente', servicos: ['identidade'], valorProposta: 14500, dataProposta: d(6), proximoPasso: 'Ligar para saber da proposta', proximoData: d(1), entrada: 'manual' }),
      c({ id: 'e4', nome: 'Carlos Menezes', empresa: 'Menezes Pré-Moldados', criadoEm: d(28), etapa: 'fechado', etapaMax: 5, canal: 'linkedin', circulo: 'fora', comoConheceu: 'Newsletter Além do Logo', servicos: ['estrategia', 'identidade'], valorProposta: 26000, valorFechado: 24000, dataProposta: d(20), dataFechamento: d(11), cliente: true, projetos: [{ id: 'p1', nome: 'Reposicionamento e identidade', servico: 'estrategia', inicio: d(10), entrega: d(-50), valor: 24000, status: 'andamento' }], entrada: 'formulario' }),
      c({ id: 'e5', nome: 'Júlia Andrade', empresa: 'Doce Arte', criadoEm: d(35), etapa: 'perdido', etapaMax: 3, canal: 'google', circulo: 'fora', servicos: ['identidade'], valorProposta: 9000, dataProposta: d(30), motivoPerda: 'momento', entrada: 'formulario' }),
      c({ id: 'e6', nome: 'Eduardo Pires', empresa: 'Transvale', criadoEm: d(44), etapa: 'conversa', etapaMax: 1, canal: 'truckpag', circulo: 'proximo', servicos: ['experiencias'], proximoPasso: 'Marcar reunião', proximoData: d(3), entrada: 'manual' }),
      c({ id: 'e7', nome: 'Beatriz Nunes', empresa: 'Studio BN', criadoEm: d(60), etapa: 'fechado', etapaMax: 5, canal: 'ia', circulo: 'fora', comoConheceu: 'O ChatGPT indicou', servicos: ['diagnostico'], valorFechado: 6500, dataFechamento: d(48), cliente: true, projetos: [{ id: 'p2', nome: 'Diagnóstico de marca', servico: 'diagnostico', inicio: d(48), entrega: d(30), valor: 6500, status: 'entregue' }], entrada: 'formulario' }),
    ];
  })();

  let ESTADO = { aba: 'funil', aberto: null, busca: '', etapa: '', canal: '', circulo: '', msg: '', salvando: false, ord: 'data' };
  const real = () => Boolean(P.dados() && P.dados().crm);
  const contatos = () => (real() ? P.dados().crm.contatos : EXEMPLO);
  const config = () => (real() ? P.dados().crm.config : { metaNorte: 2 });

  // ---------- períodos ----------
  function faixa() {
    const j = janela();
    return { ini: ymdLocal(P.datas[j.ini]), fim: ymdLocal(P.datas[j.fim]), pIni: ymdLocal(P.datas[j.pIni]), pFim: ymdLocal(P.datas[j.pFim]) };
  }
  const entre = (d, a, b) => Boolean(d) && d >= a && d <= b;
  function mesAtual() { const h = new Date(); return { ini: ymdLocal(new Date(h.getFullYear(), h.getMonth(), 1)), fim: hojeYmd() }; }

  function resumo() {
    const L = contatos();
    const F = faixa();
    const no = (a, b) => L.filter((c) => entre(c.criadoEm, a, b));
    const norte = (lista) => lista.filter((c) => c.circulo === 'fora' && (c.etapaMax || 0) >= 1).length;
    const atual = no(F.ini, F.fim), ant = no(F.pIni, F.pFim);
    const M = mesAtual();
    const doMes = no(M.ini, M.fim);
    const props = (a, b) => L.filter((c) => entre(c.dataProposta, a, b));
    const fech = (a, b) => L.filter((c) => c.etapa === 'fechado' && entre(c.dataFechamento, a, b));
    const abertos = L.filter((c) => ['conversa', 'reuniao', 'proposta', 'negociacao'].includes(c.etapa));
    const fechadosTodos = L.filter((c) => c.etapa === 'fechado');
    const perdidosComProposta = L.filter((c) => c.etapa === 'perdido' && (c.etapaMax || 0) >= 3);
    const ciclos = fechadosTodos.filter((c) => c.dataFechamento && c.criadoEm).map((c) => Math.max(0, (new Date(c.dataFechamento) - new Date(c.criadoEm)) / DIA));
    const valores = fechadosTodos.map((c) => Number(c.valorFechado) || 0).filter((v) => v > 0);
    return {
      leads: atual.length, leadsAnt: ant.length,
      fora: atual.filter((c) => c.circulo === 'fora').length, foraAnt: ant.filter((c) => c.circulo === 'fora').length,
      semCirculo: atual.filter((c) => !c.circulo).length,
      norte: norte(atual), norteAnt: norte(ant), norteMes: norte(doMes), meta: Number(config().metaNorte) || 0,
      props: props(F.ini, F.fim).length, propsValor: soma(props(F.ini, F.fim).map((c) => Number(c.valorProposta) || 0)), propsAnt: props(F.pIni, F.pFim).length,
      fechados: fech(F.ini, F.fim).length, fechadosValor: soma(fech(F.ini, F.fim).map((c) => Number(c.valorFechado) || 0)), fechadosAnt: fech(F.pIni, F.pFim).length, fechadosValorAnt: soma(fech(F.pIni, F.pFim).map((c) => Number(c.valorFechado) || 0)),
      abertos: abertos.length, abertosValor: soma(abertos.map((c) => Number(c.valorProposta) || 0)),
      taxa: fechadosTodos.length + perdidosComProposta.length ? (fechadosTodos.length / (fechadosTodos.length + perdidosComProposta.length)) * 100 : null,
      ticket: valores.length ? soma(valores) / valores.length : null,
      ciclo: ciclos.length ? mediana(ciclos) : null,
      total: L.length,
    };
  }

  // tarefas para o "O que fazer esta semana" da Visão geral
  function acoes() {
    const L = contatos();
    const hoje = hojeYmd();
    const out = [];
    const atrasados = L.filter((c) => c.proximoData && c.proximoData < hoje && !['fechado', 'perdido'].includes(c.etapa));
    if (atrasados.length) out.push({ cor: 'alerta', t: `${atrasados.length} ${atrasados.length === 1 ? 'próximo passo atrasado' : 'próximos passos atrasados'} no CRM`, d: atrasados.slice(0, 3).map((c) => `${c.nome || c.empresa}: ${c.proximoPasso || 'sem descrição'}`).join(' · '), link: '#/crm' });
    const semResposta = L.filter((c) => c.etapa === 'novo' && diasDesde(c.criadoEm) >= 1);
    if (semResposta.length) out.push({ cor: 'alerta', t: `${semResposta.length} ${semResposta.length === 1 ? 'lead novo esperando' : 'leads novos esperando'} resposta`, d: 'Lead respondido no mesmo dia fecha muito mais. Mova para "Em conversa" quando falar com a pessoa.', link: '#/crm' });
    const paradas = L.filter((c) => c.etapa === 'proposta' && c.dataProposta && diasDesde(c.dataProposta) >= 7 && !(c.proximoData && c.proximoData >= hoje));
    if (paradas.length) out.push({ cor: 'alerta', t: `${paradas.length} ${paradas.length === 1 ? 'proposta parada' : 'propostas paradas'} há mais de 7 dias`, d: paradas.slice(0, 3).map((c) => c.empresa || c.nome).join(' · '), link: '#/crm' });
    const semCirculo = L.filter((c) => !c.circulo && !['perdido'].includes(c.etapa)).length;
    if (semCirculo) out.push({ cor: 'info', t: `Marque se ${semCirculo === 1 ? '1 contato é' : `${semCirculo} contatos são`} de fora do seu círculo`, d: 'Sem essa marcação a sua métrica principal não conta o contato.', link: '#/crm' });
    const r = resumo();
    if (r.meta && r.norteMes < r.meta) out.push({ cor: r.norteMes ? 'info' : 'alerta', t: `Métrica principal: ${r.norteMes} de ${r.meta} conversas fora do círculo neste mês`, d: 'Conteúdo de busca no blog e ações de autoridade externa são o que traz gente de fora.', link: '#/crm' });
    return out;
  }
  P.crm = { resumo, acoes, real, NOME_CANAL: CANAIS };

  // ---------- chamadas à API ----------
  async function api(rota, corpo) {
    if (!real()) { ESTADO.msg = 'No modo de exemplo nada é salvo. Os dados reais aparecem no painel publicado.'; P.redesenhar(); return null; }
    ESTADO.salvando = true;
    try {
      const r = await fetch(`/api/painel/crm/${rota}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo || {}) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { location.reload(); return null; }
      if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
      P.definirDados('crm', j.crm);
      ESTADO.msg = '';
      return j;
    } catch (e) {
      ESTADO.msg = `Não foi possível salvar: ${e.message}`;
      return null;
    } finally {
      ESTADO.salvando = false;
    }
  }

  // ---------- peças ----------
  const chipCanal = (c) => (c.canal ? `<span class="chip-k">${esc(CANAIS[c.canal] || c.canal)}</span>` : '');
  const chipCirculo = (c) => (c.circulo === 'fora' ? '<span class="chip-k fora">fora do círculo</span>' : c.circulo === 'proximo' ? '<span class="chip-k">círculo próximo</span>' : '<span class="chip-k vazio">círculo?</span>');
  function prazo(c) {
    if (!c.proximoData || ['fechado', 'perdido'].includes(c.etapa)) return '';
    const dd = diasDesde(c.proximoData);
    const cls = dd > 0 ? 'atrasado' : dd === 0 ? 'hoje' : '';
    return `<div class="crm-prox ${cls}">${dd > 0 ? `atrasado ${dd} ${dd === 1 ? 'dia' : 'dias'}` : dd === 0 ? 'hoje' : dataCurta(c.proximoData)} · ${esc(c.proximoPasso || 'próximo passo')}</div>`;
  }

  function norteCard(r) {
    const pctMeta = r.meta ? clamp((r.norteMes / r.meta) * 100, 0, 100) : 0;
    const h = new Date();
    return `<div class="card norte">
      <div class="norte-t">Métrica principal ${i('crm_norte')}</div>
      <div class="norte-n"><b>${n(r.norteMes)}</b><span>de ${n(r.meta)} em ${P.h.MESES_L[h.getMonth()]}</span></div>
      <div class="norte-s">Conversas com empresários de fora do seu círculo</div>
      <div class="bar"><span style="width:${pctMeta}%"></span></div>
      <div class="norte-f"><span>${n(r.norte)} no período escolhido</span>${delta(r.norte, r.norteAnt)}</div>
      <form class="norte-meta" id="crm-meta"><label>Meta do mês <input class="inp" name="metaNorte" type="number" min="0" max="100" value="${r.meta}"></label><button class="btn" type="submit">Salvar</button></form>
    </div>`;
  }

  function kpis(r) {
    return `<div class="grid g-kpi">
      ${kpi({ ico: 'pessoas', label: 'Contatos novos', tip: 'crm_leads', valor: n(r.leads), delta: delta(r.leads, r.leadsAnt) })}
      ${kpi({ ico: 'alvo', label: 'Fora do círculo', tip: 'crm_fora', valor: n(r.fora), delta: delta(r.fora, r.foraAnt), nota: r.semCirculo ? `${r.semCirculo} sem marcação` : undefined })}
      ${kpi({ ico: 'relogio', label: 'Em aberto', tip: 'crm_aberto', valor: n(r.abertos), nota: r.abertosValor ? `${brlC(r.abertosValor)} em propostas` : 'oportunidades em andamento' })}
      ${kpi({ ico: 'envio', label: 'Propostas enviadas', tip: 'crm_propostas', valor: n(r.props), delta: delta(r.props, r.propsAnt), nota: r.propsValor ? brlC(r.propsValor) : undefined })}
      ${kpi({ ico: 'trofeu', label: 'Fechados', tip: 'crm_fechados', valor: n(r.fechados), delta: delta(r.fechadosValor, r.fechadosValorAnt), nota: r.fechadosValor ? brlC(r.fechadosValor) : 'no período' })}
      ${kpi({ ico: 'faisca', label: 'Taxa de fechamento', tip: 'crm_taxa', valor: r.taxa === null ? '–' : `${n(r.taxa, 0)}%`, nota: r.ticket ? `ticket ${brlC(r.ticket)}${r.ciclo !== null ? ` · ${n(r.ciclo, 0)} dias até fechar` : ''}` : 'histórico' })}
    </div>`;
  }

  function cartao(c) {
    const valor = c.etapa === 'fechado' ? c.valorFechado : c.valorProposta;
    const dias = c.etapaEm ? Math.floor((Date.now() - c.etapaEm) / DIA) : diasDesde(c.criadoEm);
    const idx = ETAPAS.findIndex(([k]) => k === c.etapa);
    return `<div class="crm-card" data-abrir-c="${esc(c.id)}" tabindex="0" role="button" aria-label="Abrir ${esc(c.nome || c.empresa)}">
      <div class="crm-card-t">${esc(c.empresa || c.nome || 'Sem nome')}</div>
      <div class="crm-card-s">${esc(c.empresa ? c.nome || '' : '')}</div>
      <div class="crm-card-c">${chipCanal(c)}${chipCirculo(c)}</div>
      ${(c.servicos || []).length ? `<div class="crm-card-s">${c.servicos.map((s) => esc(SERVICOS[s] || s)).join(' · ')}</div>` : ''}
      <div class="crm-card-f"><span>${valor ? `<b>${brlC(valor)}</b> · ` : ''}${dias === null ? '' : `${dias} ${dias === 1 ? 'dia' : 'dias'} aqui`}</span>
        <span class="crm-mover">${idx > 0 && c.etapa !== 'perdido' ? `<button type="button" class="btn-s" data-mover="${esc(c.id)}" data-para="${ETAPAS[idx - 1][0]}" title="Voltar para ${ETAPAS[idx - 1][1]}" aria-label="Voltar etapa">‹</button>` : ''}${idx < 5 ? `<button type="button" class="btn-s" data-mover="${esc(c.id)}" data-para="${ETAPAS[idx + 1][0]}" title="Avançar para ${ETAPAS[idx + 1][1]}" aria-label="Avançar etapa">›</button>` : ''}</span></div>
      ${prazo(c)}
    </div>`;
  }

  function funil() {
    const L = contatos();
    const col = ([k, nome]) => {
      const itens = L.filter((c) => (c.etapa || 'novo') === k).sort((a, b) => (b.etapaEm || b.criadoTs || 0) - (a.etapaEm || a.criadoTs || 0));
      const valor = soma(itens.map((c) => Number(k === 'fechado' ? c.valorFechado : c.valorProposta) || 0));
      const mostrar = k === 'perdido' || k === 'fechado' ? itens.slice(0, 8) : itens;
      return `<div class="crm-col crm-${k}"><div class="crm-col-h"><b>${nome}</b><span>${itens.length}${valor ? ` · ${brlC(valor)}` : ''}</span></div>
        ${mostrar.map(cartao).join('') || '<div class="crm-vazio">Nada aqui</div>'}
        ${itens.length > mostrar.length ? `<button type="button" class="lnk" data-crm-aba="lista" data-crm-etapa="${k}">ver todos (${itens.length})</button>` : ''}</div>`;
    };
    return `<div class="crm-funil">${ETAPAS.map(col).join('')}</div>`;
  }

  function lista() {
    const q = ESTADO.busca.toLowerCase();
    let L = contatos().filter((c) => (!ESTADO.etapa || c.etapa === ESTADO.etapa) && (!ESTADO.canal || c.canal === ESTADO.canal) && (!ESTADO.circulo || (c.circulo || 'sem') === ESTADO.circulo));
    if (q) L = L.filter((c) => [c.nome, c.empresa, c.email, c.whatsapp, c.cidade, c.segmento, c.comoConheceu].some((x) => String(x || '').toLowerCase().includes(q)));
    const ord = { data: (a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)), nome: (a, b) => String(a.empresa || a.nome).localeCompare(String(b.empresa || b.nome), 'pt'), valor: (a, b) => (Number(b.valorFechado || b.valorProposta) || 0) - (Number(a.valorFechado || a.valorProposta) || 0), passo: (a, b) => String(a.proximoData || '9999').localeCompare(String(b.proximoData || '9999')) }[ESTADO.ord];
    L = [...L].sort(ord);
    const opt = (obj, sel, vazio) => `<option value="">${vazio}</option>${Object.entries(obj).map(([k, v]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}`;
    const th = (k, rot) => `<th class="ord" data-crm-ord="${k}">${rot}${ESTADO.ord === k ? ' ↓' : ''}</th>`;
    return `<div class="crm-filtros">
        <input class="inp" id="crm-busca" type="search" placeholder="Buscar por nome, empresa, e-mail, cidade..." value="${esc(ESTADO.busca)}">
        <select class="sel" id="crm-f-etapa">${opt(NOME_ETAPA, ESTADO.etapa, 'Todas as etapas')}</select>
        <select class="sel" id="crm-f-canal">${opt(CANAIS, ESTADO.canal, 'Todos os canais')}</select>
        <select class="sel" id="crm-f-circulo">${opt({ fora: 'Fora do círculo', proximo: 'Círculo próximo', sem: 'Sem marcação' }, ESTADO.circulo, 'Qualquer círculo')}</select>
        <span class="card-s">${L.length} ${L.length === 1 ? 'contato' : 'contatos'}</span>
      </div>
      <div class="tbl-wrap"><table class="tbl crm-tbl"><thead><tr>${th('data', 'Entrada')}${th('nome', 'Contato')}<th>Origem</th><th>Serviços</th><th>Etapa</th>${th('valor', 'Valor')}${th('passo', 'Próximo passo')}</tr></thead><tbody>
      ${L.map((c) => `<tr class="crm-linha" data-abrir-c="${esc(c.id)}"><td class="nw">${dataCurta(c.criadoEm)}</td><td><b>${esc(c.empresa || c.nome || 'Sem nome')}</b><small>${esc(c.empresa ? c.nome || '' : c.email || '')}</small></td><td>${chipCanal(c)}${chipCirculo(c)}</td><td>${(c.servicos || []).map((s) => esc(SERVICOS[s] || s)).join(', ') || '–'}</td><td><span class="tag crm-et crm-et-${c.etapa}">${NOME_ETAPA[c.etapa] || c.etapa}</span></td><td class="n">${brlC(c.etapa === 'fechado' ? c.valorFechado : c.valorProposta)}</td><td>${prazo(c) || '–'}</td></tr>`).join('') || '<tr><td colspan="7" class="card-s">Nenhum contato com esses filtros.</td></tr>'}
      </tbody></table></div>`;
  }

  function clientes() {
    const L = contatos().filter((c) => c.cliente || c.etapa === 'fechado');
    if (!L.length) return '<div class="callout">Nenhum cliente ainda. Quando um contato chega à etapa Fechado, ele vira cliente aqui. Você também pode cadastrar clientes antigos em "Novo contato" marcando "É cliente".</div>';
    const linhasC = L.map((c) => {
      const pj = c.projetos || [];
      const total = soma(pj.map((p) => Number(p.valor) || 0)) || Number(c.valorFechado) || 0;
      const ult = [...pj].sort((a, b) => String(b.inicio).localeCompare(String(a.inicio)))[0];
      const ativos = pj.filter((p) => p.status === 'andamento').length;
      return { c, total, ult, ativos, n: pj.length };
    }).sort((a, b) => b.total - a.total);
    const tot = soma(linhasC.map((x) => x.total));
    return `<div class="mapa-k"><div><span>Clientes</span><b>${n(L.length)}</b></div><div><span>Projetos</span><b>${n(soma(linhasC.map((x) => x.n)))}</b></div><div><span>Em andamento</span><b>${n(soma(linhasC.map((x) => x.ativos)))}</b></div><div><span>Faturado (projetos)</span><b>${brlC(tot)}</b></div></div>
      <div class="tbl-wrap"><table class="tbl crm-tbl"><thead><tr><th>Cliente</th><th>Contato</th><th class="n">Projetos</th><th>Último projeto</th><th class="n">Total</th><th>Desde</th></tr></thead><tbody>
      ${linhasC.map(({ c, total, ult, ativos, n: q }) => `<tr class="crm-linha" data-abrir-c="${esc(c.id)}"><td><b>${esc(c.empresa || c.nome)}</b><small>${esc([c.cidade, c.uf].filter(Boolean).join('/') || c.segmento || '')}</small></td><td>${esc(c.nome || '')}<small>${esc(c.whatsapp || c.email || '')}</small></td><td class="n">${n(q)}${ativos ? ` <span class="tag ok">${ativos} em andamento</span>` : ''}</td><td>${ult ? `${esc(ult.nome)}<small>${STATUS_PROJ[ult.status] || ''}${ult.entrega ? ` · entrega ${dataCurta(ult.entrega)}` : ''}</small>` : '–'}</td><td class="n"><b>${brlC(total)}</b></td><td class="nw">${dataCurta(c.dataFechamento || c.criadoEm)}</td></tr>`).join('')}
      </tbody></table></div>`;
  }

  function insights() {
    const L = contatos();
    const porCanal = {};
    L.forEach((c) => {
      const k = c.canal || '';
      const o = porCanal[k] || (porCanal[k] = { leads: 0, conversas: 0, fechados: 0, valor: 0, fora: 0 });
      o.leads += 1; if ((c.etapaMax || 0) >= 1) o.conversas += 1; if (c.etapa === 'fechado') { o.fechados += 1; o.valor += Number(c.valorFechado) || 0; } if (c.circulo === 'fora') o.fora += 1;
    });
    const origem = Object.entries(porCanal).sort((a, b) => b[1].leads - a[1].leads);
    const conta = (f) => { const m = {}; L.forEach((c) => f(c).forEach((k) => { if (k) m[k] = (m[k] || 0) + 1; })); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const servicos = conta((c) => c.servicos || []).map(([k, q]) => [SERVICOS[k] || k, q]);
    const momentos = conta((c) => [c.momento]);
    const artigos = conta((c) => [c.ultimoArtigo && c.ultimoArtigo.titulo]);
    const perdas = conta((c) => (c.etapa === 'perdido' ? [MOTIVOS[c.motivoPerda] || 'Sem motivo marcado'] : []));
    const passos = L.filter((c) => c.proximoData && !['fechado', 'perdido'].includes(c.etapa)).sort((a, b) => a.proximoData.localeCompare(b.proximoData)).slice(0, 8);
    return `<div class="grid g-main mt">
        <div class="card">${cardH('De onde vêm os contatos', 'Pela resposta "Como você me conheceu?" · todo o histórico', 'crm_origem', 'alvo')}
          ${origem.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Canal</th><th class="n">Contatos</th><th class="n">Fora do círculo</th><th class="n">Viraram conversa</th><th class="n">Fechados</th><th class="n">Valor fechado</th></tr></thead><tbody>
          ${origem.map(([k, o]) => `<tr><td>${esc(CANAIS[k] || 'Não informado')}</td><td class="n">${n(o.leads)}</td><td class="n">${n(o.fora)}</td><td class="n">${n(o.conversas)} <small class="card-s">${o.leads ? n((o.conversas / o.leads) * 100, 0) : 0}%</small></td><td class="n">${n(o.fechados)}</td><td class="n">${o.valor ? brlC(o.valor) : '–'}</td></tr>`).join('')}
          </tbody></table></div>` : '<div class="card-s">Ainda sem contatos.</div>'}
        </div>
        <div class="card">${cardH('Próximos passos', 'Do mais atrasado para o mais distante', 'crm_passos', 'calendario')}
          <div class="lst">${passos.map((c) => `<div class="lst-i crm-linha" data-abrir-c="${esc(c.id)}"><div>${esc(c.empresa || c.nome)}<small>${esc(c.proximoPasso || '')}</small></div><div class="r">${prazo(c).replace('crm-prox', 'crm-prox r')}</div></div>`).join('') || '<div class="lst-i"><div><small>Nenhum próximo passo marcado.</small></div></div>'}</div>
        </div>
      </div>
      <div class="grid g-3 mt">
        <div class="card">${cardH('O que pedem', 'Serviços', 'crm_servicos')}${barrasLista(servicos)}</div>
        <div class="card">${cardH('Momento da marca', 'Como as empresas chegam', 'crm_momento')}${barrasLista(momentos)}</div>
        <div class="card">${cardH('Artigos antes do contato', 'Último artigo lido', 'crm_artigos', 'livro')}${artigos.length ? barrasLista(artigos) : '<div class="card-s">Aparece quando um lead do formulário tiver lido algum artigo antes de enviar.</div>'}</div>
      </div>
      ${perdas.length ? `<div class="card mt">${cardH('Por que não avançou', 'Motivos de perda', 'crm_perdas')}${barrasLista(perdas)}</div>` : ''}`;
  }

  // ---------- cadastro (painel lateral) ----------
  function campo(nome, rot, valor, attrs) { return `<label class="crm-f"><span>${rot}</span><input class="inp" name="${nome}" value="${esc(valor ?? '')}" ${attrs || ''}></label>`; }
  function escolha(nome, rot, obj, valor, vazio) { return `<label class="crm-f"><span>${rot}</span><select class="sel" name="${nome}">${vazio !== false ? `<option value="">${vazio || 'Escolha'}</option>` : ''}${Object.entries(obj).map(([k, v]) => `<option value="${k}" ${valor === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`; }
  function linhaProjeto(p) {
    return `<div class="crm-proj" data-proj="${esc(p.id || '')}">
      <input class="inp" name="p_nome" placeholder="Nome do projeto" value="${esc(p.nome || '')}">
      <select class="sel" name="p_servico">${Object.entries(SERVICOS).map(([k, v]) => `<option value="${k}" ${p.servico === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>
      <input class="inp" name="p_valor" placeholder="Valor" value="${p.valor ?? ''}">
      <input class="inp" type="date" name="p_inicio" value="${esc(p.inicio || '')}" title="Início">
      <input class="inp" type="date" name="p_entrega" value="${esc(p.entrega || '')}" title="Entrega">
      <select class="sel" name="p_status">${Object.entries(STATUS_PROJ).map(([k, v]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <button type="button" class="btn-s" data-tirar-proj aria-label="Remover projeto">×</button>
    </div>`;
  }
  function gaveta() {
    if (!ESTADO.aberto) return '';
    const novo = ESTADO.aberto === 'novo';
    const c = novo ? { etapa: 'novo', servicos: [], projetos: [], notas: [] } : contatos().find((x) => x.id === ESTADO.aberto);
    if (!c) return '';
    const fone = String(c.whatsapp || '').replace(/\D/g, '');
    const wa = fone ? `https://wa.me/${fone.length <= 11 ? `55${fone}` : fone}` : '';
    return `<div class="crm-fundo" data-fechar-c></div>
    <aside class="crm-gaveta" role="dialog" aria-label="Contato">
      <div class="crm-g-h"><div><div class="card-t" style="font-size:20px">${novo ? 'Novo contato' : esc(c.empresa || c.nome)}</div>${novo ? '' : `<div class="card-s">${c.entrada === 'formulario' ? 'Veio pelo formulário do site' : c.entrada === 'importado' ? 'Importado do Netlify' : 'Cadastrado à mão'} em ${dataCurta(c.criadoEm)}</div>`}</div>
        <div class="acoes">${wa ? `<a class="btn" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${c.email ? `<a class="btn" href="mailto:${esc(c.email)}">E-mail</a>` : ''}<button type="button" class="btn" data-fechar-c>Fechar</button></div></div>
      ${ESTADO.msg ? `<div class="callout" style="margin-bottom:12px">${esc(ESTADO.msg)}</div>` : ''}
      <form id="crm-form" class="crm-form">
        <div class="crm-sec">Etapa</div>
        <div class="crm-etapas">${ETAPAS.map(([k, v]) => `<label class="crm-et-op"><input type="radio" name="etapa" value="${k}" ${c.etapa === k ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>
        <div class="crm-sec">Contato</div>
        <div class="crm-g2">${campo('nome', 'Nome', c.nome)}${campo('empresa', 'Empresa', c.empresa)}${campo('cargo', 'Cargo', c.cargo)}${campo('segmento', 'Segmento', c.segmento)}${campo('email', 'E-mail', c.email, 'type="email"')}${campo('whatsapp', 'WhatsApp', c.whatsapp)}${campo('cidade', 'Cidade', c.cidade)}${campo('uf', 'UF', c.uf, 'maxlength="2"')}${campo('site', 'Site ou Instagram', c.site)}${escolha('porte', 'Porte', PORTES, c.porte)}</div>
        <div class="crm-sec">Origem</div>
        <div class="crm-g2">${campo('comoConheceu', 'Como me conheceu', c.comoConheceu)}${escolha('canal', 'Canal', CANAIS, c.canal, 'Não informado')}${escolha('circulo', 'Círculo', { fora: 'Fora do meu círculo próximo', proximo: 'Do meu círculo próximo' }, c.circulo, 'Marcar depois')}${escolha('fit', 'Fit com o meu trabalho', FITS, c.fit)}</div>
        ${c.origemTecnica || c.paginaEntrada || c.ultimoArtigo ? `<div class="card-s crm-tec">${[c.origemTecnica, c.paginaEntrada ? `entrou por ${esc(c.paginaEntrada)}` : '', c.ultimoArtigo ? `último artigo lido: ${esc(c.ultimoArtigo.titulo)}` : ''].filter(Boolean).map(esc).join(' · ')}</div>` : ''}
        <div class="crm-sec">Oportunidade</div>
        <div class="crm-servs">${Object.entries(SERVICOS).map(([k, v]) => `<label class="opt-s"><input type="checkbox" name="servicos" value="${k}" ${(c.servicos || []).includes(k) ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>
        <div class="crm-g2">${campo('momento', 'Momento da marca', c.momento)}${campo('valorProposta', 'Valor da proposta (R$)', c.valorProposta, 'inputmode="decimal"')}${campo('dataProposta', 'Data da proposta', c.dataProposta, 'type="date"')}${campo('valorFechado', 'Valor fechado (R$)', c.valorFechado, 'inputmode="decimal"')}${campo('dataFechamento', 'Data do fechamento', c.dataFechamento, 'type="date"')}${escolha('motivoPerda', 'Motivo de perda', MOTIVOS, c.motivoPerda, 'Nenhum')}</div>
        ${c.mensagem ? `<div class="callout crm-msg"><b>Mensagem do formulário</b>${esc(c.mensagem)}</div>` : ''}
        <div class="crm-sec">Próximo passo</div>
        <div class="crm-g2">${campo('proximoPasso', 'O que fazer', c.proximoPasso)}${campo('proximoData', 'Quando', c.proximoData, 'type="date"')}</div>
        <div class="crm-sec">Cliente e projetos</div>
        <label class="opt-s"><input type="checkbox" name="cliente" ${c.cliente ? 'checked' : ''}><span>É cliente</span></label>
        <div id="crm-projs">${(c.projetos || []).map(linhaProjeto).join('')}</div>
        <button type="button" class="btn" id="crm-add-proj">+ Projeto</button>
        <div class="crm-rod"><button class="btn dark" type="submit" ${ESTADO.salvando ? 'disabled' : ''}>Salvar</button>${novo ? '' : `<button type="button" class="btn" id="crm-apagar">Excluir contato</button>`}</div>
      </form>
      ${novo ? '' : `<div class="crm-sec">Histórico</div>
      <form id="crm-nota" class="crm-nota"><textarea class="inp" name="texto" rows="2" placeholder="Anotação: o que conversaram, objeções, combinados..."></textarea><button class="btn dark" type="submit">Anotar</button></form>
      <div class="lst">${(c.notas || []).map((x) => `<div class="lst-i ${x.auto ? 'crm-auto' : ''}"><div>${esc(x.texto)}<small>${new Date(x.ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small></div>${x.auto ? '' : `<button type="button" class="lnk" data-apagar-nota="${x.ts}">apagar</button>`}</div>`).join('') || '<div class="lst-i"><div><small>Sem anotações.</small></div></div>'}</div>`}
    </aside>`;
  }

  function lerForm(f) {
    const fd = new FormData(f);
    const d = {};
    for (const k of ['etapa', 'nome', 'empresa', 'cargo', 'segmento', 'email', 'whatsapp', 'cidade', 'uf', 'site', 'porte', 'comoConheceu', 'canal', 'circulo', 'fit', 'momento', 'valorProposta', 'dataProposta', 'valorFechado', 'dataFechamento', 'motivoPerda', 'proximoPasso', 'proximoData']) d[k] = fd.get(k) ?? '';
    d.servicos = fd.getAll('servicos');
    d.cliente = fd.get('cliente') === 'on';
    d.projetos = [...f.querySelectorAll('.crm-proj')].map((el) => ({ id: el.dataset.proj, nome: el.querySelector('[name=p_nome]').value, servico: el.querySelector('[name=p_servico]').value, valor: el.querySelector('[name=p_valor]').value, inicio: el.querySelector('[name=p_inicio]').value, entrega: el.querySelector('[name=p_entrega]').value, status: el.querySelector('[name=p_status]').value }));
    return d;
  }

  // ---------- CSV ----------
  function exportarCsv() {
    const cols = [['criadoEm', 'Entrada'], ['nome', 'Nome'], ['empresa', 'Empresa'], ['cargo', 'Cargo'], ['email', 'E-mail'], ['whatsapp', 'WhatsApp'], ['cidade', 'Cidade'], ['uf', 'UF'], ['segmento', 'Segmento'], ['etapa', 'Etapa'], ['canal', 'Canal'], ['circulo', 'Círculo'], ['comoConheceu', 'Como conheceu'], ['servicos', 'Serviços'], ['momento', 'Momento'], ['valorProposta', 'Valor proposta'], ['valorFechado', 'Valor fechado'], ['dataFechamento', 'Fechamento'], ['proximoPasso', 'Próximo passo'], ['proximoData', 'Data do próximo passo']];
    const q = (v) => `"${String(Array.isArray(v) ? v.join(', ') : v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.map((c) => q(c[1])).join(';'), ...contatos().map((c) => cols.map(([k]) => q(k === 'etapa' ? NOME_ETAPA[c.etapa] : k === 'canal' ? CANAIS[c.canal] || '' : c[k])).join(';'))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `contatos-${hojeYmd()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function importarCsv(arquivo) {
    const linhasCsv = window.Planilha.lerCsv(await arquivo.text());
    const cab = (linhasCsv[0] || []).map((h) => String(h).trim().toLowerCase().replace(/\s+/g, '_'));
    const objs = linhasCsv.slice(1).filter((l) => l.some((x) => String(x).trim())).map((l) => Object.fromEntries(cab.map((h, k) => [h, l[k]])));
    if (!objs.length) { ESTADO.msg = 'O arquivo não tem linhas.'; P.redesenhar(); return; }
    const j = await api('importar', { linhas: objs });
    if (j) ESTADO.msg = `Importação concluída: ${j.importacao.novos} ${j.importacao.novos === 1 ? 'contato novo' : 'contatos novos'}, ${j.importacao.repetidos} já estavam no CRM.`;
    P.redesenhar();
  }

  // ---------- tela ----------
  P.VIEWS.crm = {
    nome: 'Leads e clientes', ico: 'alvo', sub: 'Do primeiro contato ao projeto fechado. Os leads do site entram sozinhos.',
    html() {
      const r = resumo();
      const abas = [['funil', 'Funil'], ['lista', 'Lista'], ['clientes', 'Clientes']];
      return `
      ${real() ? '' : `<div class="callout" style="margin-bottom:16px">${tagExemplo} Contatos de exemplo para ver a tela. No painel publicado aparecem os seus.</div>`}
      ${ESTADO.msg && !ESTADO.aberto ? `<div class="callout" style="margin-bottom:16px">${esc(ESTADO.msg)}</div>` : ''}
      <div class="grid g-norte">${norteCard(r)}<div>${kpis(r)}</div></div>
      <div class="card mt">
        <div class="card-h"><div class="subnav crm-abas" role="tablist">${abas.map(([k, t]) => `<button type="button" role="tab" data-crm-aba="${k}" aria-selected="${ESTADO.aba === k}">${t}</button>`).join('')}</div>
          <div class="acoes"><button class="btn dark" type="button" id="crm-novo">+ Novo contato</button><label class="btn" title="CSV exportado em Netlify > Forms > contato > Download as CSV">Importar leads antigos<input type="file" id="crm-csv" accept=".csv,text/csv" hidden></label><button class="btn" type="button" id="crm-exportar">Exportar CSV</button></div></div>
        ${ESTADO.aba === 'lista' ? lista() : ESTADO.aba === 'clientes' ? clientes() : funil()}
      </div>
      ${insights()}
      ${gaveta()}`;
    },
  };

  P.aoRenderizar((k) => {
    if (k !== 'crm') { document.body.classList.remove('sem-rolagem'); return; }
    const v = $('#view');
    const abrir = (id) => { ESTADO.aberto = id; ESTADO.msg = ''; P.redesenhar(); };
    v.querySelectorAll('[data-abrir-c]').forEach((el) => {
      el.addEventListener('click', (e) => { if (e.target.closest('button,a,.i')) return; abrir(el.dataset.abrirC); });
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrir(el.dataset.abrirC); });
    });
    v.querySelectorAll('[data-mover]').forEach((b) => b.addEventListener('click', async (e) => {
      e.stopPropagation(); b.disabled = true;
      await api('salvar', { id: b.dataset.mover, etapa: b.dataset.para });
      P.redesenhar();
    }));
    v.querySelectorAll('[data-crm-aba]').forEach((b) => b.addEventListener('click', () => { ESTADO.aba = b.dataset.crmAba; if (b.dataset.crmEtapa) ESTADO.etapa = b.dataset.crmEtapa; P.redesenhar(); }));
    v.querySelectorAll('[data-crm-ord]').forEach((th) => th.addEventListener('click', () => { ESTADO.ord = th.dataset.crmOrd; P.redesenhar(); }));
    const busca = $('#crm-busca');
    if (busca) busca.addEventListener('input', () => { ESTADO.busca = busca.value; clearTimeout(busca._t); busca._t = setTimeout(() => { P.redesenhar(); const b2 = $('#crm-busca'); if (b2) { b2.focus(); b2.setSelectionRange(b2.value.length, b2.value.length); } }, 250); });
    [['#crm-f-etapa', 'etapa'], ['#crm-f-canal', 'canal'], ['#crm-f-circulo', 'circulo']].forEach(([sel, k]) => { const el = $(sel); if (el) el.addEventListener('change', () => { ESTADO[k] = el.value; P.redesenhar(); }); });
    $('#crm-novo').addEventListener('click', () => abrir('novo'));
    $('#crm-exportar').addEventListener('click', exportarCsv);
    $('#crm-csv').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) importarCsv(f); });
    const meta = $('#crm-meta');
    if (meta) meta.addEventListener('submit', async (e) => { e.preventDefault(); await api('config', { metaNorte: meta.metaNorte.value }); P.redesenhar(); });
    v.querySelectorAll('[data-fechar-c]').forEach((b) => b.addEventListener('click', () => { ESTADO.aberto = null; ESTADO.msg = ''; P.redesenhar(); }));
    const f = $('#crm-form');
    if (f) {
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const d = lerForm(f);
        if (ESTADO.aberto !== 'novo') d.id = ESTADO.aberto;
        const j = await api('salvar', d);
        if (j) { ESTADO.aberto = j.id || null; ESTADO.msg = 'Salvo.'; }
        P.redesenhar();
      });
      $('#crm-add-proj').addEventListener('click', () => {
        $('#crm-projs').insertAdjacentHTML('beforeend', linhaProjeto({ status: 'andamento', servico: 'estrategia', inicio: hojeYmd() }));
        ligarProjetos();
      });
      const ligarProjetos = () => f.querySelectorAll('[data-tirar-proj]').forEach((b) => { b.onclick = () => b.closest('.crm-proj').remove(); });
      ligarProjetos();
      const ap = $('#crm-apagar');
      if (ap) ap.addEventListener('click', async () => {
        if (ap.dataset.certeza !== '1') { ap.dataset.certeza = '1'; ap.textContent = 'Clique de novo para excluir de vez'; return; }
        const j = await api('remover', { id: ESTADO.aberto });
        if (j) ESTADO.aberto = null;
        P.redesenhar();
      });
    }
    const nota = $('#crm-nota');
    if (nota) nota.addEventListener('submit', async (e) => { e.preventDefault(); await api('nota', { id: ESTADO.aberto, texto: nota.texto.value }); P.redesenhar(); });
    v.querySelectorAll('[data-apagar-nota]').forEach((b) => b.addEventListener('click', async () => { await api('apagar-nota', { id: ESTADO.aberto, ts: Number(b.dataset.apagarNota) }); P.redesenhar(); }));
    const gav = $('.crm-gaveta');
    if (gav) { document.body.classList.add('sem-rolagem'); gav.focus && gav.setAttribute('tabindex', '-1'); } else document.body.classList.remove('sem-rolagem');
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ESTADO.aberto) { ESTADO.aberto = null; ESTADO.msg = ''; P.redesenhar(); } });
})();
