// Propostas comerciais do painel /metricas. Só responde com a sessão do painel.
// POST /api/painel/propostas/listar  → { propostas }
// POST /api/painel/propostas/abrir   → { id } → { proposta }
// POST /api/painel/propostas/salvar  → { id?, ...campos } → { proposta, propostas }
// POST /api/painel/propostas/apagar  → { id } → { propostas }
import { sessaoValida, CABECALHOS_PRIVADOS } from '../lib/sessao.mjs';
import { listar, abrir, salvar, apagar } from '../lib/propostas.mjs';

const json = (dados, status = 200) => new Response(JSON.stringify(dados), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CABECALHOS_PRIVADOS } });

export default async (req) => {
  if (req.method !== 'POST') return json({ erro: 'método' }, 405);
  if (!(await sessaoValida(req))) return json({ erro: 'sem_sessao' }, 401);
  const origem = req.headers.get('origin');
  if (origem && origem !== new URL(req.url).origin) return json({ erro: 'origem' }, 403);
  const acao = new URL(req.url).pathname.split('/').pop();
  let corpo = {};
  try { corpo = await req.json(); } catch { /* sem corpo */ }
  try {
    if (acao === 'listar') return json({ ok: true, propostas: await listar() });
    if (acao === 'abrir') return json({ ok: true, proposta: await abrir(corpo.id) });
    if (acao === 'salvar') { const p = await salvar(corpo); return json({ ok: true, proposta: p, propostas: await listar() }); }
    if (acao === 'apagar') { await apagar(corpo.id); return json({ ok: true, propostas: await listar() }); }
    return json({ erro: 'não encontrado' }, 404);
  } catch (e) {
    return json({ erro: String(e.message || e) }, 400);
  }
};

export const config = { path: ['/api/painel/propostas/listar', '/api/painel/propostas/abrir', '/api/painel/propostas/salvar', '/api/painel/propostas/apagar'] };
