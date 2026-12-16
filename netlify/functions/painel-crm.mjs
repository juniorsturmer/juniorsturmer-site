// CRM do painel /metricas (leads e clientes). Só responde com a sessão do painel.
// POST /api/painel/crm/listar   → { contatos, config }
// POST /api/painel/crm/salvar   → { id?, ...campos, etapa? }
// POST /api/painel/crm/remover  → { id }
// POST /api/painel/crm/nota     → { id, texto }
// POST /api/painel/crm/apagar-nota → { id, ts }
// POST /api/painel/crm/importar → { linhas: [...] } (CSV do Netlify Forms lido no navegador)
// POST /api/painel/crm/config   → { metaNorte, metaFaturamento, diasParado, prob }
// POST /api/painel/crm/tarefa   → { id, acao: nova|feita|adiar|apagar, tarefa }
// Todas devolvem o CRM inteiro atualizado.
import { sessaoValida, CABECALHOS_PRIVADOS } from '../lib/sessao.mjs';
import { dadosCrm, salvar, remover, anotar, apagarNota, importar, salvarConfig, acaoTarefa } from '../lib/crm.mjs';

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
    if (acao === 'listar') { /* só lê */ }
    else if (acao === 'salvar') extra.id = await salvar(corpo);
    else if (acao === 'remover') await remover(String(corpo.id || ''));
    else if (acao === 'nota') await anotar(String(corpo.id || ''), corpo.texto, corpo.tipo);
    else if (acao === 'tarefa') await acaoTarefa(corpo);
    else if (acao === 'apagar-nota') await apagarNota(String(corpo.id || ''), corpo.ts);
    else if (acao === 'importar') extra.importacao = await importar(corpo.linhas);
    else if (acao === 'config') await salvarConfig(corpo);
    else return json({ erro: 'não encontrado' }, 404);
    return json({ ok: true, ...extra, crm: await dadosCrm() });
  } catch (e) {
    return json({ erro: String(e.message || e) }, 400);
  }
};

export const config = { path: ['/api/painel/crm/listar', '/api/painel/crm/salvar', '/api/painel/crm/remover', '/api/painel/crm/nota', '/api/painel/crm/apagar-nota', '/api/painel/crm/importar', '/api/painel/crm/config', '/api/painel/crm/tarefa'] };
