// CRM do painel /metricas: leads do formulário do site, contatos cadastrados à mão e clientes.
// Tudo fica no Netlify Blobs (loja "painel-crm"), só acessível com a sessão do painel.
// Os leads do formulário entram sozinhos pela função submission-created.
import { getStore } from '@netlify/blobs';

const loja = () => getStore({ name: 'painel-crm', consistency: 'strong' });

// funil de vendas: a posição define a ordem e a "etapa mais longe" que o contato já chegou
export const ETAPAS = ['novo', 'conversa', 'reuniao', 'proposta', 'negociacao', 'fechado'];
export const ETAPA_PERDIDO = 'perdido';
const ETAPAS_VALIDAS = [...ETAPAS, ETAPA_PERDIDO];
const SERVICOS = ['diagnostico', 'estrategia', 'identidade', 'experiencias', 'nao-sei', 'outro'];
const PORTES = ['', 'mei', 'pequena', 'media', 'grande'];
const FITS = ['', 'alto', 'medio', 'baixo'];
const CIRCULOS = ['', 'fora', 'proximo'];
export const CANAIS = ['google', 'ia', 'instagram', 'linkedin', 'blog', 'indicacao', 'evento', 'truckpag', 'outro'];
const STATUS_PROJETO = ['andamento', 'entregue', 'pausado'];
const MOTIVOS = ['', 'preco', 'momento', 'escopo', 'concorrente', 'sem-resposta', 'sem-fit', 'outro'];
const ORCAMENTOS = ['', 'sim', 'talvez', 'nao'];
const DECISORES = ['', 'sim', 'nao'];
const NECESSIDADES = ['', 'clara', 'vaga'];
const URGENCIAS = ['', '30', '90', 'mais'];
const DEPOIMENTOS = ['', 'pedido', 'recebido'];
export const TIPOS_TAREFA = ['whatsapp', 'ligacao', 'email', 'reuniao', 'proposta', 'followup', 'outro'];
const TIPOS_ATIVIDADE = ['nota', 'whatsapp', 'ligacao', 'email', 'reuniao'];
const DE_CONTATO = ['whatsapp', 'ligacao', 'email', 'reuniao'];
export const PROB_PADRAO = { novo: 5, conversa: 15, reuniao: 30, proposta: 50, negociacao: 70 };

// ---------- classificação de "Como você me conheceu?" ----------
const REGRAS_CANAL = [
  ['ia', /chat\s?gpt|\bgpt\b|perplexity|gemini|claude|copilot|\bia\b|intelig[eê]ncia artificial|\bai\b|llm/i],
  ['google', /google|pesquis|busca|buscador|search|bing|site de busca/i],
  ['linkedin', /linked\s?in|newsletter|al[eé]m do logo/i],
  ['instagram', /insta|reels|\big\b|stories/i],
  ['blog', /\bblog\b|artigo|article|post do site/i],
  ['evento', /evento|palestra|feira|congresso|workshop|curso|aula|semin[aá]rio|talk|event|conference/i],
  ['truckpag', /truck\s?pag/i],
  ['indicacao', /indica|amig|recomend|refer|cliente|s[oó]cio|parceir|colega|conhecid|me falou|falaram|friend|colleague|word of mouth|boca a boca/i],
];
export function classificarCanal(texto) {
  const t = String(texto || '').trim();
  if (!t) return '';
  for (const [canal, re] of REGRAS_CANAL) if (re.test(t)) return canal;
  return 'outro';
}

