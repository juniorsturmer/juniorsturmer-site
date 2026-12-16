// LinkedIn do painel /metricas: importação das planilhas exportadas e registro manual.
// POST /api/painel/linkedin/importar → { arquivo, abas: { nome: [[...], ...] } }
// POST /api/painel/linkedin/manual   → { data, seguidores, newsletter, visitasPerfil, aparicoesBusca }
// POST /api/painel/linkedin/apagar-manual → { data }
// POST /api/painel/linkedin/limpar   → apaga todo o histórico do LinkedIn
// Todas devolvem os dados do LinkedIn atualizados.
import { sessaoValida, CABECALHOS_PRIVADOS } from '../lib/sessao.mjs';
import { importar, registrarManual, apagarManual, limpar, dadosLinkedin } from '../lib/linkedin.mjs';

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
    const extra = {};
    if (acao === 'importar') extra.importacao = await importar(corpo);
    else if (acao === 'manual') await registrarManual(corpo);
    else if (acao === 'apagar-manual') await apagarManual(String(corpo.data || ''));
    else if (acao === 'limpar') await limpar();
    else return json({ erro: 'não encontrado' }, 404);
    return json({ ok: true, ...extra, linkedin: await dadosLinkedin() });
  } catch (e) {
    return json({ erro: String(e.message || e) }, 400);
  }
};

export const config = { path: ['/api/painel/linkedin/importar', '/api/painel/linkedin/manual', '/api/painel/linkedin/apagar-manual', '/api/painel/linkedin/limpar'] };
