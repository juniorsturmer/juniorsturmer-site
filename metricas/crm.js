/* Painel de métricas | CRM
   Tudo sobre contatos, oportunidades, tarefas e clientes fica aqui.
   Áreas: Painel, Funil, Oportunidades, Tarefas, Clientes e Ajustes.
   Leads do formulário do site entram sozinhos (função submission-created). Dados via /api/painel/crm/*. */
(function () {
  'use strict';
  const P = window.PAINEL;
  if (!P) return;
  const { $, n, esc, soma, clamp, kpi, cardH, delta, barrasLista, mediana, ymdLocal, dataCurta, tagExemplo, janela, i, MESES_L } = P.h;

  const ETAPAS = [['novo', 'Novo'], ['conversa', 'Em conversa'], ['reuniao', 'Reunião'], ['proposta', 'Proposta'], ['negociacao', 'Negociação'], ['fechado', 'Fechado'], ['perdido', 'Perdido']];
  const NOME_ETAPA = Object.fromEntries(ETAPAS);
  const ABERTAS = ['novo', 'conversa', 'reuniao', 'proposta', 'negociacao'];
  const CRITERIO = {
    novo: 'Chegou o contato. Saída: você falou com a pessoa.',
    conversa: 'Falou com a pessoa. Saída: reunião de diagnóstico marcada.',
    reuniao: 'Reunião feita ou marcada. Saída: proposta enviada.',
    proposta: 'Proposta enviada. Saída: o cliente quer negociar ou decidiu.',
    negociacao: 'Ajustando escopo, prazo ou valor. Saída: sim ou não.',
    fechado: 'Contrato aceito. Vira cliente.',
    perdido: 'Não avançou. Marque o motivo para aprender com ele.',
  };
  const CANAIS = { google: 'Google', ia: 'IA (ChatGPT e outras)', instagram: 'Instagram', linkedin: 'LinkedIn', blog: 'Blog', indicacao: 'Indicação', evento: 'Evento ou palestra', truckpag: 'TruckPag', outro: 'Outro' };
  const SERVICOS = { diagnostico: 'Diagnóstico', estrategia: 'Estratégia e posicionamento', identidade: 'Identidade visual', experiencias: 'Experiências', 'nao-sei': 'Ainda não sabe', outro: 'Outro' };
  const MOTIVOS = { preco: 'Preço', momento: 'Não era o momento', escopo: 'Escopo não encaixou', concorrente: 'Fechou com outro', 'sem-resposta': 'Parou de responder', 'sem-fit': 'Sem fit com o meu trabalho', outro: 'Outro' };
  const PORTES = { mei: 'MEI ou autônomo', pequena: 'Pequena', media: 'Média', grande: 'Grande' };
  const FITS = { alto: 'Alto', medio: 'Médio', baixo: 'Baixo' };
  const ORCAMENTOS = { sim: 'Tem verba para o projeto', talvez: 'Ainda vai definir', nao: 'Não tem verba agora' };
  const DECISORES = { sim: 'Fala com quem decide', nao: 'Não é quem decide' };
  const NECESSIDADES = { clara: 'Sabe o que precisa', vaga: 'Ainda está entendendo' };
  const URGENCIAS = { 30: 'Quer começar em até 30 dias', 90: 'Em 1 a 3 meses', mais: 'Mais de 3 meses' };
  const DEPOIMENTOS = { pedido: 'Pedido', recebido: 'Recebido' };
  const STATUS_PROJ = { andamento: 'Em andamento', entregue: 'Entregue', pausado: 'Pausado' };
  const TIPOS_TAREFA = { whatsapp: 'WhatsApp', ligacao: 'Ligação', email: 'E-mail', reuniao: 'Reunião', proposta: 'Proposta', followup: 'Follow-up', outro: 'Outro' };
  const TIPOS_ATIV = { nota: 'Anotação', whatsapp: 'WhatsApp', ligacao: 'Ligação', email: 'E-mail', reuniao: 'Reunião' };
  const PROB_PADRAO = { novo: 5, conversa: 15, reuniao: 30, proposta: 50, negociacao: 70 };
  const DIA = 864e5;
  const brl = (v) => (v === null || v === undefined || v === '' ? '–' : `R$ ${n(v, Number(v) % 1 ? 2 : 0)}`);
  const brlC = (v) => (!v ? 'R$ 0' : v >= 1e6 ? `R$ ${n(v / 1e6, 1)} mi` : v >= 1e4 ? `R$ ${n(v / 1e3, 0)} mil` : brl(v));
  const hojeYmd = () => ymdLocal(new Date());
  const maisDias = (k) => ymdLocal(new Date(Date.now() + k * DIA));
  const diasDesde = (ymd) => (ymd ? Math.floor((new Date(hojeYmd() + 'T12:00:00') - new Date(ymd + 'T12:00:00')) / DIA) : null);
  const mesDe = (ymd) => String(ymd || '').slice(0, 7);

  Object.assign(P.TIPS, {
    crm_norte: ['Sua métrica principal: empresários de fora do seu círculo próximo que viraram conversa de verdade.', 'Contatos criados no período, marcados como "fora do círculo", que chegaram pelo menos à etapa "Em conversa" (mesmo que depois tenham sido perdidos). A meta mensal fica em Ajustes.'],
    crm_leads: ['Contatos novos no período.', 'Leads do formulário do site (entram sozinhos) mais os que você cadastrou, pela data de criação.'],
    crm_pipeline: ['Quanto vale tudo que está em negociação agora.', 'Soma do valor das oportunidades abertas (Novo até Negociação). Usa o valor da proposta; sem proposta, o valor estimado.'],
    crm_ponderado: ['Quanto do pipeline deve virar dinheiro, de forma realista.', 'Cada oportunidade aberta vale o seu valor × a probabilidade da etapa (ou a que você marcou no cadastro). As probabilidades por etapa ficam em Ajustes. Ao lado, o que está previsto para fechar neste mês.'],
    crm_faturado: ['Projetos fechados no mês contra a sua meta de faturamento.', 'Soma do valor fechado com data de fechamento no mês atual. A meta fica em Ajustes.'],
    crm_taxa: ['De cada 100 oportunidades que chegaram ao fim, quantas viraram projeto.', 'Fechados ÷ (fechados + perdidos depois de receber proposta), em todo o histórico. Perdas antes da proposta ficam de fora para não misturar lead ruim com proposta perdida.'],
    crm_ticket: ['Valor médio de um projeto fechado.', 'Média do valor fechado de todos os projetos fechados.'],
    crm_ciclo: ['Quanto tempo leva do primeiro contato até o fechamento.', 'Mediana de dias entre a entrada do contato e a data de fechamento, em todo o histórico.'],
    crm_velocidade: ['Quanto dinheiro o seu funil gera por dia, no ritmo atual.', 'Oportunidades abertas × taxa de conversão × ticket médio ÷ ciclo de vendas em dias. Sobe quando entra mais oportunidade, quando você fecha mais, cobra mais ou fecha mais rápido.'],
    crm_resposta: ['Quanto tempo você leva para responder um lead do site.', 'Mediana entre a chegada do formulário e o primeiro contato registrado (tarefa de contato feita, interação registrada ou saída da etapa Novo). Ao lado, quantos foram respondidos em até 1 hora.'],
    crm_funil: ['Onde as oportunidades param.', 'Contatos que entraram no período e até onde chegaram (etapa mais avançada, mesmo que depois tenham sido perdidos). O % é em relação à etapa anterior. Com menos de 5 contatos no período, usa todo o histórico.'],
    crm_previsao: ['Quanto deve fechar nos próximos meses.', 'Oportunidades abertas com previsão de fechamento no mês: valor ponderado pela probabilidade. Sem previsão marcada, a oportunidade não entra aqui.'],
    crm_atencao: ['O que pode esfriar se você não agir.', 'Tarefas atrasadas, leads sem resposta, oportunidades sem próximo passo, paradas há mais dias do que o limite de Ajustes e propostas perto de vencer.'],
    crm_origem: ['De onde vêm os contatos e quais canais viram dinheiro.', 'Pela resposta "Como você me conheceu?" do formulário (corrigível no cadastro), em todo o histórico.'],
    crm_servicos: ['O que os contatos pedem.', 'Serviços marcados no formulário ou no cadastro, de todo o histórico.'],
    crm_momento: ['Em que momento da marca as empresas chegam.', 'Campo "Momento da marca" do formulário, de todo o histórico.'],
    crm_artigos: ['Artigos do blog lidos antes de a pessoa pedir contato.', 'O formulário guarda o último artigo lido neste navegador nos 60 dias anteriores ao envio.'],
    crm_perdas: ['Por que as oportunidades não avançaram.', 'Motivo marcado nos contatos perdidos, de todo o histórico.'],
    crm_score: ['Nota de 0 a 100 do quanto a oportunidade tem chance de fechar bem.', 'Fit com o seu trabalho 25, verba 25, fala com quem decide 20, sabe o que precisa 15, prazo 15. Quente a partir de 70, morna de 40 a 69, fria abaixo de 40. Inspirada no BANT (orçamento, autoridade, necessidade e prazo).'],
    crm_clientes: ['Sua carteira de clientes.', 'Contatos fechados ou marcados como cliente. Recorrente: 2 ou mais projetos. Valor por cliente: total faturado ÷ clientes.'],
    crm_nps: ['Quanto os clientes indicariam você, de 0 a 10.', 'NPS = % de notas 9 e 10 menos % de notas de 0 a 6. Registre a nota no cadastro do cliente depois da entrega.'],
  });

  // ---------- exemplo para teste local ----------
  const EXEMPLO = (() => {
    const d = (k) => ymdLocal(new Date(Date.now() - k * DIA));
    const t = (titulo, tipo, k, feita) => ({ id: `t${Math.random().toString(36).slice(2, 7)}`, titulo, tipo, data: d(k), feita: Boolean(feita) });
    const c = (o) => ({ servicos: [], projetos: [], notas: [], tarefas: [], tags: [], circulo: '', fit: '', ...o, criadoTs: new Date(o.criadoEm + 'T12:00:00').getTime(), etapaEm: Date.now() - (o.parado || 2) * DIA });
    return [
      c({ id: 'e1', nome: 'Marina Costa', empresa: 'Alfa Logística', criadoEm: d(0), etapa: 'novo', etapaMax: 0, canal: 'google', circulo: 'fora', comoConheceu: 'Pesquisei no Google', servicos: ['estrategia'], momento: 'A empresa cresceu e a marca ficou pra trás', entrada: 'formulario', ultimoArtigo: { id: 'x', titulo: 'Sua marca não é o seu logo' }, tarefas: [t('Responder o lead no WhatsApp', 'whatsapp', 0)] }),
      c({ id: 'e2', nome: 'Rafael Lima', empresa: 'Grão Forte Agro', criadoEm: d(9), etapa: 'reuniao', etapaMax: 2, canal: 'instagram', circulo: 'fora', comoConheceu: 'Reels no Instagram', servicos: ['identidade', 'estrategia'], fit: 'alto', orcamento: 'sim', decisor: 'sim', necessidade: 'clara', urgencia: '30', valorEstimado: 22000, previsaoFechamento: d(-12), entrada: 'formulario', primeiraResposta: new Date(d(9) + 'T12:40:00').getTime(), tarefas: [t('Enviar a proposta', 'proposta', -1)] }),
      c({ id: 'e3', nome: 'Paula Reis', empresa: 'Clínica Viva', criadoEm: d(16), etapa: 'proposta', etapaMax: 3, canal: 'indicacao', circulo: 'proximo', indicadoPor: 'Carlos Menezes', servicos: ['identidade'], fit: 'medio', orcamento: 'talvez', decisor: 'sim', necessidade: 'clara', urgencia: '90', valorProposta: 14500, dataProposta: d(6), validadeProposta: d(-2), previsaoFechamento: d(-20), entrada: 'manual', parado: 12, tarefas: [t('Fazer follow-up da proposta', 'followup', 1)] }),
      c({ id: 'e8', nome: 'Lucas Prado', empresa: 'Prado Engenharia', criadoEm: d(21), etapa: 'negociacao', etapaMax: 4, canal: 'linkedin', circulo: 'fora', servicos: ['estrategia', 'identidade'], fit: 'alto', orcamento: 'sim', decisor: 'sim', necessidade: 'clara', urgencia: '30', valorProposta: 32000, dataProposta: d(10), previsaoFechamento: d(-6), entrada: 'formulario', primeiraResposta: new Date(d(21) + 'T15:00:00').getTime(), tarefas: [] }),
      c({ id: 'e4', nome: 'Carlos Menezes', empresa: 'Menezes Pré-Moldados', criadoEm: d(48), etapa: 'fechado', etapaMax: 5, canal: 'linkedin', circulo: 'fora', comoConheceu: 'Newsletter Além do Logo', servicos: ['estrategia', 'identidade'], valorProposta: 26000, valorFechado: 24000, dataProposta: d(30), dataFechamento: d(11), cliente: true, nps: 10, depoimento: 'recebido', projetos: [{ id: 'p1', nome: 'Reposicionamento e identidade', servico: 'estrategia', inicio: d(10), entrega: d(-50), valor: 24000, status: 'andamento' }], entrada: 'formulario', primeiraResposta: new Date(d(48) + 'T10:20:00').getTime() }),
      c({ id: 'e5', nome: 'Júlia Andrade', empresa: 'Doce Arte', criadoEm: d(35), etapa: 'perdido', etapaMax: 3, canal: 'google', circulo: 'fora', servicos: ['identidade'], valorProposta: 9000, dataProposta: d(30), motivoPerda: 'preco', entrada: 'formulario' }),
      c({ id: 'e6', nome: 'Eduardo Pires', empresa: 'Transvale', criadoEm: d(44), etapa: 'conversa', etapaMax: 1, canal: 'truckpag', circulo: 'proximo', servicos: ['experiencias'], valorEstimado: 12000, entrada: 'manual', parado: 15, tarefas: [] }),
      c({ id: 'e7', nome: 'Beatriz Nunes', empresa: 'Studio BN', criadoEm: d(120), etapa: 'fechado', etapaMax: 5, canal: 'ia', circulo: 'fora', comoConheceu: 'O ChatGPT indicou', servicos: ['diagnostico'], valorFechado: 6500, dataFechamento: d(95), cliente: true, nps: 8, depoimento: 'pedido', projetos: [{ id: 'p2', nome: 'Diagnóstico de marca', servico: 'diagnostico', inicio: d(95), entrega: d(70), valor: 6500, status: 'entregue' }, { id: 'p3', nome: 'Identidade visual', servico: 'identidade', inicio: d(40), entrega: d(-10), valor: 15000, status: 'andamento' }], entrada: 'formulario' }),
    ];
  })();

  const ESTADO = { aba: 'painel', aberto: null, busca: '', etapa: '', canal: '', circulo: '', temp: '', msg: '', salvando: false, ord: 'data' };
  const real = () => Boolean(P.dados() && P.dados().crm);
  const contatos = () => (real() ? P.dados().crm.contatos : EXEMPLO);
  const config = () => { const c = (real() && P.dados().crm.config) || { metaNorte: 2, metaFaturamento: 40000, diasParado: 10 }; return { ...c, prob: { ...PROB_PADRAO, ...(c.prob || {}) } }; };

  // ---------- cálculos por oportunidade ----------
  const valorDe = (c) => Number(c.valorProposta) || Number(c.valorEstimado) || 0;
  const probDe = (c) => (c.etapa === 'fechado' ? 100 : c.etapa === 'perdido' ? 0 : c.probabilidade !== null && c.probabilidade !== undefined && c.probabilidade !== '' ? Number(c.probabilidade) : config().prob[c.etapa] || 0);
  const aberta = (c) => ABERTAS.includes(c.etapa || 'novo');
  const tarefasAbertas = (c) => (c.tarefas || []).filter((t) => !t.feita).sort((a, b) => String(a.data || '9999').localeCompare(String(b.data || '9999')));
  const proxTarefa = (c) => tarefasAbertas(c)[0] || null;
  function score(c) {
    const pts = { fit: { alto: 25, medio: 15, baixo: 0 }, orcamento: { sim: 25, talvez: 12, nao: 0 }, decisor: { sim: 20, nao: 5 }, necessidade: { clara: 15, vaga: 5 }, urgencia: { 30: 15, 90: 10, mais: 3 } };
    const preenchidos = Object.keys(pts).filter((k) => c[k]);
    if (!preenchidos.length) return null;
    return soma(preenchidos.map((k) => pts[k][c[k]] || 0));
  }
  const temperatura = (c) => { const s = score(c); return s === null ? null : s >= 70 ? 'quente' : s >= 40 ? 'morna' : 'fria'; };
  const ultimaAtividade = (c) => Math.max(c.etapaEm || 0, c.ultimoContato || 0, ...(c.notas || []).filter((x) => !x.auto).map((x) => x.ts || 0), ...(c.tarefas || []).filter((t) => t.feitaEm).map((t) => t.feitaEm), c.criadoTs || 0);
  const diasParado = (c) => Math.floor((Date.now() - ultimaAtividade(c)) / DIA);
  const parada = (c) => aberta(c) && c.etapa !== 'novo' && diasParado(c) > (config().diasParado || 10);

  // ---------- períodos ----------
  function faixa() { const j = janela(); return { ini: ymdLocal(P.datas[j.ini]), fim: ymdLocal(P.datas[j.fim]), pIni: ymdLocal(P.datas[j.pIni]), pFim: ymdLocal(P.datas[j.pFim]) }; }
  const entre = (d, a, b) => Boolean(d) && d >= a && d <= b;
  const mesAtual = () => { const h = new Date(); return { ini: ymdLocal(new Date(h.getFullYear(), h.getMonth(), 1)), fim: hojeYmd(), chave: mesDe(hojeYmd()) }; };

  function resumo() {
    const L = contatos(), F = faixa(), M = mesAtual(), cfg = config();
    const no = (a, b) => L.filter((c) => entre(c.criadoEm, a, b));
    const norte = (lista) => lista.filter((c) => c.circulo === 'fora' && (c.etapaMax || 0) >= 1).length;
    const atual = no(F.ini, F.fim), ant = no(F.pIni, F.pFim), doMes = no(M.ini, M.fim);
    const abertas = L.filter(aberta);
    const fechados = L.filter((c) => c.etapa === 'fechado');
    const perdidosProposta = L.filter((c) => c.etapa === 'perdido' && (c.etapaMax || 0) >= 3);
    const valores = fechados.map((c) => Number(c.valorFechado) || 0).filter((v) => v > 0);
    const ciclos = fechados.filter((c) => c.dataFechamento && c.criadoEm).map((c) => Math.max(1, (new Date(c.dataFechamento) - new Date(c.criadoEm)) / DIA));
    const taxa = fechados.length + perdidosProposta.length ? (fechados.length / (fechados.length + perdidosProposta.length)) * 100 : null;
    const ticket = valores.length ? soma(valores) / valores.length : null;
    const ciclo = ciclos.length ? mediana(ciclos) : null;
    const fechMes = fechados.filter((c) => mesDe(c.dataFechamento) === M.chave);
    const fechPer = (a, b) => fechados.filter((c) => entre(c.dataFechamento, a, b));
    const respostas = L.filter((c) => c.entrada === 'formulario' && c.primeiraResposta && c.criadoTs).map((c) => Math.max(0, (c.primeiraResposta - c.criadoTs) / 36e5));
    const semResposta = L.filter((c) => c.entrada === 'formulario' && c.etapa === 'novo' && !c.primeiraResposta);
    const meses = [0, 1, 2].map((k) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; });
    const previsao = meses.map((m) => { const xs = abertas.filter((c) => mesDe(c.previsaoFechamento) === m); return { m, n: xs.length, total: soma(xs.map(valorDe)), ponderado: soma(xs.map((c) => (valorDe(c) * probDe(c)) / 100)) }; });
    const atrasadas = [], hoje = [];
    L.forEach((c) => tarefasAbertas(c).forEach((t) => { if (t.data && t.data < hojeYmd()) atrasadas.push({ c, t }); else if (t.data === hojeYmd()) hoje.push({ c, t }); }));
    const propsP = (a, b) => L.filter((c) => entre(c.dataProposta, a, b));
    return {
      leads: atual.length, leadsAnt: ant.length,
      fora: atual.filter((c) => c.circulo === 'fora').length, foraAnt: ant.filter((c) => c.circulo === 'fora').length,
      semCirculo: L.filter((c) => !c.circulo && c.etapa !== 'perdido').length,
      norte: norte(atual), norteAnt: norte(ant), norteMes: norte(doMes), meta: Number(cfg.metaNorte) || 0,
      abertas: abertas.length, pipeline: soma(abertas.map(valorDe)), ponderado: soma(abertas.map((c) => (valorDe(c) * probDe(c)) / 100)),
      previstoMes: previsao[0].ponderado,
      faturadoMes: soma(fechMes.map((c) => Number(c.valorFechado) || 0)), metaFat: Number(cfg.metaFaturamento) || 0,
      fechados: fechPer(F.ini, F.fim).length, fechadosValor: soma(fechPer(F.ini, F.fim).map((c) => Number(c.valorFechado) || 0)), fechadosValorAnt: soma(fechPer(F.pIni, F.pFim).map((c) => Number(c.valorFechado) || 0)),
      props: propsP(F.ini, F.fim).length, propsAnt: propsP(F.pIni, F.pFim).length, propsValor: soma(propsP(F.ini, F.fim).map((c) => Number(c.valorProposta) || 0)),
      taxa, ticket, ciclo,
      velocidade: taxa !== null && ticket && ciclo ? (abertas.length * (taxa / 100) * ticket) / ciclo : null,
      resposta: respostas.length ? mediana(respostas) : null, resposta1h: respostas.length ? (respostas.filter((h) => h <= 1).length / respostas.length) * 100 : null,
      semResposta, atrasadas, hoje,
      semPasso: abertas.filter((c) => !proxTarefa(c)),
      paradas: abertas.filter(parada),
      vencendo: L.filter((c) => ['proposta', 'negociacao'].includes(c.etapa) && c.validadeProposta && c.validadeProposta <= maisDias(3)),
      previsao, total: L.length,
    };
  }

  // tarefas para o "O que fazer esta semana" da Visão geral
  function acoes() {
    const r = resumo();
    const out = [];
    if (r.atrasadas.length) out.push({ cor: 'alerta', t: `${r.atrasadas.length} ${r.atrasadas.length === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'} no CRM`, d: r.atrasadas.slice(0, 3).map(({ c, t }) => `${c.empresa || c.nome}: ${t.titulo}`).join(' · '), link: '#/crm' });
    if (r.semResposta.length) out.push({ cor: 'alerta', t: `${r.semResposta.length} ${r.semResposta.length === 1 ? 'lead do site esperando' : 'leads do site esperando'} resposta`, d: 'Lead respondido rápido tem muito mais chance de virar conversa.', link: '#/crm' });
    if (r.hoje.length) out.push({ cor: 'info', t: `${r.hoje.length} ${r.hoje.length === 1 ? 'tarefa' : 'tarefas'} para hoje no CRM`, d: r.hoje.slice(0, 3).map(({ c, t }) => `${c.empresa || c.nome}: ${t.titulo}`).join(' · '), link: '#/crm' });
    if (r.semPasso.length) out.push({ cor: 'alerta', t: `${r.semPasso.length} ${r.semPasso.length === 1 ? 'oportunidade sem próximo passo' : 'oportunidades sem próximo passo'}`, d: r.semPasso.slice(0, 3).map((c) => c.empresa || c.nome).join(' · '), link: '#/crm' });
    if (r.vencendo.length) out.push({ cor: 'alerta', t: `${r.vencendo.length} ${r.vencendo.length === 1 ? 'proposta vence' : 'propostas vencem'} em até 3 dias`, d: r.vencendo.slice(0, 3).map((c) => c.empresa || c.nome).join(' · '), link: '#/crm' });
    if (r.meta && r.norteMes < r.meta) out.push({ cor: r.norteMes ? 'info' : 'alerta', t: `Métrica principal: ${r.norteMes} de ${r.meta} conversas fora do círculo neste mês`, d: 'Conteúdo de busca no blog e ações de autoridade externa são o que traz gente de fora.', link: '#/crm' });
    return out;
  }
  P.crm = { resumo, acoes, real, NOME_CANAL: CANAIS, brlC };

  // ---------- API ----------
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
    } catch (e) { ESTADO.msg = `Não foi possível salvar: ${e.message}`; return null; }
    finally { ESTADO.salvando = false; }
  }

  // ---------- peças ----------
  const chipCanal = (c) => (c.canal ? `<span class="chip-k">${esc(CANAIS[c.canal] || c.canal)}</span>` : '');
  const chipCirculo = (c) => (c.circulo === 'fora' ? '<span class="chip-k fora">fora do círculo</span>' : c.circulo === 'proximo' ? '<span class="chip-k">círculo próximo</span>' : '<span class="chip-k vazio">círculo?</span>');
  const chipTemp = (c) => { const t = temperatura(c); return t ? `<span class="chip-k temp-${t}" title="Qualificação ${score(c)}/100">${t}</span>` : ''; };
  function prazoTarefa(t) {
    if (!t) return '';
    const dd = diasDesde(t.data);
    const cls = dd > 0 ? 'atrasado' : dd === 0 ? 'hoje' : '';
    return `<span class="crm-prazo ${cls}">${!t.data ? 'sem data' : dd > 0 ? `atrasada ${dd} ${dd === 1 ? 'dia' : 'dias'}` : dd === 0 ? 'hoje' : dd === -1 ? 'amanhã' : dataCurta(t.data)}</span>`;
  }
  const linhaProx = (c) => { const t = proxTarefa(c); return t ? `<div class="crm-prox">${prazoTarefa(t)} ${esc(t.titulo)}</div>` : aberta(c) ? '<div class="crm-prox"><span class="crm-prazo atrasado">sem próximo passo</span></div>' : ''; };

  function norteCard(r) {
    const pctMeta = r.meta ? clamp((r.norteMes / r.meta) * 100, 0, 100) : 0;
    return `<div class="card norte">
      <div class="norte-t">Métrica principal ${i('crm_norte')}</div>
      <div class="norte-n"><b>${n(r.norteMes)}</b><span>de ${n(r.meta)} em ${MESES_L[new Date().getMonth()]}</span></div>
      <div class="norte-s">Conversas com empresários de fora do seu círculo</div>
      <div class="bar"><span style="width:${pctMeta}%"></span></div>
      <div class="norte-f"><span>${n(r.norte)} no período · ${n(r.leads)} ${r.leads === 1 ? 'contato novo' : 'contatos novos'}</span>${delta(r.norte, r.norteAnt)}</div>
    </div>`;
  }

  // ---------- Painel ----------
  function abaPainel() {
    const r = resumo();
    const L = contatos();
    const pctFat = r.metaFat ? clamp((r.faturadoMes / r.metaFat) * 100, 0, 100) : 0;
    const F = faixa();
    let base = L.filter((c) => entre(c.criadoEm, F.ini, F.fim));
    const usaHistorico = base.length < 5;
    if (usaHistorico) base = L;
    const chegou = ETAPAS.slice(0, 6).map(([, nome], idx) => [nome, base.filter((c) => (c.etapaMax || 0) >= idx || (idx === 5 && c.etapa === 'fechado')).length]);
    const topo = chegou[0][1] || 1;
    const atencao = [
      ...r.atrasadas.map(({ c, t }) => ({ c, txt: `Tarefa atrasada: ${t.titulo}`, cls: 'atrasado' })),
      ...r.semResposta.map((c) => ({ c, txt: `Lead do site sem resposta há ${Math.max(0, Math.floor((Date.now() - c.criadoTs) / 36e5))} h`, cls: 'atrasado' })),
      ...r.semPasso.filter((c) => c.etapa !== 'novo').map((c) => ({ c, txt: 'Oportunidade sem próximo passo', cls: 'atrasado' })),
      ...r.vencendo.map((c) => ({ c, txt: c.validadeProposta < hojeYmd() ? 'Proposta já venceu' : `Proposta vence ${dataCurta(c.validadeProposta)}`, cls: 'hoje' })),
      ...r.paradas.map((c) => ({ c, txt: `Parada há ${diasParado(c)} dias em ${NOME_ETAPA[c.etapa]}`, cls: 'hoje' })),
    ];
    // um item por contato, juntando os motivos
    const porContato = new Map();
    atencao.forEach((x) => { const o = porContato.get(x.c.id); if (o) { o.txts.push(x.txt); if (x.cls === 'atrasado') o.cls = 'atrasado'; } else porContato.set(x.c.id, { c: x.c, txts: [x.txt], cls: x.cls }); });
    const atencaoU = [...porContato.values()].map((o) => ({ c: o.c, txt: o.txts.join(' · '), cls: o.cls })).slice(0, 10);
    const porCanal = {};
    L.forEach((c) => { const o = porCanal[c.canal || ''] || (porCanal[c.canal || ''] = { leads: 0, conversas: 0, fechados: 0, valor: 0, fora: 0 }); o.leads += 1; if ((c.etapaMax || 0) >= 1) o.conversas += 1; if (c.etapa === 'fechado') { o.fechados += 1; o.valor += Number(c.valorFechado) || 0; } if (c.circulo === 'fora') o.fora += 1; });
    const origem = Object.entries(porCanal).sort((a, b) => b[1].valor - a[1].valor || b[1].leads - a[1].leads);
    const conta = (f) => { const m = {}; L.forEach((c) => f(c).forEach((k) => { if (k) m[k] = (m[k] || 0) + 1; })); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const perdas = conta((c) => (c.etapa === 'perdido' ? [MOTIVOS[c.motivoPerda] || 'Sem motivo marcado'] : []));
    const artigos = conta((c) => [c.ultimoArtigo && c.ultimoArtigo.titulo]);
    const pares = chegou.slice(1).map(([nome, q], idx) => [chegou[idx][0], nome, chegou[idx][1] ? q / chegou[idx][1] : 1, chegou[idx][1]]).filter((x) => x[3] >= 2);
    const pior = [...pares].sort((a, b) => a[2] - b[2])[0];
    const maxPrev = Math.max(...r.previsao.map((x) => x.ponderado)) || 1;
    const resp = r.resposta === null ? '–' : r.resposta < 1 ? `${n(r.resposta * 60, 0)} min` : r.resposta < 48 ? `${n(r.resposta, 1)} h` : `${n(r.resposta / 24, 0)} dias`;
    return `
      <div class="grid g-norte">${norteCard(r)}
        <div class="grid g-kpi">
          ${kpi({ ico: 'alvo', label: 'Pipeline aberto', tip: 'crm_pipeline', valor: brlC(r.pipeline), nota: `${n(r.abertas)} ${r.abertas === 1 ? 'oportunidade' : 'oportunidades'}` })}
          ${kpi({ ico: 'grafico', label: 'Previsão ponderada', tip: 'crm_ponderado', valor: brlC(r.ponderado), nota: `${brlC(r.previstoMes)} previstos para este mês` })}
          ${kpi({ ico: 'trofeu', label: 'Faturado no mês', tip: 'crm_faturado', valor: brlC(r.faturadoMes), nota: r.metaFat ? `${n(pctFat, 0)}% da meta de ${brlC(r.metaFat)}` : 'defina a meta em Ajustes' })}
          ${kpi({ ico: 'faisca', label: 'Taxa de conversão', tip: 'crm_taxa', valor: r.taxa === null ? '–' : `${n(r.taxa, 0)}%`, nota: 'propostas que viraram projeto' })}
          ${kpi({ ico: 'envio', label: 'Ticket médio', tip: 'crm_ticket', valor: r.ticket ? brlC(r.ticket) : '–', nota: `${n(r.props)} ${r.props === 1 ? 'proposta' : 'propostas'} no período` })}
          ${kpi({ ico: 'relogio', label: 'Ciclo de vendas', tip: 'crm_ciclo', valor: r.ciclo !== null ? `${n(r.ciclo, 0)} dias` : '–', nota: 'do contato ao fechamento' })}
        </div>
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Precisa de atenção', atencaoU.length ? `${atencaoU.length} ${atencaoU.length === 1 ? 'oportunidade' : 'oportunidades'}` : 'Tudo em dia', 'crm_atencao', 'relogio')}
          <div class="lst">${atencaoU.map(({ c, txt, cls }) => `<div class="lst-i crm-linha" data-abrir-c="${esc(c.id)}"><div><b>${esc(c.empresa || c.nome)}</b><small class="crm-prazo ${cls}">${esc(txt)}</small></div><div class="r">${valorDe(c) ? `<b>${brlC(valorDe(c))}</b>` : ''}<small>${NOME_ETAPA[c.etapa]}</small></div></div>`).join('') || '<div class="lst-i"><div><small>Nenhuma oportunidade esfriando. Bom momento para prospectar.</small></div></div>'}</div>
        </div>
        <div class="card">${cardH('Velocidade e resposta', 'Ritmo do seu comercial', 'crm_velocidade', 'faisca')}
          <div class="bdet-n"><div><b>${r.velocidade !== null ? brlC(Math.round(r.velocidade)) : '–'}</b><small>gerados por dia</small></div><div><b>${resp}</b><small>1ª resposta ${i('crm_resposta')}</small></div><div><b>${r.resposta1h !== null ? `${n(r.resposta1h, 0)}%` : '–'}</b><small>em até 1 hora</small></div></div>
          <div class="callout-s mt-s">${r.resposta !== null && r.resposta > 1 ? '<b>Responda mais rápido.</b> Lead respondido na primeira hora tem muito mais chance de virar conversa. O lead do site já chega com a tarefa "Responder" para hoje.' : '<b>Regra da casa:</b> todo lead do site respondido no mesmo dia, de preferência na primeira hora.'}</div>
          <div class="mt">${cardH('Previsão de fechamento', 'Próximos 3 meses, valor ponderado', 'crm_previsao')}
            ${r.previsao.map((p) => `<div class="hbar larga"><span>${MESES_L[Number(p.m.slice(5)) - 1]} <small>(${p.n})</small></span><div class="bar"><span style="width:${clamp((p.ponderado / maxPrev) * 100, 0, 100)}%"></span></div><b>${brlC(p.ponderado)}</b></div>`).join('')}</div>
        </div>
      </div>
      <div class="grid g-main mt">
        <div class="card">${cardH('Funil de conversão', usaHistorico ? 'Todo o histórico (poucos contatos no período)' : 'Contatos que entraram no período', 'crm_funil', 'grafico')}
          ${chegou.map(([nome, q], idx) => `<div class="hbar"><span>${nome}</span><div class="bar"><span style="width:${(q / topo) * 100}%"></span></div><b>${n(q)}${idx && chegou[idx - 1][1] ? ` <small>${n((q / chegou[idx - 1][1]) * 100, 0)}%</small>` : ''}</b></div>`).join('')}
          ${pior ? `<div class="callout-s mt-s">Maior perda entre <b>${pior[0]}</b> e <b>${pior[1]}</b>: ${n(pior[2] * 100, 0)}% passam.</div>` : ''}
        </div>
        <div class="card">${cardH('Por que não avançou', 'Motivos de perda', 'crm_perdas')}${perdas.length ? barrasLista(perdas) : '<div class="card-s">Nenhuma perda registrada.</div>'}</div>
      </div>
      <div class="card mt">${cardH('De onde vem o dinheiro', 'Por canal, pela resposta "Como você me conheceu?" · todo o histórico', 'crm_origem', 'alvo')}
        ${origem.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Canal</th><th class="n">Contatos</th><th class="n">Fora do círculo</th><th class="n">Viraram conversa</th><th class="n">Fechados</th><th class="n">Valor fechado</th></tr></thead><tbody>${origem.map(([k, o]) => `<tr><td>${esc(CANAIS[k] || 'Não informado')}</td><td class="n">${n(o.leads)}</td><td class="n">${n(o.fora)}</td><td class="n">${n(o.conversas)} <small class="card-s">${o.leads ? n((o.conversas / o.leads) * 100, 0) : 0}%</small></td><td class="n">${n(o.fechados)}</td><td class="n">${o.valor ? `<b>${brlC(o.valor)}</b>` : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="card-s">Ainda sem contatos.</div>'}
      </div>
      <div class="grid g-3 mt">
        <div class="card">${cardH('O que pedem', 'Serviços', 'crm_servicos')}${barrasLista(conta((c) => c.servicos || []).map(([k, q]) => [SERVICOS[k] || k, q]))}</div>
        <div class="card">${cardH('Momento da marca', 'Como as empresas chegam', 'crm_momento')}${barrasLista(conta((c) => [c.momento]))}</div>
        <div class="card">${cardH('Artigos antes do contato', 'Último artigo lido', 'crm_artigos', 'livro')}${artigos.length ? barrasLista(artigos) : '<div class="card-s">Aparece quando um lead do site tiver lido algum artigo antes de enviar.</div>'}</div>
      </div>`;
  }

  // ---------- Funil (kanban) ----------
  function cartao(c) {
    const v = c.etapa === 'fechado' ? c.valorFechado : valorDe(c);
    const idx = ETAPAS.findIndex(([k]) => k === c.etapa);
    const dp = diasParado(c);
    return `<div class="crm-card ${parada(c) ? 'parada' : ''}" data-abrir-c="${esc(c.id)}" tabindex="0" role="button" aria-label="Abrir ${esc(c.empresa || c.nome)}">
      <div class="crm-card-t">${esc(c.empresa || c.nome || 'Sem nome')}</div>
      ${c.empresa && c.nome ? `<div class="crm-card-s">${esc(c.nome)}</div>` : ''}
      <div class="crm-card-c">${chipTemp(c)}${chipCanal(c)}${chipCirculo(c)}</div>
      <div class="crm-card-f"><span>${v ? `<b>${brlC(v)}</b>${aberta(c) ? ` · ${probDe(c)}%` : ''}` : ''}${aberta(c) ? `${v ? ' · ' : ''}${dp} ${dp === 1 ? 'dia' : 'dias'}` : ''}</span>
        <span class="crm-mover">${idx > 0 && c.etapa !== 'perdido' ? `<button type="button" class="btn-s" data-mover="${esc(c.id)}" data-para="${ETAPAS[idx - 1][0]}" title="Voltar para ${ETAPAS[idx - 1][1]}" aria-label="Voltar etapa">‹</button>` : ''}${idx < 5 ? `<button type="button" class="btn-s" data-mover="${esc(c.id)}" data-para="${ETAPAS[idx + 1][0]}" title="Avançar para ${ETAPAS[idx + 1][1]}" aria-label="Avançar etapa">›</button>` : ''}</span></div>
      ${linhaProx(c)}
    </div>`;
  }
  function abaFunil() {
    const L = contatos();
    const col = ([k, nome]) => {
      const itens = L.filter((c) => (c.etapa || 'novo') === k).sort((a, b) => (b.etapaEm || b.criadoTs || 0) - (a.etapaEm || a.criadoTs || 0));
      const valor = soma(itens.map((c) => (k === 'fechado' ? Number(c.valorFechado) || 0 : valorDe(c))));
      const pond = ABERTAS.includes(k) ? soma(itens.map((c) => (valorDe(c) * probDe(c)) / 100)) : 0;
      const mostrar = k === 'perdido' || k === 'fechado' ? itens.slice(0, 6) : itens;
      return `<div class="crm-col crm-${k}"><div class="crm-col-h"><b>${nome}</b><span>${itens.length}</span></div>
        <div class="crm-col-v">${valor ? brlC(valor) : '&nbsp;'}${pond ? ` <small>· ${brlC(pond)} ponderado</small>` : ''}</div>
        <div class="crm-col-c">${esc(CRITERIO[k])}</div>
        ${mostrar.map(cartao).join('') || '<div class="crm-vazio">Nada aqui</div>'}
        ${itens.length > mostrar.length ? `<button type="button" class="lnk" data-crm-aba="lista" data-crm-etapa="${k}">ver todos (${itens.length})</button>` : ''}</div>`;
    };
    return `<div class="crm-funil">${ETAPAS.map(col).join('')}</div>`;
  }

  // ---------- Oportunidades (lista) ----------
  function abaLista() {
    const q = ESTADO.busca.toLowerCase();
    let L = contatos().filter((c) => (!ESTADO.etapa || c.etapa === ESTADO.etapa) && (!ESTADO.canal || c.canal === ESTADO.canal) && (!ESTADO.circulo || (c.circulo || 'sem') === ESTADO.circulo) && (!ESTADO.temp || (temperatura(c) || 'sem') === ESTADO.temp));
    if (q) L = L.filter((c) => [c.nome, c.empresa, c.email, c.whatsapp, c.cidade, c.segmento, c.comoConheceu, (c.tags || []).join(' ')].some((x) => String(x || '').toLowerCase().includes(q)));
    const ord = { data: (a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)), nome: (a, b) => String(a.empresa || a.nome).localeCompare(String(b.empresa || b.nome), 'pt'), valor: (a, b) => (Number(b.valorFechado) || valorDe(b)) - (Number(a.valorFechado) || valorDe(a)), score: (a, b) => (score(b) ?? -1) - (score(a) ?? -1), passo: (a, b) => String((proxTarefa(a) || {}).data || '9999').localeCompare(String((proxTarefa(b) || {}).data || '9999')), previsao: (a, b) => String(a.previsaoFechamento || '9999').localeCompare(String(b.previsaoFechamento || '9999')) }[ESTADO.ord];
    L = [...L].sort(ord);
    const opt = (obj, sel, vazio) => `<option value="">${vazio}</option>${Object.entries(obj).map(([k, v]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}`;
    const th = (k, rot, cls) => `<th class="ord ${cls || ''}" data-crm-ord="${k}">${rot}${ESTADO.ord === k ? ' ↓' : ''}</th>`;
    const tot = soma(L.filter(aberta).map(valorDe));
    return `<div class="crm-filtros">
        <input class="inp" id="crm-busca" type="search" placeholder="Buscar por nome, empresa, e-mail, cidade, tag..." value="${esc(ESTADO.busca)}">
        <select class="sel" id="crm-f-etapa">${opt(NOME_ETAPA, ESTADO.etapa, 'Todas as etapas')}</select>
        <select class="sel" id="crm-f-canal">${opt(CANAIS, ESTADO.canal, 'Todos os canais')}</select>
        <select class="sel" id="crm-f-circulo">${opt({ fora: 'Fora do círculo', proximo: 'Círculo próximo', sem: 'Sem marcação' }, ESTADO.circulo, 'Qualquer círculo')}</select>
        <select class="sel" id="crm-f-temp">${opt({ quente: 'Quentes', morna: 'Mornas', fria: 'Frias', sem: 'Sem qualificação' }, ESTADO.temp, 'Qualquer temperatura')}</select>
        <span class="card-s">${L.length} ${L.length === 1 ? 'contato' : 'contatos'}${tot ? ` · ${brlC(tot)} em aberto` : ''}</span>
      </div>
      <div class="tbl-wrap"><table class="tbl crm-tbl"><thead><tr>${th('data', 'Entrada')}${th('nome', 'Contato')}<th>Origem</th>${th('score', 'Qualificação')}<th>Etapa</th>${th('valor', 'Valor', 'n')}${th('previsao', 'Previsão')}${th('passo', 'Próximo passo')}</tr></thead><tbody>
      ${L.map((c) => `<tr class="crm-linha" data-abrir-c="${esc(c.id)}"><td class="nw">${dataCurta(c.criadoEm)}</td><td><b>${esc(c.empresa || c.nome || 'Sem nome')}</b><small>${esc(c.empresa ? c.nome || '' : c.email || '')}</small></td><td>${chipCanal(c)}${chipCirculo(c)}</td><td>${score(c) !== null ? `${chipTemp(c)} <small>${score(c)}/100</small>` : '<small class="card-s">–</small>'}</td><td><span class="tag crm-et crm-et-${c.etapa}">${NOME_ETAPA[c.etapa] || c.etapa}</span></td><td class="n">${brlC(c.etapa === 'fechado' ? c.valorFechado : valorDe(c))}${aberta(c) && valorDe(c) ? `<small>${probDe(c)}%</small>` : ''}</td><td class="nw">${c.previsaoFechamento && aberta(c) ? dataCurta(c.previsaoFechamento) : '–'}</td><td>${linhaProx(c) || '–'}</td></tr>`).join('') || '<tr><td colspan="8" class="card-s">Nenhum contato com esses filtros.</td></tr>'}
      </tbody></table></div>`;
  }

  // ---------- Tarefas ----------
  function abaTarefas() {
    const L = contatos();
    const todas = [];
    L.forEach((c) => (c.tarefas || []).forEach((t) => todas.push({ c, t })));
    const hoje = hojeYmd(), em7 = maisDias(7);
    const abertas = todas.filter((x) => !x.t.feita).sort((a, b) => String(a.t.data || '9999').localeCompare(String(b.t.data || '9999')));
    const grupos = [
      ['Atrasadas', abertas.filter((x) => x.t.data && x.t.data < hoje), 'atrasado'],
      ['Hoje', abertas.filter((x) => x.t.data === hoje), 'hoje'],
      ['Próximos 7 dias', abertas.filter((x) => x.t.data > hoje && x.t.data <= em7), ''],
      ['Mais para frente', abertas.filter((x) => !x.t.data || x.t.data > em7), ''],
    ];
    const feitas = todas.filter((x) => x.t.feita && !x.t.cancelada).sort((a, b) => (b.t.feitaEm || 0) - (a.t.feitaEm || 0)).slice(0, 8);
    const linha = ({ c, t }) => `<div class="lst-i crm-tar ${t.feita ? 'feita' : ''}">
      <label class="crm-chk"><input type="checkbox" data-tar-feita="${esc(c.id)}|${esc(t.id)}" ${t.feita ? 'checked' : ''} aria-label="Marcar como feita"><span></span></label>
      <div class="crm-tar-t"><b>${esc(t.titulo)}</b><small><span class="chip-k">${TIPOS_TAREFA[t.tipo] || t.tipo}</span><button type="button" class="lnk" data-abrir-c="${esc(c.id)}">${esc(c.empresa || c.nome)}</button> · ${NOME_ETAPA[c.etapa]}</small></div>
      <div class="r">${t.feita ? `<small>feita ${t.feitaEm ? new Date(t.feitaEm).toLocaleDateString('pt-BR') : ''}</small>` : `${prazoTarefa(t)}<span class="acoes-s"><button type="button" class="lnk" data-tar-adiar="${esc(c.id)}|${esc(t.id)}">+1 dia</button><button type="button" class="lnk" data-tar-apagar="${esc(c.id)}|${esc(t.id)}">apagar</button></span>`}</div></div>`;
    const ativos = L.filter((c) => c.etapa !== 'perdido').sort((a, b) => String(a.empresa || a.nome).localeCompare(String(b.empresa || b.nome), 'pt'));
    return `<form id="tar-nova" class="tar-nova">
        <input class="inp" name="titulo" required maxlength="160" placeholder="Nova tarefa: ex. mandar case de identidade">
        <select class="sel" name="tipo">${Object.entries(TIPOS_TAREFA).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <input class="inp" type="date" name="data" value="${hoje}">
        <select class="sel" name="contato" required><option value="">Contato</option>${ativos.map((c) => `<option value="${esc(c.id)}">${esc(c.empresa || c.nome)}</option>`).join('')}</select>
        <button class="btn dark" type="submit">Adicionar</button>
      </form>
      <div class="tar-grupos">${grupos.map(([nome, xs, cls]) => `<div class="tar-g"><div class="tar-g-h ${cls}"><b>${nome}</b><span>${xs.length}</span></div><div class="lst">${xs.map(linha).join('') || '<div class="lst-i"><div><small>Nada.</small></div></div>'}</div></div>`).join('')}</div>
      ${feitas.length ? `<div class="tar-g mt"><div class="tar-g-h"><b>Feitas recentemente</b><span>${feitas.length}</span></div><div class="lst">${feitas.map(linha).join('')}</div></div>` : ''}`;
  }

  // ---------- Clientes ----------
  function abaClientes() {
    const L = contatos().filter((c) => c.cliente || c.etapa === 'fechado');
    if (!L.length) return '<div class="callout">Nenhum cliente ainda. Quando uma oportunidade chega a Fechado, ela vira cliente aqui. Clientes antigos você cadastra em "Novo contato", marcando "É cliente" e lançando os projetos.</div>';
    const linhasC = L.map((c) => {
      const pj = c.projetos || [];
      const total = soma(pj.map((p) => Number(p.valor) || 0)) || Number(c.valorFechado) || 0;
      const ult = [...pj].sort((a, b) => String(b.inicio).localeCompare(String(a.inicio)))[0];
      return { c, total, ult, ativos: pj.filter((p) => p.status === 'andamento').length, q: pj.length || 1 };
    }).sort((a, b) => b.total - a.total);
    const tot = soma(linhasC.map((x) => x.total));
    const recorrentes = linhasC.filter((x) => x.q >= 2).length;
    const notas = L.map((c) => c.nps).filter((v) => v !== null && v !== undefined && v !== '');
    const nps = notas.length ? Math.round(((notas.filter((v) => v >= 9).length - notas.filter((v) => v <= 6).length) / notas.length) * 100) : null;
    const depo = L.filter((c) => c.depoimento === 'recebido').length;
    const indicacoes = contatos().filter((c) => c.indicadoPor).length;
    const entregas = [];
    L.forEach((c) => (c.projetos || []).filter((p) => p.status === 'andamento').forEach((p) => entregas.push({ c, p })));
    entregas.sort((a, b) => String(a.p.entrega || '9999').localeCompare(String(b.p.entrega || '9999')));
    const semPedido = L.filter((c) => !c.depoimento && (c.projetos || []).some((p) => p.status === 'entregue'));
    return `<div class="grid g-kpi">
        ${kpi({ ico: 'pessoas', label: 'Clientes', tip: 'crm_clientes', valor: n(L.length), nota: `${n(recorrentes)} ${recorrentes === 1 ? 'recorrente' : 'recorrentes'}` })}
        ${kpi({ ico: 'trofeu', label: 'Faturado total', tip: 'crm_clientes', valor: brlC(tot), nota: `${brlC(tot / L.length)} por cliente` })}
        ${kpi({ ico: 'relogio', label: 'Projetos em andamento', tip: 'crm_clientes', valor: n(entregas.length), nota: entregas[0] && entregas[0].p.entrega ? `próxima entrega ${dataCurta(entregas[0].p.entrega)}` : 'nenhuma entrega marcada' })}
        ${kpi({ ico: 'coracao', label: 'NPS', tip: 'crm_nps', valor: nps === null ? '–' : n(nps), nota: notas.length ? `${notas.length} ${notas.length === 1 ? 'nota' : 'notas'}` : 'registre após cada entrega' })}
        ${kpi({ ico: 'comentario', label: 'Depoimentos', tip: 'crm_nps', valor: n(depo), nota: `de ${n(L.length)} clientes` })}
        ${kpi({ ico: 'mega', label: 'Indicações recebidas', tip: 'crm_origem', valor: n(indicacoes), nota: 'contatos com "indicado por"' })}
      </div>
      ${semPedido.length ? `<div class="callout mt"><b>Peça depoimento e indicação</b>${semPedido.map((c) => esc(c.empresa || c.nome)).join(' · ')}: projeto entregue e depoimento ainda não pedido. Depoimento é a prova que o site mais precisa.</div>` : ''}
      <div class="grid g-main mt">
        <div class="card">${cardH('Carteira', 'Ordenada pelo valor faturado', 'crm_clientes', 'pessoas')}
          <div class="tbl-wrap"><table class="tbl crm-tbl"><thead><tr><th>Cliente</th><th class="n">Projetos</th><th>Último projeto</th><th class="n">Total</th><th class="n">NPS</th><th>Depoimento</th></tr></thead><tbody>
          ${linhasC.map(({ c, total, ult, ativos, q }) => `<tr class="crm-linha" data-abrir-c="${esc(c.id)}"><td><b>${esc(c.empresa || c.nome)}</b><small>${esc([c.nome, [c.cidade, c.uf].filter(Boolean).join('/')].filter(Boolean).join(' · '))}</small></td><td class="n">${n(q)}${ativos ? `<small>${ativos} em andamento</small>` : ''}</td><td>${ult ? `${esc(ult.nome)}<small>${STATUS_PROJ[ult.status] || ''}</small>` : '–'}</td><td class="n"><b>${brlC(total)}</b></td><td class="n">${c.nps ?? '–'}</td><td>${c.depoimento ? `<span class="tag ${c.depoimento === 'recebido' ? 'ok' : 'alerta'}">${DEPOIMENTOS[c.depoimento]}</span>` : '<small class="card-s">–</small>'}</td></tr>`).join('')}
          </tbody></table></div></div>
        <div class="card">${cardH('Entregas em andamento', 'Pela data de entrega', '', 'calendario')}
          <div class="lst">${entregas.map(({ c, p }) => `<div class="lst-i crm-linha" data-abrir-c="${esc(c.id)}"><div>${esc(p.nome)}<small>${esc(c.empresa || c.nome)} · ${SERVICOS[p.servico] || ''}</small></div><div class="r">${p.entrega ? prazoTarefa({ data: p.entrega }) : '<small>sem data</small>'}</div></div>`).join('') || '<div class="lst-i"><div><small>Nenhum projeto em andamento.</small></div></div>'}</div></div>
      </div>`;
  }

  // ---------- Ajustes ----------
  function abaAjustes() {
    const cfg = config();
    return `<div class="grid g-2">
      <div class="card">${cardH('Metas e regras', 'Usadas no Painel e na Visão geral', '', 'alvo')}
        <form id="crm-cfg" class="crm-g2">
          <label class="crm-f"><span>Conversas fora do círculo por mês</span><input class="inp" name="metaNorte" type="number" min="0" max="100" value="${cfg.metaNorte}"></label>
          <label class="crm-f"><span>Meta de faturamento por mês (R$)</span><input class="inp" name="metaFaturamento" inputmode="decimal" value="${cfg.metaFaturamento || ''}" placeholder="ex.: 30.000"></label>
          <label class="crm-f"><span>Oportunidade parada depois de (dias)</span><input class="inp" name="diasParado" type="number" min="3" max="60" value="${cfg.diasParado || 10}"></label>
          <div></div>
          ${ABERTAS.map((k) => `<label class="crm-f"><span>Probabilidade em ${NOME_ETAPA[k]} (%)</span><input class="inp" name="prob_${k}" type="number" min="0" max="100" value="${cfg.prob[k]}"></label>`).join('')}
          <div class="crm-rod" style="grid-column:1/-1"><button class="btn dark" type="submit">Salvar ajustes</button></div>
        </form>
        <div class="card-s" style="margin-top:8px">Comece com os padrões e ajuste depois de uns 10 fechamentos, olhando a sua taxa real em cada etapa.</div>
      </div>
      <div class="card">${cardH('Como usar o CRM', 'O combinado que mantém os números confiáveis', '', 'check')}
        <ul class="crm-regras">
          <li><b>Toda oportunidade aberta tem um próximo passo com data.</b> O CRM sugere um a cada mudança de etapa; ajuste à vontade.</li>
          <li><b>Lead do site respondido no mesmo dia.</b> Ele já chega com a tarefa "Responder o lead no WhatsApp" para hoje.</li>
          <li><b>A etapa muda quando o cliente faz algo</b>, não quando você faz: aceitou a reunião, recebeu a proposta, pediu ajuste.</li>
          <li><b>Valor e previsão de fechamento em toda oportunidade</b> a partir de Em conversa. É o que faz a previsão funcionar.</li>
          <li><b>Perdeu? Marque o motivo.</b> Em 3 meses você sabe se o problema é preço, momento ou lead errado.</li>
          <li><b>Depois de cada entrega:</b> nota de 0 a 10, depoimento e pedido de indicação.</li>
        </ul>
        <div class="crm-sec">Etapas e quando mudar</div>
        <div class="lst">${ETAPAS.map(([k, v]) => `<div class="lst-i"><div><b>${v}</b><small>${esc(CRITERIO[k])}</small></div>${ABERTAS.includes(k) ? `<div class="r"><small>${cfg.prob[k]}%</small></div>` : ''}</div>`).join('')}</div>
      </div>
    </div>
    <div class="card mt">${cardH('Importar e exportar', '', '', 'envio')}
      <div class="acoes"><label class="btn" title="Netlify > Forms > contato > Download as CSV">Importar leads antigos (CSV do Netlify)<input type="file" id="crm-csv" accept=".csv,text/csv" hidden></label><button class="btn" type="button" id="crm-exportar">Exportar todos os contatos (CSV)</button></div>
    </div>`;
  }

  // ---------- cadastro (gaveta) ----------
  function campo(nome, rot, valor, attrs) { return `<label class="crm-f"><span>${rot}</span><input class="inp" name="${nome}" value="${esc(valor ?? '')}" ${attrs || ''}></label>`; }
  function escolha(nome, rot, obj, valor, vazio) { return `<label class="crm-f"><span>${rot}</span><select class="sel" name="${nome}">${vazio !== false ? `<option value="">${vazio || 'Escolha'}</option>` : ''}${Object.entries(obj).map(([k, v]) => `<option value="${k}" ${String(valor ?? '') === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`; }
  function linhaProjeto(p) {
    return `<div class="crm-proj" data-proj="${esc(p.id || '')}">
      <input class="inp" name="p_nome" placeholder="Nome do projeto" value="${esc(p.nome || '')}">
      <select class="sel" name="p_servico">${Object.entries(SERVICOS).map(([k, v]) => `<option value="${k}" ${p.servico === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>
      <input class="inp" name="p_valor" placeholder="Valor" value="${p.valor ?? ''}">
      <input class="inp" type="date" name="p_inicio" value="${esc(p.inicio || '')}" title="Início">
      <input class="inp" type="date" name="p_entrega" value="${esc(p.entrega || '')}" title="Entrega">
      <select class="sel" name="p_status">${Object.entries(STATUS_PROJ).map(([k, v]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <button type="button" class="btn-s" data-tirar aria-label="Remover projeto">×</button>
    </div>`;
  }
  function linhaTarefa(t) {
    return `<div class="crm-tlin ${t.feita ? 'feita' : ''}" data-tar="${esc(t.id || '')}" data-feitaem="${t.feitaEm || ''}">
      <label class="crm-chk"><input type="checkbox" name="t_feita" ${t.feita ? 'checked' : ''} aria-label="Feita"><span></span></label>
      <input class="inp" name="t_titulo" placeholder="O que fazer" value="${esc(t.titulo || '')}">
      <select class="sel" name="t_tipo">${Object.entries(TIPOS_TAREFA).map(([k, v]) => `<option value="${k}" ${t.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <input class="inp" type="date" name="t_data" value="${esc(t.data || '')}">
      <button type="button" class="btn-s" data-tirar aria-label="Remover tarefa">×</button>
    </div>`;
  }
  function gaveta() {
    if (!ESTADO.aberto) return '';
    const novo = ESTADO.aberto === 'novo';
    const c = novo ? { etapa: 'novo', servicos: [], projetos: [], notas: [], tarefas: [{ titulo: 'Primeiro contato', tipo: 'whatsapp', data: hojeYmd() }], tags: [] } : contatos().find((x) => x.id === ESTADO.aberto);
    if (!c) return '';
    const fone = String(c.whatsapp || '').replace(/\D/g, '');
    const wa = fone ? `https://wa.me/${fone.length <= 11 ? `55${fone}` : fone}` : '';
    const sc = score(c);
    const tarefas = [...(c.tarefas || [])].sort((a, b) => Number(a.feita) - Number(b.feita) || String(a.data || '9999').localeCompare(String(b.data || '9999')));
    return `<div class="crm-fundo" data-fechar-c></div>
    <aside class="crm-gaveta" role="dialog" aria-label="Contato">
      <div class="crm-g-h"><div><div class="card-t" style="font-size:20px">${novo ? 'Novo contato' : esc(c.empresa || c.nome)}</div>
        ${novo ? '' : `<div class="card-s">${c.entrada === 'formulario' ? 'Veio pelo formulário do site' : c.entrada === 'importado' ? 'Importado do Netlify' : 'Cadastrado à mão'} em ${dataCurta(c.criadoEm)} · ${NOME_ETAPA[c.etapa]}${aberta(c) && valorDe(c) ? ` · ${brlC(valorDe(c))} a ${probDe(c)}%` : ''} ${chipTemp(c)}</div>`}</div>
        <div class="acoes">${wa ? `<a class="btn" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${c.email ? `<a class="btn" href="mailto:${esc(c.email)}">E-mail</a>` : ''}<button type="button" class="btn" data-fechar-c>Fechar</button></div></div>
      ${ESTADO.msg ? `<div class="callout" style="margin-bottom:12px">${esc(ESTADO.msg)}</div>` : ''}
      <form id="crm-form" class="crm-form">
        <div class="crm-sec">Etapa</div>
        <div class="crm-etapas">${ETAPAS.map(([k, v]) => `<label class="crm-et-op" title="${esc(CRITERIO[k])}"><input type="radio" name="etapa" value="${k}" ${c.etapa === k ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>
        <div class="crm-sec">Próximos passos</div>
        <div id="crm-tars">${tarefas.map(linhaTarefa).join('')}</div>
        <button type="button" class="btn" id="crm-add-tar">+ Tarefa</button>
        <div class="crm-sec">Contato</div>
        <div class="crm-g2">${campo('nome', 'Nome', c.nome)}${campo('empresa', 'Empresa', c.empresa)}${campo('cargo', 'Cargo', c.cargo)}${campo('segmento', 'Segmento', c.segmento)}${campo('email', 'E-mail', c.email, 'type="email"')}${campo('whatsapp', 'WhatsApp', c.whatsapp)}${campo('cidade', 'Cidade', c.cidade)}${campo('uf', 'UF', c.uf, 'maxlength="2"')}${campo('site', 'Site ou Instagram', c.site)}${escolha('porte', 'Porte', PORTES, c.porte)}</div>
        <div class="crm-sec">Origem</div>
        <div class="crm-g2">${campo('comoConheceu', 'Como me conheceu', c.comoConheceu)}${escolha('canal', 'Canal', CANAIS, c.canal, 'Não informado')}${escolha('circulo', 'Círculo', { fora: 'Fora do meu círculo próximo', proximo: 'Do meu círculo próximo' }, c.circulo, 'Marcar depois')}${campo('indicadoPor', 'Indicado por', c.indicadoPor, 'placeholder="Nome de quem indicou"')}${campo('tags', 'Tags', (c.tags || []).join(', '), 'placeholder="separadas por vírgula"')}</div>
        ${c.origemTecnica || c.paginaEntrada || c.ultimoArtigo ? `<div class="card-s crm-tec">${[c.origemTecnica, c.paginaEntrada ? `entrou por ${c.paginaEntrada}` : '', c.ultimoArtigo ? `último artigo lido: ${c.ultimoArtigo.titulo}` : ''].filter(Boolean).map(esc).join(' · ')}</div>` : ''}
        <div class="crm-sec">Qualificação ${i('crm_score')} ${sc !== null ? `<span class="crm-score">${sc}/100 ${chipTemp(c)}</span>` : ''}</div>
        <div class="crm-g2">${escolha('fit', 'Fit com o meu trabalho', FITS, c.fit)}${escolha('orcamento', 'Verba', ORCAMENTOS, c.orcamento)}${escolha('decisor', 'Decisão', DECISORES, c.decisor)}${escolha('necessidade', 'Necessidade', NECESSIDADES, c.necessidade)}${escolha('urgencia', 'Prazo', URGENCIAS, c.urgencia)}</div>
        <div class="crm-sec">Oportunidade</div>
        <div class="crm-servs">${Object.entries(SERVICOS).map(([k, v]) => `<label class="opt-s"><input type="checkbox" name="servicos" value="${k}" ${(c.servicos || []).includes(k) ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>
        <div class="crm-g2">${campo('momento', 'Momento da marca', c.momento)}${campo('valorEstimado', 'Valor estimado (R$)', c.valorEstimado, 'inputmode="decimal"')}${campo('previsaoFechamento', 'Previsão de fechamento', c.previsaoFechamento, 'type="date"')}${campo('probabilidade', 'Probabilidade (%)', c.probabilidade, `type="number" min="0" max="100" placeholder="padrão da etapa: ${config().prob[c.etapa] ?? '–'}%"`)}</div>
        <div class="crm-sub">Proposta</div>
        <div class="crm-g2">${campo('valorProposta', 'Valor da proposta (R$)', c.valorProposta, 'inputmode="decimal"')}${campo('dataProposta', 'Enviada em', c.dataProposta, 'type="date"')}${campo('validadeProposta', 'Válida até', c.validadeProposta, 'type="date"')}${campo('linkProposta', 'Link do arquivo', c.linkProposta, 'placeholder="Drive, Canva, PDF..."')}</div>
        ${c.linkProposta ? `<a class="lnk" href="${esc(c.linkProposta)}" target="_blank" rel="noopener noreferrer">Abrir a proposta</a>` : ''}
        <div class="crm-sub">Resultado</div>
        <div class="crm-g2">${campo('valorFechado', 'Valor fechado (R$)', c.valorFechado, 'inputmode="decimal"')}${campo('dataFechamento', 'Fechado em', c.dataFechamento, 'type="date"')}${escolha('motivoPerda', 'Motivo de perda', MOTIVOS, c.motivoPerda, 'Nenhum')}${campo('motivoObs', 'Detalhe da perda', c.motivoObs)}</div>
        ${c.mensagem ? `<div class="callout crm-msg"><b>Mensagem do formulário</b>${esc(c.mensagem)}</div>` : ''}
        <div class="crm-sec">Cliente</div>
        <label class="opt-s"><input type="checkbox" name="cliente" ${c.cliente ? 'checked' : ''}><span>É cliente</span></label>
        <div class="crm-g2" style="margin-top:10px">${escolha('nps', 'Nota do cliente (0 a 10)', Object.fromEntries(Array.from({ length: 11 }, (_, k) => [String(10 - k), String(10 - k)])), c.nps === null || c.nps === undefined ? '' : String(c.nps), 'Sem nota')}${escolha('depoimento', 'Depoimento', DEPOIMENTOS, c.depoimento, 'Não pedido')}${campo('depoimentoLink', 'Link do depoimento', c.depoimentoLink)}${campo('pediuIndicacao', 'Pediu indicação em', c.pediuIndicacao, 'type="date"')}</div>
        <div class="crm-sub">Projetos</div>
        <div id="crm-projs">${(c.projetos || []).map(linhaProjeto).join('')}</div>
        <button type="button" class="btn" id="crm-add-proj">+ Projeto</button>
        <div class="crm-rod"><button class="btn dark" type="submit" ${ESTADO.salvando ? 'disabled' : ''}>Salvar</button>${novo ? '' : '<button type="button" class="btn" id="crm-apagar">Excluir contato</button>'}</div>
      </form>
      ${novo ? '' : `<div class="crm-sec">Histórico</div>
      <form id="crm-nota" class="crm-nota"><select class="sel" name="tipo">${Object.entries(TIPOS_ATIV).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><textarea class="inp" name="texto" rows="2" placeholder="O que conversaram, objeções, combinados..."></textarea><button class="btn dark" type="submit">Registrar</button></form>
      <div class="lst">${(c.notas || []).map((x) => `<div class="lst-i ${x.auto ? 'crm-auto' : ''}"><div>${x.tipo && x.tipo !== 'nota' ? `<span class="chip-k">${TIPOS_ATIV[x.tipo] || TIPOS_TAREFA[x.tipo] || x.tipo}</span> ` : ''}${esc(x.texto)}<small>${new Date(x.ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small></div>${x.auto ? '' : `<button type="button" class="lnk" data-apagar-nota="${x.ts}">apagar</button>`}</div>`).join('') || '<div class="lst-i"><div><small>Sem registros.</small></div></div>'}</div>`}
    </aside>`;
  }
  function lerForm(f) {
    const fd = new FormData(f);
    const d = {};
    for (const k of ['etapa', 'nome', 'empresa', 'cargo', 'segmento', 'email', 'whatsapp', 'cidade', 'uf', 'site', 'porte', 'comoConheceu', 'canal', 'circulo', 'indicadoPor', 'tags', 'fit', 'orcamento', 'decisor', 'necessidade', 'urgencia', 'momento', 'valorEstimado', 'previsaoFechamento', 'probabilidade', 'valorProposta', 'dataProposta', 'validadeProposta', 'linkProposta', 'valorFechado', 'dataFechamento', 'motivoPerda', 'motivoObs', 'nps', 'depoimento', 'depoimentoLink', 'pediuIndicacao']) d[k] = fd.get(k) ?? '';
    d.servicos = fd.getAll('servicos');
    d.cliente = fd.get('cliente') === 'on';
    d.projetos = [...f.querySelectorAll('.crm-proj')].map((el) => ({ id: el.dataset.proj, nome: el.querySelector('[name=p_nome]').value, servico: el.querySelector('[name=p_servico]').value, valor: el.querySelector('[name=p_valor]').value, inicio: el.querySelector('[name=p_inicio]').value, entrega: el.querySelector('[name=p_entrega]').value, status: el.querySelector('[name=p_status]').value }));
    d.tarefas = [...f.querySelectorAll('.crm-tlin')].map((el) => ({ id: el.dataset.tar, titulo: el.querySelector('[name=t_titulo]').value, tipo: el.querySelector('[name=t_tipo]').value, data: el.querySelector('[name=t_data]').value, feita: el.querySelector('[name=t_feita]').checked, feitaEm: Number(el.dataset.feitaem) || undefined }));
    return d;
  }

  // ---------- CSV ----------
  function exportarCsv() {
    const cols = [['criadoEm', 'Entrada'], ['nome', 'Nome'], ['empresa', 'Empresa'], ['cargo', 'Cargo'], ['email', 'E-mail'], ['whatsapp', 'WhatsApp'], ['cidade', 'Cidade'], ['uf', 'UF'], ['segmento', 'Segmento'], ['etapa', 'Etapa'], ['canal', 'Canal'], ['circulo', 'Círculo'], ['comoConheceu', 'Como conheceu'], ['indicadoPor', 'Indicado por'], ['servicos', 'Serviços'], ['momento', 'Momento'], ['score', 'Qualificação'], ['valorEstimado', 'Valor estimado'], ['valorProposta', 'Valor proposta'], ['previsaoFechamento', 'Previsão'], ['valorFechado', 'Valor fechado'], ['dataFechamento', 'Fechamento'], ['motivoPerda', 'Motivo de perda'], ['nps', 'NPS'], ['tags', 'Tags']];
    const q = (v) => `"${String(Array.isArray(v) ? v.join(', ') : v ?? '').replace(/"/g, '""')}"`;
    const val = (c, k) => (k === 'etapa' ? NOME_ETAPA[c.etapa] : k === 'canal' ? CANAIS[c.canal] || '' : k === 'score' ? score(c) ?? '' : k === 'motivoPerda' ? MOTIVOS[c.motivoPerda] || '' : c[k]);
    const csv = [cols.map((c) => q(c[1])).join(';'), ...contatos().map((c) => cols.map(([k]) => q(val(c, k))).join(';'))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `crm-contatos-${hojeYmd()}.csv`;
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
  const ABAS = [['painel', 'Painel'], ['funil', 'Funil'], ['lista', 'Oportunidades'], ['tarefas', 'Tarefas'], ['clientes', 'Clientes'], ['ajustes', 'Ajustes']];
  P.VIEWS.crm = {
    nome: 'CRM', ico: 'funil', sub: 'Contatos, oportunidades, tarefas e clientes, do primeiro contato ao projeto entregue.',
    html() {
      const r = resumo();
      const nTar = r.atrasadas.length + r.hoje.length;
      const corpo = { funil: () => `<div class="card">${abaFunil()}</div>`, lista: () => `<div class="card">${abaLista()}</div>`, tarefas: () => `<div class="card">${abaTarefas()}</div>`, clientes: abaClientes, ajustes: abaAjustes }[ESTADO.aba] || abaPainel;
      return `
      ${real() ? '' : `<div class="callout" style="margin-bottom:16px">${tagExemplo} Contatos de exemplo para ver a tela. No painel publicado aparecem os seus.</div>`}
      ${ESTADO.msg && !ESTADO.aberto ? `<div class="callout" style="margin-bottom:16px">${esc(ESTADO.msg)}</div>` : ''}
      <div class="crm-topo">
        <div class="subnav crm-abas" role="tablist">${ABAS.map(([k, t]) => `<button type="button" role="tab" data-crm-aba="${k}" aria-selected="${ESTADO.aba === k}">${t}${k === 'tarefas' && nTar ? ` <span class="crm-bolha">${nTar}</span>` : ''}</button>`).join('')}</div>
        <button class="btn dark" type="button" id="crm-novo">+ Novo contato</button>
      </div>
      ${corpo()}
      ${gaveta()}`;
    },
  };

  P.aoRenderizar((k) => {
    if (k !== 'crm') { document.body.classList.remove('sem-rolagem'); return; }
    const v = $('#view');
    const abrir = (id) => { ESTADO.aberto = id; ESTADO.msg = ''; P.redesenhar(); };
    v.querySelectorAll('[data-abrir-c]').forEach((el) => {
      el.addEventListener('click', (e) => { const alvo = e.target.closest('button,a,.i,input,label'); if (alvo && alvo !== el && !alvo.hasAttribute('data-abrir-c')) return; e.stopPropagation(); abrir(el.dataset.abrirC); });
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === el) abrir(el.dataset.abrirC); });
    });
    v.querySelectorAll('[data-mover]').forEach((b) => b.addEventListener('click', async (e) => { e.stopPropagation(); b.disabled = true; await api('salvar', { id: b.dataset.mover, etapa: b.dataset.para }); P.redesenhar(); }));
    v.querySelectorAll('[data-crm-aba]').forEach((b) => b.addEventListener('click', () => { ESTADO.aba = b.dataset.crmAba; ESTADO.msg = ''; if (b.dataset.crmEtapa) ESTADO.etapa = b.dataset.crmEtapa; P.redesenhar(); }));
    v.querySelectorAll('[data-crm-ord]').forEach((th) => th.addEventListener('click', () => { ESTADO.ord = th.dataset.crmOrd; P.redesenhar(); }));
    const busca = $('#crm-busca');
    if (busca) busca.addEventListener('input', () => { ESTADO.busca = busca.value; clearTimeout(busca._t); busca._t = setTimeout(() => { P.redesenhar(); const b2 = $('#crm-busca'); if (b2) { b2.focus(); b2.setSelectionRange(b2.value.length, b2.value.length); } }, 250); });
    [['#crm-f-etapa', 'etapa'], ['#crm-f-canal', 'canal'], ['#crm-f-circulo', 'circulo'], ['#crm-f-temp', 'temp']].forEach(([sel, kk]) => { const el = $(sel); if (el) el.addEventListener('change', () => { ESTADO[kk] = el.value; P.redesenhar(); }); });
    $('#crm-novo').addEventListener('click', () => abrir('novo'));
    const ex = $('#crm-exportar'); if (ex) ex.addEventListener('click', exportarCsv);
    const csv = $('#crm-csv'); if (csv) csv.addEventListener('change', (e) => { const f = e.target.files[0]; if (f) importarCsv(f); });
    const par = (s) => s.split('|');
    v.querySelectorAll('[data-tar-feita]').forEach((cb) => cb.addEventListener('change', async () => { const [id, tid] = par(cb.dataset.tarFeita); await api('tarefa', { id, acao: 'feita', tarefa: { id: tid } }); P.redesenhar(); }));
    v.querySelectorAll('[data-tar-adiar]').forEach((b) => b.addEventListener('click', async () => { const [id, tid] = par(b.dataset.tarAdiar); await api('tarefa', { id, acao: 'adiar', tarefa: { id: tid, dias: 1 } }); P.redesenhar(); }));
    v.querySelectorAll('[data-tar-apagar]').forEach((b) => b.addEventListener('click', async () => { const [id, tid] = par(b.dataset.tarApagar); await api('tarefa', { id, acao: 'apagar', tarefa: { id: tid } }); P.redesenhar(); }));
    const tn = $('#tar-nova');
    if (tn) tn.addEventListener('submit', async (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(tn)); await api('tarefa', { id: d.contato, acao: 'nova', tarefa: { titulo: d.titulo, tipo: d.tipo, data: d.data } }); P.redesenhar(); });
    const cfg = $('#crm-cfg');
    if (cfg) cfg.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(cfg));
      const prob = Object.fromEntries(ABERTAS.map((kk) => [kk, d[`prob_${kk}`]]));
      const j = await api('config', { metaNorte: d.metaNorte, metaFaturamento: d.metaFaturamento, diasParado: d.diasParado, prob });
      if (j) ESTADO.msg = 'Ajustes salvos.';
      P.redesenhar();
    });
    v.querySelectorAll('[data-fechar-c]').forEach((b) => b.addEventListener('click', () => { ESTADO.aberto = null; ESTADO.msg = ''; P.redesenhar(); }));
    const f = $('#crm-form');
    if (f) {
      const ligarTirar = () => f.querySelectorAll('[data-tirar]').forEach((b) => { b.onclick = () => b.closest('.crm-proj, .crm-tlin').remove(); });
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const d = lerForm(f);
        if (ESTADO.aberto !== 'novo') d.id = ESTADO.aberto;
        const j = await api('salvar', d);
        if (j) { ESTADO.aberto = j.id || null; ESTADO.msg = 'Salvo.'; }
        P.redesenhar();
      });
      $('#crm-add-proj').addEventListener('click', () => { $('#crm-projs').insertAdjacentHTML('beforeend', linhaProjeto({ status: 'andamento', servico: 'estrategia', inicio: hojeYmd() })); ligarTirar(); });
      $('#crm-add-tar').addEventListener('click', () => { $('#crm-tars').insertAdjacentHTML('beforeend', linhaTarefa({ tipo: 'followup', data: maisDias(2) })); ligarTirar(); const ult = f.querySelector('.crm-tlin:last-child [name=t_titulo]'); if (ult) ult.focus(); });
      ligarTirar();
      const ap = $('#crm-apagar');
      if (ap) ap.addEventListener('click', async () => {
        if (ap.dataset.certeza !== '1') { ap.dataset.certeza = '1'; ap.textContent = 'Clique de novo para excluir de vez'; return; }
        const j = await api('remover', { id: ESTADO.aberto });
        if (j) ESTADO.aberto = null;
        P.redesenhar();
      });
    }
    const nota = $('#crm-nota');
    if (nota) nota.addEventListener('submit', async (e) => { e.preventDefault(); await api('nota', { id: ESTADO.aberto, texto: nota.texto.value, tipo: nota.tipo.value }); P.redesenhar(); });
    v.querySelectorAll('[data-apagar-nota]').forEach((b) => b.addEventListener('click', async () => { await api('apagar-nota', { id: ESTADO.aberto, ts: Number(b.dataset.apagarNota) }); P.redesenhar(); }));
    document.body.classList.toggle('sem-rolagem', Boolean($('.crm-gaveta')));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ESTADO.aberto) { ESTADO.aberto = null; ESTADO.msg = ''; P.redesenhar(); } });
})();
