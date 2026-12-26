// Propostas comerciais do painel /metricas. Só acessível com a sessão do painel.
// Netlify Blobs, loja "painel-propostas":
//   "indice"   → { itens: [resumo de cada proposta], seq: { "2026": 3 } }
//   "p/<id>"   → a proposta completa (inclusive a imagem da capa, já reduzida no navegador)
// O PDF é gerado no navegador; aqui só ficam os dados para reabrir, duplicar e baixar de novo.
import { getStore } from '@netlify/blobs';

const loja = () => getStore({ name: 'painel-propostas', consistency: 'strong' });

const SERVICOS = ['identidade', 'diagnostico', 'estrategia', 'experiencias', 'personalizada'];
const MAX_CAPA = 2_500_000; // caracteres do dataURL (cerca de 1,8 MB de imagem)

const txt = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const umDe = (v, lista, padrao) => (lista.includes(v) ? v : padrao);
const dataOk = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const hojeSP = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

async function lerIndice() {
  const i = await loja().get('indice', { type: 'json' });
  return { itens: Array.isArray(i && i.itens) ? i.itens : [], seq: (i && i.seq) || {} };
}

function limpar(d) {
  const capa = String(d.capaImg || '');
  return {
    servico: umDe(d.servico, SERVICOS, 'personalizada'),
    servicos: (Array.isArray(d.servicos) ? d.servicos : [d.servico]).filter((k, i, a) => SERVICOS.includes(k) && a.indexOf(k) === i).slice(0, 5),
    incluirSobre: d.incluirSobre !== false,
    sobreTitulo: txt(d.sobreTitulo, 140),
    sobreTexto: txt(d.sobreTexto, 1500),
    cliente: txt(d.cliente, 120),
    empresa: txt(d.empresa, 120),
    contatoId: txt(d.contatoId, 60),
    tituloCapa: txt(d.tituloCapa, 60),
    nomeServico: txt(d.nomeServico, 160),
    capaImg: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(capa) && capa.length <= MAX_CAPA ? capa : '',
    apresentacao: txt(d.apresentacao, 1500),
    itens: txt(d.itens, 3000),
    etapas: txt(d.etapas, 1500),
    observacao: txt(d.observacao, 300),
    investimento: txt(d.investimento, 60),
    pagamento: txt(d.pagamento, 200),
    prazo: txt(d.prazo, 80),
    data: dataOk(d.data) || hojeSP(),
    validade: Math.max(1, Math.min(180, Math.round(Number(d.validade)) || 15)),
    rodape: txt(d.rodape, 120),
    instagram: txt(d.instagram, 60),
  };
}

const resumo = (p) => ({
  id: p.id, numero: p.numero, servico: p.servico, servicos: p.servicos, nomeServico: p.nomeServico, cliente: p.cliente, empresa: p.empresa,
  investimento: p.investimento, data: p.data, validade: p.validade, contatoId: p.contatoId, temCapa: Boolean(p.capaImg),
  criadoTs: p.criadoTs, atualizadoTs: p.atualizadoTs,
});

export async function listar() {
  const { itens } = await lerIndice();
  return itens.sort((a, b) => (b.atualizadoTs || 0) - (a.atualizadoTs || 0));
}

export async function abrir(id) {
  const p = await loja().get(`p/${txt(id, 40)}`, { type: 'json' });
  if (!p) throw new Error('Proposta não encontrada');
  return p;
}

export async function salvar(d) {
  const indice = await lerIndice();
  const dados = limpar(d || {});
  let p = null;
  if (d && d.id) {
    p = await loja().get(`p/${txt(d.id, 40)}`, { type: 'json' });
    if (!p) throw new Error('Proposta não encontrada');
  }
  if (!p) {
    const ano = (dados.data || hojeSP()).slice(0, 4);
    const seq = (Number(indice.seq[ano]) || 0) + 1;
    indice.seq[ano] = seq;
    p = { id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, numero: `${ano}-${String(seq).padStart(3, '0')}`, criadoTs: Date.now() };
  }
  Object.assign(p, dados, { atualizadoTs: Date.now() });
  await loja().setJSON(`p/${p.id}`, p);
  indice.itens = [resumo(p), ...indice.itens.filter((x) => x.id !== p.id)];
  await loja().setJSON('indice', indice);
  return p;
}

export async function apagar(id) {
  id = txt(id, 40);
  const indice = await lerIndice();
  if (!indice.itens.some((x) => x.id === id)) throw new Error('Proposta não encontrada');
  await loja().delete(`p/${id}`);
  indice.itens = indice.itens.filter((x) => x.id !== id);
  await loja().setJSON('indice', indice);
}
