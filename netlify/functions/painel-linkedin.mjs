// LinkedIn do painel /metricas: importação das planilhas exportadas e registro manual.
// POST /api/painel/linkedin/importar → { arquivo, abas: { nome: [[...], ...] } }
// POST /api/painel/linkedin/manual   → { data, seguidores, newsletter, visitasPerfil, aparicoesBusca }
// POST /api/painel/linkedin/apagar-manual → { data }
// POST /api/painel/linkedin/limpar   → apaga todo o histórico do LinkedIn
// POST /api/painel/linkedin/apagar-importacao → { id } apaga um relatório e refaz o histórico
// POST /api/painel/linkedin/limpar-importacoes → apaga todos os relatórios (registros manuais ficam)
// POST /api/painel/linkedin/ler-prints → { imagens: [{ tipo, dados }] } lê os prints da newsletter (não salva)
// POST /api/painel/linkedin/newsletter-salvar → { leitura, origem } salva a leitura conferida
// POST /api/painel/linkedin/newsletter-apagar → { id } apaga uma leitura salva
// Todas devolvem os dados do LinkedIn atualizados.
import { sessaoValida, CABECALHOS_PRIVADOS } from '../lib/sessao.mjs';
import { importar, registrarManual, apagarManual, limpar, limparImportacoes, apagarImportacao, dadosLinkedin } from '../lib/linkedin.mjs';
import { salvarLeitura, apagarLeitura } from '../lib/newsletter.mjs';
import { lerPrints } from '../lib/leitor-prints.mjs';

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
    if (acao === 'ler-prints') {
      try { return json({ ok: true, leitura: await lerPrints(corpo) }); }
      catch (e) { return json({ erro: String(e.message || e), codigo: e.codigo || '' }, e.codigo === 'sem_chave' ? 503 : e.codigo ? 502 : 400); }
    }
    if (acao === 'importar') extra.importacao = await importar(corpo);
    else if (acao === 'manual') await registrarManual(corpo);
    else if (acao === 'apagar-manual') await apagarManual(String(corpo.data || ''));
    else if (acao === 'limpar') await limpar();
    else if (acao === 'apagar-importacao') await apagarImportacao(String(corpo.id || ''));
    else if (acao === 'limpar-importacoes') await limparImportacoes();
    else if (acao === 'newsletter-salvar') extra.salvo = await salvarLeitura({ ...(corpo.leitura || {}), prints: corpo.prints }, corpo.origem);
    else if (acao === 'newsletter-apagar') await apagarLeitura(String(corpo.id || ''));
    else return json({ erro: 'não encontrado' }, 404);
    return json({ ok: true, ...extra, linkedin: await dadosLinkedin() });
  } catch (e) {
    return json({ erro: String(e.message || e) }, 400);
  }
};

export const config = { path: ['/api/painel/linkedin/importar', '/api/painel/linkedin/manual', '/api/painel/linkedin/apagar-manual', '/api/painel/linkedin/limpar', '/api/painel/linkedin/apagar-importacao', '/api/painel/linkedin/limpar-importacoes', '/api/painel/linkedin/ler-prints', '/api/painel/linkedin/newsletter-salvar', '/api/painel/linkedin/newsletter-apagar'] };
