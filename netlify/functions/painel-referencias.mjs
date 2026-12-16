// Perfis de referência do Instagram no painel /metricas.
// POST /api/painel/referencias/coletar → lê os perfis e as marcações agora
// POST /api/painel/referencias/perfis  → { perfis: ['usuario', ...] } troca a lista e já coleta
import { sessaoValida, CABECALHOS_PRIVADOS } from '../lib/sessao.mjs';
import { coletarReferencias, salvarPerfis, dadosReferencias } from '../lib/referencias.mjs';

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
    if (acao === 'perfis') await salvarPerfis(corpo.perfis);
    else if (acao !== 'coletar') return json({ erro: 'não encontrado' }, 404);
    const r = await coletarReferencias();
    if (!r.ok) throw new Error('Conecte o Instagram no painel antes de acompanhar referências');
    return json({ ok: true, referencias: await dadosReferencias() });
  } catch (e) {
    return json({ erro: String(e.message || e) }, 400);
  }
};

export const config = { path: ['/api/painel/referencias/coletar', '/api/painel/referencias/perfis'] };
