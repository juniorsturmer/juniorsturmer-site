// Recebe o resultado do diagnóstico /niveldamarca/ e grava direto no CRM do painel.
// Só responde ok depois de conferir que o contato ficou gravado. O formulário do Netlify segue como cópia de segurança.
import { registrarNivel } from '../lib/crm.mjs';

const json = (dados, status = 200) => new Response(JSON.stringify(dados), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export default async (req) => {
  if (req.method !== 'POST') return json({ erro: 'método' }, 405);
  if (req.headers.get('origin') !== new URL(req.url).origin) return json({ erro: 'origem' }, 403);
  const bruto = await req.text();
  if (bruto.length > 8000) return json({ erro: 'tamanho' }, 413);
  const d = Object.fromEntries(new URLSearchParams(bruto));
  if (d['bot-field']) return json({ ok: true });
  if (!String(d.nome || '').trim() || !String(d.empresa || '').trim() || String(d.whatsapp || '').replace(/\D/g, '').length < 10 || !/^\d{1,3}$/.test(d.indice || '') || !/^[a-z0-9]{8,40}$/.test(d.resposta || '')) return json({ erro: 'dados' }, 400);
  try {
    const r = await registrarNivel({ created_at: new Date().toISOString(), data: d });
    return json({ ok: true, repetido: Boolean(r.duplicado) });
  } catch (e) {
    console.error('[nivel] não gravou no CRM', e.message);
    return json({ erro: 'gravar' }, 500);
  }
};

export const config = { path: '/api/nivel-da-marca', rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