// ---------- limpeza dos campos ----------
const txt = (v, max = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const txtLongo = (v, max = 4000) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
const umDe = (v, lista, padrao = '') => (lista.includes(v) ? v : padrao);
const dataOk = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
export function valor(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null;
  let s = String(v).replace(/[^\d,.-]/g, '');
  if (!s) return null;
  // "12.500,00" (BR) ou "12500.00"
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}
const telefone = (v) => txt(v, 40);
const email = (v) => { const e = txt(v, 120).toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ''; };
const lista = (v) => (Array.isArray(v) ? v : String(v || '').split(/[,;]/)).map((x) => String(x).trim().toLowerCase()).filter(Boolean);
const novoId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const NOME_ETAPA = { novo: 'Novo', conversa: 'Em conversa', reuniao: 'Reunião', proposta: 'Proposta', negociacao: 'Negociação', fechado: 'Fechado', perdido: 'Perdido' };

// ---------- leitura e gravação ----------
async function lerTudo() {
  const [contatos, config] = await Promise.all([loja().get('contatos', { type: 'json' }), loja().get('config', { type: 'json' })]);
  const cfg = { metaNorte: 2, metaFaturamento: 0, diasParado: 10, ...(config || {}) };
  cfg.prob = { ...PROB_PADRAO, ...((config && config.prob) || {}) };
  const lista = contatos || {};
  for (const c of Object.values(lista)) normalizar(c);
  return { contatos: lista, config: cfg };
}
const gravar = (contatos) => loja().setJSON('contatos', contatos);

export async function dadosCrm() {
  const { contatos, config } = await lerTudo();
  const listaC = Object.values(contatos).sort((a, b) => (b.criadoTs || 0) - (a.criadoTs || 0));
  return { contatos: listaC, config, etapas: ETAPAS, canais: CANAIS, tiposTarefa: TIPOS_TAREFA };
}

// versões antigas guardavam um "próximo passo" solto: vira tarefa
function normalizar(c) {
  if (!Array.isArray(c.tarefas)) c.tarefas = [];
  if (c.proximoPasso && !c.tarefas.length) c.tarefas.push({ id: novoId(), titulo: c.proximoPasso, tipo: 'followup', data: c.proximoData || '', feita: false });
  delete c.proximoPasso; delete c.proximoData;
  if (!Array.isArray(c.notas)) c.notas = [];
  if (!Array.isArray(c.tags)) c.tags = [];
  return c;
}
const somaDias = (n) => { const d = new Date(`${hojeSP()}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const tarefa = (titulo, tipo, dias) => ({ id: novoId(), titulo, tipo, data: somaDias(dias), feita: false, auto: true });
function limparTarefa(t) {
  return { id: txt(t.id, 30) || novoId(), titulo: txt(t.titulo, 160), tipo: umDe(t.tipo, TIPOS_TAREFA, 'followup'), data: dataOk(t.data), feita: Boolean(t.feita), feitaEm: t.feita ? Number(t.feitaEm) || Date.now() : undefined, auto: t.auto ? true : undefined };
}
function marcarResposta(c, ts) { if (!c.primeiraResposta) c.primeiraResposta = ts || Date.now(); }

// aplica os campos editáveis (o que não vier fica como estava)
function aplicar(c, d) {
  const set = (k, v) => { if (d[k] !== undefined) c[k] = v(d[k]); };
  set('nome', (v) => txt(v, 120));
  set('empresa', (v) => txt(v, 120));
  set('cargo', (v) => txt(v, 80));
  set('email', email);
  set('whatsapp', telefone);
  set('cidade', (v) => txt(v, 80));
  set('uf', (v) => txt(v, 2).toUpperCase());
  set('segmento', (v) => txt(v, 80));
  set('porte', (v) => umDe(v, PORTES));
  set('site', (v) => txt(v, 160));
  set('servicos', (v) => lista(v).filter((s) => SERVICOS.includes(s)));
  set('momento', (v) => txt(v, 120));
  set('mensagem', (v) => txtLongo(v, 2000));
  set('comoConheceu', (v) => txt(v, 200));
  set('canal', (v) => umDe(v, CANAIS));
  set('circulo', (v) => umDe(v, CIRCULOS));
  set('fit', (v) => umDe(v, FITS));
  set('valorProposta', valor);
  set('valorFechado', valor);
  set('dataProposta', dataOk);
  set('dataFechamento', dataOk);
  set('motivoPerda', (v) => umDe(v, MOTIVOS));
  set('motivoObs', (v) => txt(v, 200));
  set('proximoPasso', (v) => txt(v, 200));
  set('proximoData', dataOk);
  set('cliente', (v) => Boolean(v));
  set('valorEstimado', valor);
  set('validadeProposta', dataOk);
  set('linkProposta', (v) => { const u = txt(v, 300); return /^https?:\/\//i.test(u) || !u ? u : `https://${u}`; });
  set('previsaoFechamento', dataOk);
  set('probabilidade', (v) => { if (v === '' || v === null) return null; const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null; });
  set('orcamento', (v) => umDe(v, ORCAMENTOS));
  set('decisor', (v) => umDe(v, DECISORES));
  set('necessidade', (v) => umDe(v, NECESSIDADES));
  set('urgencia', (v) => umDe(v, URGENCIAS));
  set('indicadoPor', (v) => txt(v, 120));
  set('nps', (v) => { if (v === '' || v === null) return null; const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(10, n)) : null; });
  set('depoimento', (v) => umDe(v, DEPOIMENTOS));
  set('depoimentoLink', (v) => txt(v, 300));
  set('pediuIndicacao', dataOk);
  set('tags', (v) => [...new Set((Array.isArray(v) ? v : String(v || '').split(',')).map((x) => txt(x, 30).toLowerCase()).filter(Boolean))].slice(0, 12));
  if (d.tarefas !== undefined) {
    const antes = Object.fromEntries((c.tarefas || []).map((t) => [t.id, t]));
    c.tarefas = (Array.isArray(d.tarefas) ? d.tarefas : []).slice(0, 80).map((t) => {
      const l = limparTarefa(t);
      if (l.feita && antes[l.id] && antes[l.id].feitaEm) l.feitaEm = antes[l.id].feitaEm;
      if (l.feita && !(antes[l.id] && antes[l.id].feita) && DE_CONTATO.includes(l.tipo)) marcarResposta(c);
      return l;
    }).filter((t) => t.titulo);
  }
  set('criadoEm', (v) => dataOk(v) || c.criadoEm);
  if (d.projetos !== undefined) {
    c.projetos = (Array.isArray(d.projetos) ? d.projetos : []).slice(0, 50).map((p) => ({
      id: txt(p.id, 30) || novoId(),
      nome: txt(p.nome, 120),
      servico: umDe(p.servico, SERVICOS, 'outro'),
      inicio: dataOk(p.inicio),
      entrega: dataOk(p.entrega),
      valor: valor(p.valor),
      status: umDe(p.status, STATUS_PROJETO, 'andamento'),
    })).filter((p) => p.nome);
  }
  if (!c.canal && c.comoConheceu) c.canal = classificarCanal(c.comoConheceu);
}

function mudarEtapa(c, nova) {
  nova = umDe(nova, ETAPAS_VALIDAS, c.etapa || 'novo');
  if (nova === c.etapa) return;
  const antes = c.etapa;
  c.etapa = nova;
  c.etapaEm = Date.now();
  const idx = ETAPAS.indexOf(nova);
  if (idx > (c.etapaMax ?? 0)) c.etapaMax = idx;
  if (nova === 'fechado') {
    c.cliente = true;
    if (!c.dataFechamento) c.dataFechamento = hojeSP();
  }
  if (nova === 'proposta' && !c.dataProposta) c.dataProposta = hojeSP();
  if (antes === 'novo' && nova !== 'perdido') marcarResposta(c);
  if (antes) (c.notas = c.notas || []).unshift({ ts: Date.now(), texto: `Etapa: ${NOME_ETAPA[antes] || antes} → ${NOME_ETAPA[nova]}`, auto: true });
  // toda oportunidade aberta precisa de um próximo passo com data
  const abertas = (c.tarefas || []).filter((t) => !t.feita);
  const SUGESTAO = { conversa: ['Marcar a reunião de diagnóstico', 'whatsapp', 2], reuniao: ['Enviar a proposta', 'proposta', 3], proposta: ['Fazer follow-up da proposta', 'followup', 3], negociacao: ['Fechar os detalhes e enviar o contrato', 'followup', 2], fechado: ['Pedir depoimento e indicação', 'whatsapp', 30] };
  if (nova === 'perdido') c.tarefas = (c.tarefas || []).map((t) => (t.feita ? t : { ...t, feita: true, feitaEm: Date.now(), cancelada: true }));
  else if (SUGESTAO[nova] && (!abertas.length || nova === 'fechado')) { const [t, tp, d] = SUGESTAO[nova]; (c.tarefas = c.tarefas || []).push(tarefa(t, tp, d)); }
}

function novoContato(base) {
  const agora = Date.now();
  return { id: novoId(), criadoEm: hojeSP(), criadoTs: agora, atualizadoTs: agora, entrada: 'manual', etapa: 'novo', etapaMax: 0, etapaEm: agora, servicos: [], projetos: [], notas: [], tarefas: [], tags: [], ...base };
}

export async function salvar(d) {
  const { contatos } = await lerTudo();
  let c = d.id ? contatos[d.id] : null;
  if (d.id && !c) throw new Error('Contato não encontrado');
  if (!c) c = novoContato({ entrada: 'manual' });
  aplicar(c, d);
  if (!c.nome && !c.empresa) throw new Error('Preencha o nome ou a empresa');
  if (d.etapa) mudarEtapa(c, d.etapa);
  c.atualizadoTs = Date.now();
  contatos[c.id] = c;
  await gravar(contatos);
  return c.id;
}

export async function remover(id) {
  const { contatos } = await lerTudo();
  if (!contatos[id]) throw new Error('Contato não encontrado');
  delete contatos[id];
  await gravar(contatos);
}

export async function anotar(id, texto, tipo) {
  const { contatos } = await lerTudo();
  const c = contatos[id];
  if (!c) throw new Error('Contato não encontrado');
  texto = txtLongo(texto, 2000);
  tipo = umDe(tipo, TIPOS_ATIVIDADE, 'nota');
  if (!texto) throw new Error('Escreva o que aconteceu');
  if (DE_CONTATO.includes(tipo)) { marcarResposta(c); c.ultimoContato = Date.now(); }
  (c.notas = c.notas || []).unshift({ ts: Date.now(), texto, tipo });
  c.notas = c.notas.slice(0, 200);
  c.atualizadoTs = Date.now();
  await gravar(contatos);
}

export async function apagarNota(id, ts) {
  const { contatos } = await lerTudo();
  const c = contatos[id];
  if (!c) throw new Error('Contato não encontrado');
  c.notas = (c.notas || []).filter((x) => x.ts !== Number(ts));
  await gravar(contatos);
}

export async function acaoTarefa({ id, tarefa: t, acao }) {
  const { contatos } = await lerTudo();
  const c = contatos[id];
  if (!c) throw new Error('Contato não encontrado');
  normalizar(c);
  if (acao === 'nova') {
    const l = limparTarefa({ ...t, feita: false });
    if (!l.titulo) throw new Error('Descreva a tarefa');
    c.tarefas.push(l);
  } else {
    const x = c.tarefas.find((y) => y.id === (t && t.id));
    if (!x) throw new Error('Tarefa não encontrada');
    if (acao === 'feita') {
      x.feita = !x.feita; x.feitaEm = x.feita ? Date.now() : undefined;
      if (x.feita && DE_CONTATO.includes(x.tipo)) { marcarResposta(c); c.ultimoContato = Date.now(); c.notas.unshift({ ts: Date.now(), texto: `Feito: ${x.titulo}`, tipo: x.tipo }); }
    } else if (acao === 'adiar') {
      const d = new Date(`${x.data || hojeSP()}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + (Number(t.dias) || 1)); x.data = d.toISOString().slice(0, 10);
    } else if (acao === 'apagar') c.tarefas = c.tarefas.filter((y) => y.id !== x.id);
    else throw new Error('Ação inválida');
  }
  c.atualizadoTs = Date.now();
  await gravar(contatos);
}

export async function salvarConfig(d) {
  const { config } = await lerTudo();
  const meta = Math.round(Number(d.metaNorte));
  if (d.metaNorte !== undefined && Number.isFinite(meta) && meta >= 0 && meta <= 100) config.metaNorte = meta;
  if (d.metaFaturamento !== undefined) { const v = valor(d.metaFaturamento); config.metaFaturamento = v || 0; }
  if (d.diasParado !== undefined) { const n = Math.round(Number(d.diasParado)); if (n >= 3 && n <= 60) config.diasParado = n; }
  if (d.prob && typeof d.prob === 'object') {
    config.prob = { ...PROB_PADRAO, ...(config.prob || {}) };
    for (const k of Object.keys(PROB_PADRAO)) { const n = Math.round(Number(d.prob[k])); if (Number.isFinite(n) && n >= 0 && n <= 100) config.prob[k] = n; }
  }
  delete config.contatos;
  await loja().setJSON('config', config);
}

// ---------- entrada pelo formulário do site ----------
// Campos do formulário "contato": nome, empresa, email, whatsapp, segmento, momento, mensagem,
// servicos[], como_conheceu, idioma, origem_tecnica, pagina_entrada, ultimo_artigo.
function deFormulario(dados, criadoEm) {
  const d = dados || {};
  const servicos = d['servicos[]'] ?? d.servicos ?? '';
  const [artId, ...artTit] = String(d.ultimo_artigo || '').split(' | ');
  return {
    nome: d.nome, empresa: d.empresa, email: d.email, whatsapp: d.whatsapp, segmento: d.segmento,
    momento: d.momento, mensagem: d.mensagem, servicos,
    comoConheceu: d.como_conheceu,
    _extra: {
      idioma: txt(d.idioma, 4),
      origemTecnica: txt(d.origem_tecnica, 200),
      paginaEntrada: txt(d.pagina_entrada, 200),
      ultimoArtigo: artId ? { id: txt(artId, 160), titulo: txt(artTit.join(' | '), 200) } : null,
      criadoEm,
    },
  };
}

export async function registrarFormulario(payload) {
  const dados = payload && payload.data ? payload.data : {};
  const criadoIso = payload && payload.created_at ? new Date(payload.created_at) : new Date();
  const criadoEm = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(criadoIso);
  const chave = `form|${payload && payload.id ? payload.id : `${dados.email}|${criadoIso.getTime()}`}`;
  return registrarLinha(deFormulario(dados, criadoEm), chave, 'formulario', criadoIso.getTime());
}

// ---------- entrada pelo diagnóstico Nível da Marca (/niveldamarca/) ----------
// O mesmo WhatsApp não vira contato repetido: o novo resultado entra como anotação no contato que já existe.
const soFone = (v) => String(v || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
const PORTE_NIVEL = { 'Até 10': 'pequena', '11 a 50': 'pequena', '51 a 200': 'media' };
export async function registrarNivel(payload) {
  const d = payload && payload.data ? payload.data : {};
  const criado = payload && payload.created_at ? new Date(payload.created_at) : new Date();
  const ts = criado.getTime();
  const criadoEm = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(criado);
  const conversa = d.pedido === 'conversa', manual = d.pedido === 'manual';
  const chave = `nivel|${txt(d.resposta, 40) || (payload && payload.id) || ts}${conversa || manual ? `|${d.pedido}` : ''}`;
  const fone = soFone(d.whatsapp);
  if (!txt(d.nome) && !txt(d.empresa)) return { vazio: true };
  const { contatos } = await lerTudo();
  const todos = Object.values(contatos);
  if (todos.some((c) => (c.origens || []).includes(chave))) return { duplicado: true };

  const resumo = `Nível da Marca: ${txt(d.indice, 3)} de 100 (${txt(d.etapa, 40)}). ${txt(d.retrato, 80)}. Prioridades: ${txt(d.prioridades, 120)}.`;
  const nota = `${resumo}\nPontos: ${txt(d.pilares, 200)}\nInstagram: ${txt(d.instagram, 80) || 'não informado'}\nEmpresa com ${txt(d.porte, 30)} pessoas\n\n${txtLongo(d.respostas, 1500)}`;
  let c = fone.length >= 10 ? todos.find((x) => soFone(x.whatsapp) === fone) : null;
  const existente = Boolean(c);
  if (!c) {
    c = novoContato({ entrada: 'formulario', criadoEm, criadoTs: ts, idioma: 'pt', origens: [] });
    aplicar(c, {
      nome: d.nome, empresa: d.empresa, whatsapp: d.whatsapp, cargo: d.cargo, segmento: d.segmento, site: d.site,
      porte: PORTE_NIVEL[d.porte] || (d.porte ? 'grande' : ''), servicos: 'diagnostico', momento: d.momento, mensagem: resumo,
      decisor: ['Sócio ou fundador', 'CEO ou presidente', 'Diretoria'].includes(d.cargo) ? 'sim' : '',
    });
    c.origemTecnica = txt(d.origem_tecnica, 200);
    c.paginaEntrada = txt(d.pagina_entrada, 200);
    const [artId, ...artTit] = String(d.ultimo_artigo || '').split(' | ');
    c.ultimoArtigo = artId ? { id: txt(artId, 160), titulo: txt(artTit.join(' | '), 200) } : null;
    const canal = classificarCanal(c.origemTecnica);
    c.canal = ['', 'outro'].includes(canal) ? '' : canal;
    c.tarefas = [{ id: novoId(), titulo: 'Falar do Nível da Marca no WhatsApp', tipo: 'whatsapp', data: criadoEm, feita: false, auto: true }];
    contatos[c.id] = c;
  }
  c.origens = [...(c.origens || []), chave];
  c.tags = [...new Set([...(c.tags || []), 'nível da marca', ...(conversa ? ['pediu conversa'] : []), ...(manual ? ['quer o manual'] : [])])].slice(0, 12);
  c.notas = c.notas || [];
  const jaTemResultado = (conversa || manual) && c.origens.includes(chave.split('|').slice(0, 2).join('|'));
  if (!jaTemResultado) c.notas.unshift({ ts, texto: nota, auto: true });
  if (manual) c.notas.unshift({ ts: ts + 1, texto: 'Pediu pra ser avisado quando o manual sair', auto: true });
  if (conversa) {
    c.notas.unshift({ ts: ts + 1, texto: 'Pediu pra conversar sobre o resultado do Nível da Marca', auto: true });
    c.tarefas = (c.tarefas || []).filter((t) => t.feita || t.titulo !== 'Falar do Nível da Marca no WhatsApp');
    c.tarefas.push({ id: novoId(), titulo: 'Chamar no WhatsApp: pediu conversa sobre o Nível da Marca', tipo: 'whatsapp', data: criadoEm, feita: false, auto: true });
  } else if (!manual && existente && !(c.tarefas || []).some((t) => !t.feita)) {
    (c.tarefas = c.tarefas || []).push({ id: novoId(), titulo: 'Falar do Nível da Marca no WhatsApp', tipo: 'whatsapp', data: criadoEm, feita: false, auto: true });
  }
  c.atualizadoTs = Date.now();
  await gravar(contatos);
  // confere se ficou mesmo gravado antes de responder que deu certo
  const conferido = await lerTudo();
  if (!(conferido.contatos[c.id]?.origens || []).includes(chave)) throw new Error('gravação não confirmada');
  return { id: c.id, existente };
}

async function registrarLinha(base, chave, entrada, ts) {
  const { contatos } = await lerTudo();
  if (Object.values(contatos).some((c) => (c.origens || []).includes(chave))) return { duplicado: true };
  const extra = base._extra || {};
  delete base._extra;
  const mail = email(base.email);
  const existente = mail ? Object.values(contatos).find((c) => c.email === mail) : null;
  if (existente && existente.criadoEm === extra.criadoEm) {
    existente.origens = [...(existente.origens || []), chave];
    await gravar(contatos);
    return { duplicado: true };
  }
  if (existente) {
    existente.origens = [...(existente.origens || []), chave];
    (existente.notas = existente.notas || []).unshift({ ts: ts || Date.now(), texto: `Enviou o formulário do site de novo${base.mensagem ? `: "${txt(base.mensagem, 300)}"` : ''}`, auto: true });
    if (!existente.comoConheceu && base.comoConheceu) { existente.comoConheceu = txt(base.comoConheceu); existente.canal = existente.canal || classificarCanal(base.comoConheceu); }
    existente.atualizadoTs = Date.now();
    await gravar(contatos);
    return { id: existente.id, existente: true };
  }
  const c = novoContato({ entrada, criadoEm: extra.criadoEm || hojeSP(), criadoTs: ts || Date.now() });
  aplicar(c, base);
  c.canal = classificarCanal(c.comoConheceu);
  c.circulo = c.canal === 'truckpag' ? 'proximo' : '';
  c.idioma = extra.idioma || 'pt';
  c.origemTecnica = extra.origemTecnica || '';
  c.paginaEntrada = extra.paginaEntrada || '';
  c.ultimoArtigo = extra.ultimoArtigo || null;
  c.origens = [chave];
  c.indicadoPor = c.canal === 'indicacao' ? txt(c.comoConheceu, 120) : '';
  if (entrada === 'formulario') c.tarefas = [{ id: novoId(), titulo: 'Responder o lead no WhatsApp', tipo: 'whatsapp', data: extra.criadoEm || hojeSP(), feita: false, auto: true }];
  if (!c.nome && !c.empresa && !c.email) return { vazio: true };
  contatos[c.id] = c;
  await gravar(contatos);
  return { id: c.id };
}

// importação de leads antigos (CSV exportado do Netlify Forms, lido no navegador)
export async function importar(linhas) {
  let novos = 0, repetidos = 0;
  for (const l of (Array.isArray(linhas) ? linhas : []).slice(0, 500)) {
    const quando = new Date(l.created_at || l.criado || l.data || Date.now());
    const ts = Number.isFinite(quando.getTime()) ? quando.getTime() : Date.now();
    const criadoEm = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(ts));
    const chave = `csv|${String(l.email || '').toLowerCase()}|${criadoEm}`;
    const r = await registrarLinha(deFormulario(l, criadoEm), chave, 'importado', ts);
    if (r.id && !r.existente) novos += 1; else repetidos += 1;
  }
  return { novos, repetidos };
}
