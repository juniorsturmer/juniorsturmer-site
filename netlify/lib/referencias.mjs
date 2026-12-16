// Perfis de referência do Instagram e marcações do @juniorsturmer.
// Usa a Business Discovery da Meta: com o mesmo acesso já autorizado no painel, lê os dados
// públicos de outras contas profissionais (seguidores, posts, curtidas, comentários e views).
// Contas pessoais e com restrição de idade não aparecem: a Meta não devolve nada delas.
import { getStore } from '@netlify/blobs';
import { lerToken, hojeSP, ymd, menos } from './instagram.mjs';

const GRAPH = 'https://graph.facebook.com/v25.0';
const loja = () => getStore({ name: 'painel-referencias', consistency: 'strong' });
export const PADRAO = ['taynavinci', 'rafabri7o', 'hyeser', 'e.b.a.c', 'penoni', 'williancelso', 'filipe.viana', 'olivamktig'];
const MIDIAS = 40;

const lerJSON = async (k, p) => (await loja().get(k, { type: 'json' })) ?? p;
const limparUsuario = (u) => String(u || '').trim().toLowerCase().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/[/?#].*$/, '');

async function graph(caminho, params) {
  const u = new URL(`${GRAPH}/${caminho}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const r = await fetch(u);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error((j.error && (j.error.error_user_msg || j.error.message)) || `HTTP ${r.status}`);
  return j;
}

const formato = (m) => (m.media_product_type === 'REELS' || m.media_type === 'VIDEO' ? 'reel' : m.media_type === 'CAROUSEL_ALBUM' ? 'carrossel' : 'estatico');
const horaSP = (iso) => new Date(new Date(iso).getTime() - 3 * 36e5).getUTCHours();
const diaSP = (iso) => ymd(new Date(new Date(iso).getTime() - 3 * 36e5));

async function lerPerfil(t, usuario) {
  const campos = `business_discovery.username(${usuario}){username,name,followers_count,follows_count,media_count,media.limit(${MIDIAS}){id,caption,media_type,media_product_type,like_count,comments_count,view_count,timestamp,permalink}}`;
  let j;
  try { j = await graph(t.id, { fields: campos, access_token: t.token }); }
  catch (e) {
    // algumas contas não liberam view_count: tenta sem
    if (!/view_count/i.test(e.message)) throw e;
    j = await graph(t.id, { fields: campos.replace(',view_count', ''), access_token: t.token });
  }
  const b = j.business_discovery || {};
  return {
    usuario: b.username || usuario,
    nome: b.name || '',
    seguidores: b.followers_count ?? null,
    seguindo: b.follows_count ?? null,
    posts: b.media_count ?? null,
    midias: ((b.media && b.media.data) || []).map((m) => {
      const legenda = m.caption || '';
      return {
        id: m.id, formato: formato(m), dia: m.timestamp ? diaSP(m.timestamp) : '', hora: m.timestamp ? horaSP(m.timestamp) : null,
        curtidas: m.like_count ?? null, comentarios: m.comments_count ?? null, views: m.view_count ?? null,
        link: m.permalink, texto: (legenda.split('\n').map((l) => l.trim()).find(Boolean) || '').slice(0, 140), legenda: legenda.length,
      };
    }),
  };
}

async function lerMarcacoes(t) {
  const j = await graph(`${t.id}/tags`, { fields: 'id,username,timestamp,permalink,media_type,caption', limit: '50', access_token: t.token });
  return (j.data || []).map((m) => ({ id: m.id, usuario: m.username || '', dia: m.timestamp ? diaSP(m.timestamp) : '', link: m.permalink, texto: String(m.caption || '').split('\n')[0].slice(0, 120) }));
}

export async function coletarReferencias() {
  const t = await lerToken();
  if (!t) return { ok: false, motivo: 'sem_token' };
  const perfis = await lerJSON('perfis', PADRAO);
  const [dados, fotos, marcas] = await Promise.all([lerJSON('dados', {}), lerJSON('fotos', {}), lerJSON('marcacoes', { itens: {} })]);
  const hoje = ymd(hojeSP());
  const coleta = { em: Date.now(), erros: {} };
  await Promise.all(perfis.map(async (u) => {
    try {
      const p = await lerPerfil(t, u);
      dados[u] = { ...p, em: Date.now() };
      if (p.seguidores !== null) (fotos[u] = fotos[u] || {})[hoje] = p.seguidores;
    } catch (e) {
      coleta.erros[u] = String(e.message || e);
      dados[u] = { ...(dados[u] || { usuario: u, midias: [] }), erro: coleta.erros[u] };
    }
  }));
  try {
    for (const m of await lerMarcacoes(t)) marcas.itens[m.id] = m;
    marcas.erro = null;
  } catch (e) { marcas.erro = String(e.message || e); coleta.erros.marcacoes = marcas.erro; }
  marcas.em = Date.now();
  // guarda só o que pode aparecer no painel (fotos de seguidores por 400 dias)
  const corte = ymd(menos(hojeSP(), 400));
  for (const u of Object.keys(fotos)) for (const d of Object.keys(fotos[u])) if (d < corte) delete fotos[u][d];
  for (const u of Object.keys(dados)) if (!perfis.includes(u)) delete dados[u];
  await Promise.all([loja().setJSON('dados', dados), loja().setJSON('fotos', fotos), loja().setJSON('marcacoes', marcas), loja().setJSON('coleta', coleta)]);
  return { ok: true, perfis: perfis.length, erros: Object.keys(coleta.erros).length };
}

export async function salvarPerfis(lista) {
  const perfis = [...new Set((Array.isArray(lista) ? lista : String(lista || '').split(/[\s,;]+/)).map(limparUsuario).filter((u) => /^[a-z0-9._]{1,30}$/.test(u)))].slice(0, 20);
  if (!perfis.length) throw new Error('Informe pelo menos um perfil');
  await loja().setJSON('perfis', perfis);
  return perfis;
}

// coleta junto com a abertura do painel quando a última passou de 20 h
export async function coletarSeVelho() {
  const c = await lerJSON('coleta', null);
  if (!c || Date.now() - c.em > 20 * 36e5) return coletarReferencias();
  return null;
}

export async function dadosReferencias() {
  const [perfis, dados, fotos, marcas, coleta] = await Promise.all([lerJSON('perfis', PADRAO), lerJSON('dados', {}), lerJSON('fotos', {}), lerJSON('marcacoes', { itens: {} }), lerJSON('coleta', null)]);
  return {
    perfis,
    dados: perfis.map((u) => ({ ...(dados[u] || { usuario: u, midias: [] }), fotos: Object.entries(fotos[u] || {}).sort() })),
    marcacoes: { erro: marcas.erro || null, em: marcas.em || null, itens: Object.values(marcas.itens || {}).sort((a, b) => String(b.dia).localeCompare(String(a.dia))).slice(0, 200) },
    coleta,
  };
}
