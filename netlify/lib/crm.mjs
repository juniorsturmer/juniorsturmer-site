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
  return { contatos: contatos || {}, config: { metaNorte: 2, ...(config || {}) } };
}
const gravar = (contatos) => loja().setJSON('contatos', contatos);

export async function dadosCrm() {
  const { contatos, config } = await lerTudo();
  const listaC = Object.values(contatos).sort((a, b) => (b.criadoTs || 0) - (a.criadoTs || 0));
  return { contatos: listaC, config, etapas: ETAPAS, canais: CANAIS };
}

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
  if (antes) (c.notas = c.notas || []).unshift({ ts: Date.now(), texto: `Etapa: ${NOME_ETAPA[antes] || antes} → ${NOME_ETAPA[nova]}`, auto: true });
}

function novoContato(base) {
  const agora = Date.now();
  return { id: novoId(), criadoEm: hojeSP(), criadoTs: agora, atualizadoTs: agora, entrada: 'manual', etapa: 'novo', etapaMax: 0, etapaEm: agora, servicos: [], projetos: [], notas: [], ...base };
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

export async function anotar(id, texto) {
  const { contatos } = await lerTudo();
  const c = contatos[id];
  if (!c) throw new Error('Contato não encontrado');
  texto = txtLongo(texto, 2000);
  if (!texto) throw new Error('Escreva a anotação');
  (c.notas = c.notas || []).unshift({ ts: Date.now(), texto });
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

export async function salvarConfig(d) {
  const { config } = await lerTudo();
  const meta = Math.round(Number(d.metaNorte));
  if (Number.isFinite(meta) && meta >= 0 && meta <= 100) config.metaNorte = meta;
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
