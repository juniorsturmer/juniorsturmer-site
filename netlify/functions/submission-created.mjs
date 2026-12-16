// Disparada pelo próprio Netlify a cada envio verificado de formulário (não tem endereço público).
// Leva o lead do formulário "contato" direto para o CRM do painel.
import { registrarFormulario } from '../lib/crm.mjs';

export default async (req) => {
  try {
    const corpo = await req.json();
    const payload = corpo && corpo.payload;
    if (!payload || payload.form_name !== 'contato') return;
    const r = await registrarFormulario(payload);
    console.log('[crm] lead do formulário', JSON.stringify({ id: r.id, existente: Boolean(r.existente), duplicado: Boolean(r.duplicado) }));
  } catch (e) {
    console.error('[crm] não foi possível registrar o lead', e.message);
  }
};
