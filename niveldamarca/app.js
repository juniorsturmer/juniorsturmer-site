{
const $ = i => document.getElementById(i), LINK = 'juniorsturmer.com.br/niveldamarca';
// Quando o manual estiver à venda: cole aqui o endereço da Hotmart. Vazio = a oferta vira convite pra conversa.
const HOTMART = '', PRECO = 'R$ 37';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const NP = PERGUNTAS.length, passos = 1 + NP + PERFIL.length, MANUAL = 'Manual prático de marca';
const guarda = v => { try { v ? localStorage.setItem('diag5', JSON.stringify(v)) : localStorage.removeItem('diag5'); } catch {} };
const lido = () => { try { return JSON.parse(localStorage.getItem('diag5')); } catch { return null; } };
let e = { tela: 'ini', i: 0, mom: null, r: [], perf: {}, c: {}, t0: 0, seg: 0, v: 5 }, rel = null, travado = false;
const seta = '<b><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg></b>';

function mostra(t) {
  e.tela = t;
  if (t !== 'ini' && !history.state?.nivel) history.pushState({ nivel: 1 }, '');
  for (const k of ['ini', 'per', 'ctt', 'car', 'res']) $(k).hidden = k !== t;
  $('rod').hidden = t !== 'ini' && t !== 'res';
  scrollTo({ top: 0, behavior: 'instant' });
  $('cola').classList.remove('on');
}
function opcoes(el, lista, sel, escolhe) {
  el.innerHTML = lista.map((x, i) => `<button type="button" class="${i === sel ? 'sel' : ''}">${esc(x)}</button>`).join('');
  [...el.children].forEach((b, i) => b.onclick = () => {
    if (travado) return;
    travado = true;
    [...el.children].forEach(x => x.classList.toggle('sel', x === b));
    setTimeout(() => { travado = false; escolhe(i); }, 170);
  });
}
const pontos = () => PERGUNTAS.map((q, n) => q.multi ? q.pts(e.r[n]) : q.o[e.r[n]][2] ?? e.r[n]);
const frase = n => { const q = PERGUNTAS[n]; return q.multi ? q.frase(e.r[n]) : q.o[e.r[n]][1]; };
function avanca() {
  e.i++;
  guarda({ i: e.i, mom: e.mom, r: e.r, perf: e.perf });
  if (e.i < passos) pergunta(); else contato();
}
function contato() { mostra('ctt'); mede('nivel_contato'); }
function inicio() {
  opcoes($('ops0'), MOMENTO.map(x => x[0]), null, i => { e.mom = i; e.t0 = Date.now(); e.i = 1; pergunta(); });
  const g = lido();
  $('segue').hidden = !(g && g.i > 1);
  $('segue').onclick = () => { Object.assign(e, g, { t0: 0 }); if (e.i >= passos) contato(); else pergunta(); };
  mostra('ini');
}
// Etapa 0: momento. 1 a 12: diagnóstico. 13 a 15: perfil.
function pergunta() {
  const n = e.i, d = n > 0 && n <= NP, q = !n ? { t: 'Qual destas frases mais parece com a sua marca hoje?', o: MOMENTO } : d ? PERGUNTAS[n - 1] : PERFIL[n - 1 - NP], f = passos - n;
  mostra('per');
  mede('nivel_pergunta', { etapa: n });
  $('prog').style.width = ((n + .4) / (passos + 1) * 100) + '%';
  $('cont').textContent = f > 11 ? 'Uns 2 minutos' : f > 6 ? 'Cerca de 1 minuto' : f > 3 ? 'Falta pouco' : 'Quase no fim';
  $('pq').innerHTML = `<div class="ent"><h2 tabindex="-1" style="outline:0">${esc(q.t)}</h2>${q.multi ? `<p class="dica">Marque até ${q.multi}, as principais.</p>` : ''}<div class="ops ${q.duo ? 'duo' : ''} ${q.duo === 'dens' ? 'dens' : ''} ${q.multi ? 'multi' : ''}" id="ops"></div>${q.multi || q.outro ? `<div id="ext" ${q.outro ? 'hidden' : ''}>${q.outro ? `<label for="outro">${q.outro}<input id="outro" maxlength="40" autocomplete="off"></label>` : ''}<button class="go" id="cont2">Continuar${seta}</button></div>` : ''}</div>`;
  $('pq').querySelector('h2').focus({ preventScroll: true });
  if (q.multi) return multi(q, n - 1);
  const nomes = n <= NP ? q.o.map(x => x[0]) : q.o;
  opcoes($('ops'), nomes, !n ? e.mom : d ? e.r[n - 1] : q.o.indexOf(e.perf[q.k]), i => {
    if (!n) { e.mom = i; e.t0 = e.t0 || Date.now(); } else if (d) e.r[n - 1] = i; else e.perf[q.k] = q.o[i];
    if (q.outro && q.o[i] === 'Outro') return outro();
    avanca();
  });
}
function multi(q, k) {
  const el = $('ops'), m = new Set(e.r[k] || []);
  el.innerHTML = q.o.map(x => `<button type="button">${esc(x[0])}</button>`).join('');
  const pinta = () => {
    [...el.children].forEach((b, i) => { b.classList.toggle('sel', m.has(i)); b.setAttribute('aria-pressed', m.has(i)); b.disabled = m.size >= q.multi && !m.has(i); });
    $('cont2').disabled = !m.size;
  };
  [...el.children].forEach((b, i) => b.onclick = () => { m.has(i) ? m.delete(i) : m.add(i); pinta(); });
  $('cont2').onclick = () => { e.r[k] = [...m].sort((a, b) => a - b); avanca(); };
  pinta();
}
function outro() {
  $('ext').hidden = false;
  $('outro').value = e.perf.segOutro || '';
  $('cont2').disabled = !$('outro').value.trim();
  $('outro').oninput = () => { $('cont2').disabled = !$('outro').value.trim(); };
  $('outro').onkeydown = k => { if (k.key === 'Enter') $('cont2').click(); };
  $('cont2').onclick = () => { e.perf.segOutro = $('outro').value.trim(); avanca(); };
  $('outro').focus();
  $('ext').scrollIntoView({ block: 'end' });
}
$('volta').onclick = () => { if (e.i > 1) { e.i--; pergunta(); } else inicio(); };
// O voltar do celular volta uma pergunta, em vez de sair da página
addEventListener('popstate', () => {
  if (e.tela === 'per') $('volta').click(); else if (e.tela === 'ctt') $('volta2').click(); else if (e.tela === 'res') inicio();
});
$('volta2').onclick = () => { e.i = passos - 1; pergunta(); };
addEventListener('keydown', k => {
  if (k.target.tagName === 'INPUT') return;
  const b = { ini: 'ops0', per: 'ops' }[e.tela];
  if (b && k.key >= '1' && k.key <= '9' && !k.ctrlKey && !k.metaKey) $(b).children[k.key - 1]?.click();
});

const CAMPOS = ['nome', 'zap', 'emp', 'insta', 'site'];
$('zap').oninput = v => {
  if (v.inputType && v.inputType.startsWith('delete')) return;
  const d = v.target.value.replace(/\D/g, '').replace(/^55(?=\d{10})/, '').slice(0, 11);
  v.target.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d;
};
const regra = {
  nome: v => v.length > 1 || 'Escreva o seu nome.',
  zap: v => /^\D*\d{2}\D*9?\d{4}\D*\d{4}$/.test(v) || 'Confira o número, com DDD.',
  emp: v => v.length > 1 || 'Escreva o nome da empresa.',
  insta: v => $('semInsta').checked || /^@?[\w.]{2,}$/.test(v.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/[/?].*$/, '')) || 'Escreva o @ da empresa.',
  site: v => $('semSite').checked || /^\S+\.\S{2,}$/.test(v) || 'Escreva o endereço do site.'
};
function confere(k) {
  const ok = regra[k]($(k).value.trim()), m = $('e-' + k);
  m.textContent = ok === true ? '' : ok;
  $(k).setAttribute('aria-invalid', ok !== true);
  return ok === true;
}
for (const k of CAMPOS) {
  $(k).setAttribute('aria-describedby', 'e-' + k);
  $(k).addEventListener('input', () => { if ($(k).getAttribute('aria-invalid') === 'true') confere(k); });
}
for (const [c, k] of [['semInsta', 'insta'], ['semSite', 'site']]) $(c).onchange = () => {
  $(k).disabled = $(c).checked;
  if ($(c).checked) { $(k).value = ''; confere(k); }
};
// ---------- medição (nada de nome, telefone ou empresa) ----------
const mede = (nome, p) => { if (typeof window.gtag === 'function') window.gtag('event', nome, p || {}); };

// ---------- origem da visita, na mesma memória usada pelo resto do site ----------
const origem = (() => {
  try {
    const agora = Date.now();
    let o = JSON.parse(localStorage.getItem('js_origem') || 'null');
    if (!o || agora - o.em > 90 * 864e5) {
      const q = new URLSearchParams(location.search);
      let ref = '';
      try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch {}
      if (ref === location.hostname.replace(/^www\./, '')) ref = '';
      o = { em: agora, ref, utm: [q.get('utm_source'), q.get('utm_medium'), q.get('utm_campaign')].filter(Boolean).join(' / '), entrada: location.pathname };
      localStorage.setItem('js_origem', JSON.stringify(o));
    }
    const a = JSON.parse(localStorage.getItem('js_ultimo_artigo') || 'null');
    return { origem_tecnica: [o.ref ? 'veio de ' + o.ref : 'acesso direto', o.utm].filter(Boolean).join(' | '), pagina_entrada: o.entrada, ultimo_artigo: a && agora - a.em < 60 * 864e5 ? a.id + ' | ' + a.t : '' };
  } catch { return { origem_tecnica: '', pagina_entrada: '', ultimo_artigo: '' }; }
})();

// ---------- envio ao CRM, com até 3 tentativas ----------
async function envia(pedido) {
  const R = calcula(), corpo = new URLSearchParams({
    'form-name': 'niveldamarca', 'bot-field': '', resposta: e.id, pedido: pedido || '',
    nome: e.c.nome, whatsapp: e.c.zap, empresa: e.c.emp, instagram: e.c.semInsta ? 'não tem' : e.c.insta, site: e.c.semSite ? '' : e.c.site,
    segmento: e.perf.seg === 'Outro' ? e.perf.segOutro : e.perf.seg, porte: e.perf.tam, cargo: e.perf.pap, momento: MOMENTO[e.mom][0],
    indice: R.nota, etapa: ETAPAS[R.nv][0], retrato: R.tipo[1],
    pilares: PILARES.map((p, i) => `${p.n} ${R.s[i]}`).join(', '), prioridades: R.ordem.slice(0, 3).map(i => PILARES[i].n).join(', '),
    respostas: PERGUNTAS.map((_, n) => frase(n)).join('\n'), ...origem
  });
  const manda = async (url, vezes) => {
    for (let t = 0; t < vezes; t++) {
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: corpo.toString(), keepalive: true });
        if (r.ok) return true;
      } catch {}
      await new Promise(x => setTimeout(x, 1500 * (t + 1)));
    }
    return false;
  };
  // Primeiro o CRM, que só responde ok com o contato gravado. Depois a cópia no Netlify, que também entra no CRM se a primeira falhar.
  const direto = await manda('/api/nivel-da-marca', 3), copia = manda('/niveldamarca/', 2);
  return direto || copia;
}

$('form').onsubmit = v => {
  v.preventDefault();
  const falta = CAMPOS.filter(k => !confere(k));
  if (falta.length) { $(falta[0]).focus(); return; }
  for (const k of CAMPOS) e.c[k] = $(k).value.trim();
  e.c.semInsta = $('semInsta').checked; e.c.semSite = $('semSite').checked;
  e.seg = e.t0 ? Math.round((Date.now() - e.t0) / 1000) : 0;
  e.id = e.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const R = calcula();
  envia().then(ok => mede(ok ? 'generate_lead' : 'nivel_envio_falhou', { origem_form: 'niveldamarca', indice: R.nota, etapa: ETAPAS[R.nv][0], idioma: 'pt' }));
  carrega();
};

function carrega() {
  $('carT').textContent = `Lendo a marca ${e.c.emp}`;
  const fr = ['Organizando as suas respostas', 'Medindo os seis pontos da marca', 'Cruzando uma resposta com a outra', 'Procurando o que mais está travando', 'Calculando o índice de maturidade'];
  mostra('car');
  const t = performance.now(), dur = 6000;
  const id = setInterval(() => {
    const p = Math.min(1, (performance.now() - t) / dur);
    $('carB').style.width = p * 100 + '%';
    const f = fr[Math.min(fr.length - 1, Math.floor(p * fr.length))];
    if ($('carP').textContent !== f) $('carP').textContent = f;
    if (p === 1) { clearInterval(id); resultado(); }
  }, 60);
}

function calcula() {
  const r = pontos(), s = PILARES.map((_, p) => Math.round((r[p * 2] + r[p * 2 + 1]) / 6 * 100)), soma = r.reduce((a, b) => a + b, 0);
  const nota = Math.round(soma / 36 * 100), nv = ETAPAS.findLastIndex(x => nota >= x[1]);
  // Empate: a ordem dos pilares já é a ordem de construção
  const ordem = s.map((x, i) => i).sort((a, b) => s[a] - s[b] || a - b), forte = [...ordem].sort((a, b) => s[b] - s[a] || a - b)[0];
  // Simulação: cada um dos três pontos mais fracos sobe até 5 de 6 pontos (ou 6, se já estiver em 5)
  let ac = soma;
  const degraus = ordem.slice(0, 3).map(p => { const x = r[p * 2] + r[p * 2 + 1]; ac += (x < 5 ? 5 : 6) - x; return Math.round(ac / 36 * 100); }), sim = degraus[2];
  return { s, nota, nv, ordem, forte, sim, degraus, fraco: ordem[0], tipo: TIPOS.find(t => t[0](s)), cruza: CRUZA.filter(c => c[0](r, e.r)).slice(0, 2).filter((c, i) => !(i && c === CRUZA.at(-1))), emp: e.c.emp };
}
const faixa = x => x < 40 ? ['Prioridade', 'c'] : x < 70 ? ['Evoluir', 'm'] : ['Forte', 'f'];
function textos() {
  const R = rel, f = PILARES[R.fraco], b = PILARES[R.forte], igual = R.s[R.fraco] === R.s[R.forte], tudoBem = R.s[R.fraco] >= 70 || R.nota >= 60;
  return {
    leitura: [
      MOMENTO[e.mom][1],
      igual ? 'Os seis pontos estão na mesma altura, então nenhum compensa o outro. Quando é assim, a ordem importa: primeiro o que a marca diz, depois onde ela aparece.' :
        `O ponto mais forte hoje é ${b.n.toLowerCase()}, com ${R.s[R.forte]}. O que segura a marca é ${f.n.toLowerCase()}, com ${R.s[R.fraco]}.`,
      SEGMENTO[e.perf.seg], TAMANHO[e.perf.tam]],
    gargalo: R.nota === 100 ? `O primeiro ponto a proteger é ${f.n.toLowerCase()}` : tudoBem ? `O maior espaço pra crescer está em ${f.n.toLowerCase()}` : `O que mais trava hoje é ${f.n.toLowerCase()}`,
    provas: [0, 1].map(k => frase(R.fraco * 2 + k)),
    ordem: R.ordem.slice(0, 3)
  };
}
function arco(el, v, txt) {
  const N = 41, on = Math.round(v / 100 * N);
  el.innerHTML = `<svg viewBox="0 0 330 176" aria-hidden="true">${Array.from({ length: N }, (_, i) => { const a = Math.PI * (1 - i / (N - 1)), c = Math.cos(a), s = Math.sin(a); return `<line x1="${165 + 122 * c}" y1="${168 - 122 * s}" x2="${165 + 156 * c}" y2="${168 - 156 * s}" stroke="${i < on ? '#d0ff0d' : '#333'}" stroke-width="5.5" stroke-linecap="round"/>`; }).join('')}</svg><div><b>${v}</b><small>${txt}</small></div>`;
}
const ticks = n => Array.from({ length: n }, (_, i) => { const a = Math.PI * (1 - i / (n - 1)), c = Math.cos(a), k = Math.sin(a); return `<line x1="${165 + 112 * c}" y1="${168 - 112 * k}" x2="${165 + 156 * c}" y2="${168 - 156 * k}" stroke="#0a0a0a" stroke-width="5.5" stroke-linecap="round"/>`; }).join('');
// Um desenho por ponto: .a é o destaque, .b é a base
const DES = [
  '<circle class="b" cx="60" cy="60" r="48"/><circle class="b" cx="60" cy="60" r="30"/><circle class="a" cx="60" cy="60" r="13"/>',
  '<rect class="b" x="14" y="66" width="22" height="40" rx="6"/><rect class="b" x="49" y="48" width="22" height="58" rx="6"/><rect class="a" x="84" y="14" width="22" height="92" rx="6"/>',
  [0, 1, 2, 3].map(y => [0, 1, 2, 3].map(x => `<circle class="${x === 2 && y === 1 ? 'a' : 'b'}" cx="${21 + x * 26}" cy="${21 + y * 26}" r="${x === 2 && y === 1 ? 12 : 7}"/>`).join('')).join(''),
  '<rect class="b" x="12" y="12" width="43" height="43" rx="12"/><rect class="b" x="65" y="12" width="43" height="43" rx="12"/><rect class="b" x="12" y="65" width="43" height="43" rx="12"/><rect class="a" x="65" y="65" width="43" height="43" rx="12"/>',
  '<path class="b" d="M100 74A43 43 0 1 1 98 40"/><path class="b" d="M101 16v26H75"/><circle class="a" cx="60" cy="60" r="13"/>',
  '<path class="b" d="M22 14v92M60 14v92M98 14v92"/><circle class="a" cx="22" cy="74" r="12"/><circle class="a" cx="60" cy="36" r="12"/><circle class="a" cx="98" cy="60" r="12"/>'];
const icone = p => `<svg class="ico" viewBox="0 0 120 120" aria-hidden="true">${DES[p]}</svg>`;
function radar(s) {
  const pos = (i, v) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [180 + Math.cos(a) * v * 1.05, 140 + Math.sin(a) * v * 1.05]; };
  const pol = v => PILARES.map((_, i) => pos(i, v(i)).map(x => x.toFixed(1)).join()).join(' ');
  return `<svg class="radar" viewBox="0 0 360 282" role="img" aria-label="${PILARES.map((p, i) => p.n + ' ' + s[i]).join(', ')}">${[25, 50, 75, 100].map(v => `<polygon points="${pol(() => v)}" fill="none" stroke="#dddbd5"/>`).join('')}<polygon points="${pol(i => Math.max(5, s[i]))}" fill="#d0ff0d" stroke="#0a0a0a" stroke-width="3" stroke-linejoin="round"/>${PILARES.map((p, i) => { const [x, y] = pos(i, Math.max(5, s[i])), [tx, ty] = pos(i, 113); return `<circle cx="${x}" cy="${y}" r="5" fill="#0a0a0a"/><text x="${tx}" y="${ty + (i === 0 ? 0 : i === 3 ? 10 : 5)}" text-anchor="${i % 3 ? (i < 3 ? 'start' : 'end') : 'middle'}">${p.n.replace(' percebido', '')}</text>`; }).join('')}</svg>`;
}
function resultado() {
  guarda(null);
  rel = calcula();
  const R = rel, T = textos(), [nn, , nd] = ETAPAS[R.nv], f = PILARES[R.fraco];
  const zap = encodeURIComponent(`Nível da Marca: ${R.emp}\n\nÍndice de maturidade: ${R.nota} de 100 (${nn})\nRetrato: ${R.tipo[1]}\n${T.gargalo}.\n\nPor onde começar:\n${T.ordem.map((p, i) => `${i + 1}. ${PILARES[p].faz}`).join('\n')}\n\nFaça o da sua marca: https://${LINK}`);
  const venda = !!HOTMART, topo = R.nota === 100, prox = ETAPAS[R.nv + 1], falta = (prox ? prox[1] : 100) - R.nota, pt = n => n === 1 ? '1 ponto' : `${n} pontos`;
  const chama = topo ? 'Sua marca chegou ao topo. O trabalho agora é não sair dele.' : prox ? `Sua marca está a ${pt(falta)} da próxima etapa.` : `Sua marca está a ${pt(falta)} do topo do índice.`;
  const cta = topo ? 'Manter minha marca no topo' : 'Elevar minha marca';
  const acoes = `<div class="ac"><a class="z" href="https://wa.me/?text=${zap}" target="_blank" rel="noopener">Mandar no WhatsApp</a><button data-a="pdf">Salvar PDF</button><button data-a="png">Salvar imagem</button></div>`;
  const alt = [R.nota, ...R.degraus], base = Math.max(0, R.nota - 2 * (R.sim - R.nota)), h = v => 12 + (v - base) / (R.sim - base || 1) * 168;
  $('res').innerHTML = `
<section class="dark rh" id="topoR"><div class="w"><div class="nome" style="margin-bottom:22px">Junior Sturmer</div><p class="de">Índice de maturidade da marca ${esc(R.emp)}</p><div class="arco" id="arcoR"></div>
<h1>${nn}</h1><p class="d">${nd}</p>
<div class="etapas">${ETAPAS.map((x, i) => `<div class="${i <= R.nv ? 'on' : ''} ${i === R.nv ? 'at' : ''}"><i></i>${x[0]}</div>`).join('')}</div>${acoes}</div></section>

<section class="sec"><div class="w"><div class="ret"><div><h2>${R.tipo[1]}</h2><p>${R.tipo[2]}</p></div>${radar(R.s)}</div>
${R.s[R.forte] === R.s[R.fraco] ? '<div style="height:22px"></div>' : `<div class="duo2"><div class="bom">${icone(R.forte)}<div><small>Mais forte</small><b>${PILARES[R.forte].n}</b></div><span>${R.s[R.forte]}</span></div><div class="esp">${icone(R.fraco)}<div><small>Mais espaço pra crescer</small><b>${f.n}</b></div><span>${R.s[R.fraco]}</span></div></div>`}
<div class="lista">${PILARES.map((p, i) => { const [fx, k] = faixa(R.s[i]); return `<details class="pt"><summary><span class="pn2">${p.n}</span><i style="--v:${Math.max(3, R.s[i])}%" class="${k}"></i><b>${R.s[i]}</b></summary><p><b>${fx}.</b> ${p[k]}</p></details>`; }).join('')}</div>
<details class="mais"><summary>Ler a análise completa</summary>${T.leitura.map(p => `<p>${esc(p)}</p>`).join('')}</details></div></section>

<section class="dark sec"><div class="w gar"><div class="ilu">${icone(R.fraco)}</div><div><h2>${T.gargalo}</h2><p class="lead">${R.s[R.fraco] >= 70 ? 'O risco agora: ' + f.topo[0].toLowerCase() + f.topo.slice(1) + '.' : f.curto}</p><ul class="prova">${T.provas.map(p => `<li>${p}</li>`).join('')}</ul></div></div></section>

<section class="paper sec"><div class="w"><h2>O que aparece <span>quando eu cruzo tudo</span></h2><div class="crz">${R.cruza.map(c => `<details class="cz"><summary><h3>${c[1]}</h3></summary><p>${c[2]}</p></details>`).join('')}</div></div></section>

<section class="sec"><div class="w"><h2>${topo ? 'Os três pontos <span>que eu protegeria primeiro</span>' : `Três passos <span>pra ir de ${R.nota} pra ${R.sim}</span>`}</h2>
${topo ? '' : `<div class="esca" role="img" aria-label="Índice em ${R.nota}, subindo pra ${R.degraus.join(', ')}">${alt.map((v, i) => `<div><b>${v}</b><i style="height:${Math.round(h(v))}px"></i><small>${i ? PILARES[R.ordem[i - 1]].n : 'Hoje'}</small></div>`).join('')}</div>`}
<ol class="pas">${T.ordem.map(p => `<li>${icone(p)}<div><b>${PILARES[p].n}</b><p>${PILARES[p].passo}</p></div></li>`).join('')}</ol>
${topo ? '' : '<p class="leg">Simulação: a mesma conta do índice, com esses três pontos em um nível forte.</p>'}</div></section>

<section class="dark sec man2" id="manual"><div class="w">
<h2>${chama}</h2><p class="lead">Marca não fica parada. Enquanto uma espera, outra ocupa o espaço.</p>
${venda ? `<div class="livro" aria-hidden="true"><div class="pag"></div><div class="pag"></div><div class="cp2"><span>Manual<br>prático<br>de marca</span><svg viewBox="0 0 330 176">${ticks(41)}</svg><small>Junior Sturmer</small></div></div>` : '<div style="height:34px"></div>'}
<div class="troca"><div class="cab"><span>Se ficar como está</span><span>${venda ? 'Com o manual' : 'O caminho'}</span></div>${T.ordem.map(p => `<div><p>${R.s[p] >= 70 ? PILARES[p].topo : PILARES[p].risco}</p><p>${PILARES[p].cap[0].toUpperCase() + PILARES[p].cap.slice(1)}</p></div>`).join('')}</div>
${venda ? `<div class="oferta"><div class="preco"><b>${PRECO}</b><span>Pagamento único<br>Começa pelos seus três pontos</span></div><button class="go buy" data-a="manual">${cta}${seta}</button></div>`
  : `<div class="oferta" id="oferta"><p class="lead">Eu te chamo no WhatsApp e mostro como aplicar isso na sua empresa.</p><button class="go buy" data-a="chamar">${cta}${seta}</button></div>`}
</div></section>

<section class="sec claro"><div class="w"><h2>Mande pra quem <span>decide com você</span></h2>${acoes}${venda ? `<p style="margin-top:26px;text-align:center">Prefere olhar isso comigo? <button data-a="chamar" style="text-decoration:underline;font-weight:700">Me chame no WhatsApp</button></p>` : ''}<p class="leg" style="text-align:center">O diagnóstico parte só do que você respondeu. <button data-a="refaz" style="text-decoration:underline">Fazer de novo</button></p></div></section>
<div id="fixo" class="dark"><div class="w"><button class="go buy" data-a="${venda ? 'manual' : 'oferta'}"><span>${cta}<small>${[topo ? 'Sua marca em 100' : `Próxima meta: ${R.sim}`, venda ? PRECO : ''].filter(Boolean).join(' · ')}</small></span>${seta}</button></div></div>`;
  // O botão fixo entra depois da abertura e some enquanto a oferta está na tela
  let cima = true, oferta = false;
  const ve = new IntersectionObserver(x => { for (const k of x) k.target.id === 'topoR' ? cima = k.isIntersecting : oferta = k.isIntersecting; $('fixo')?.classList.toggle('on', !cima && !oferta); }, { threshold: 0 });
  ve.observe($('topoR')); ve.observe($('manual'));
  arco($('arcoR'), R.nota, 'de 100');
  mostra('res');
  mede('nivel_resultado', { indice: R.nota, etapa: ETAPAS[R.nv][0] });
}
// ---------- pop-up do manual, depois de baixar ou mandar o diagnóstico ----------
const popVisto = () => { try { return sessionStorage.getItem('nivel_popup') === '1'; } catch { return popVisto.v; } };
const popMarca = () => { popVisto.v = true; try { sessionStorage.setItem('nivel_popup', '1'); } catch {} };
function abrePop() {
  const p = $('pop');
  if (popVisto() || p.open || e.tela !== 'res') return;
  const venda = !!HOTMART, R = rel, certo = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';
  p.innerHTML = `<button class="x" data-x aria-label="Fechar"><svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>
<div class="pg"><div class="pc"><div class="livro" aria-hidden="true"><div class="pag"></div><div class="pag"></div><div class="cp2"><span>Manual<br>prático<br>de marca</span><svg viewBox="0 0 330 176">${ticks(41)}</svg><small>Junior Sturmer</small></div></div></div>
<div class="pt2"><h2 id="popT">${R.nota === 100 ? 'Diagnóstico salvo. Agora mantenha a marca no topo.' : `Diagnóstico salvo. Agora leve a marca de ${R.nota} pra ${R.sim}.`}</h2>
<p>O diagnóstico mostra o quê. O manual mostra como, e o seu começa por aqui:</p>
<ul>${R.ordem.slice(0, 3).map(i => `<li>${certo}${PILARES[i].cap[0].toUpperCase() + PILARES[i].cap.slice(1)}</li>`).join('')}</ul>
${venda ? `<div class="preco"><b>${PRECO}</b><span>Pagamento único</span></div>` : ''}<button class="go buy" data-pop>${venda ? 'Quero o manual' : 'Quero ser avisado'}${seta}</button>
<p class="leg">${venda ? 'Você vai pra página de pagamento da Hotmart.' : 'O manual está em preparação. Eu te aviso no WhatsApp quando sair.'}</p></div></div>`;
  p.showModal();
  mede('nivel_popup', { acao: 'abriu' });
}
$('pop').addEventListener('close', popMarca);
$('pop').onclick = async v => {
  if (v.target === $('pop') || v.target.closest('[data-x]')) { mede('nivel_popup', { acao: 'fechou' }); $('pop').close(); return; }
  const b = v.target.closest('[data-pop]');
  if (!b) return;
  mede('nivel_popup', { acao: HOTMART ? 'comprar' : 'avisar' });
  popMarca();
  if (HOTMART) { window.open(HOTMART, '_blank', 'noopener'); $('pop').close(); return; }
  b.disabled = true;
  const ok = await envia('manual'), m = document.createElement('p');
  m.className = 'ok'; m.setAttribute('role', 'status');
  m.textContent = ok ? 'Anotado. Você vai ser um dos primeiros a saber.' : 'Não consegui anotar agora. Tente de novo daqui a pouco.';
  $('pop').querySelector('.pt2 > .leg')?.remove();
  b.replaceWith(m);
};
let some;
function avisa(t) { $('msg').textContent = t; $('msg').hidden = false; clearTimeout(some); some = setTimeout(() => $('msg').hidden = true, 5000); }
$('res').onclick = async v => {
  if (v.target.closest('a.z')) { mede('nivel_acao', { acao: 'whatsapp' }); setTimeout(abrePop, 900); return; }
  const a = v.target.closest('[data-a]')?.dataset.a;
  if (!a || !['pdf', 'png', 'manual', 'oferta', 'chamar', 'refaz'].includes(a)) return;
  mede('nivel_acao', { acao: a });
  if (a === 'manual') { window.open(HOTMART, '_blank', 'noopener'); return; }
  if (a === 'oferta') { $('manual').scrollIntoView({ block: 'start' }); return; }
  if (a === 'chamar') {
    const b = v.target.closest('[data-a]');
    b.disabled = true;
    const ok = await envia('conversa');
    const p = document.createElement('p');
    p.className = 'ok';
    p.setAttribute('role', 'status');
    p.innerHTML = ok ? 'Pedido recebido. Eu te chamo no WhatsApp que você deixou aqui.' : 'Não consegui registrar agora. <a href="/contato/">Fale comigo por aqui</a>.';
    ($('oferta') || b).replaceWith(p);
    return;
  }
  if (a === 'refaz') { e = { tela: 'ini', i: 0, mom: null, r: [], perf: {}, c: {}, t0: 0, seg: 0, v: 5 }; $('form').reset(); $('form').querySelectorAll('.sem input').forEach(x => { x.checked = false; x.onchange(); }); return inicio(); }
  try {
    if (a === 'pdf' && !window.jspdf) await new Promise((ok, no) => { const c = document.createElement('script'); c.src = '/niveldamarca/vendor/jspdf.umd.min.js'; c.onload = ok; c.onerror = no; document.head.append(c); });
    const data = a === 'pdf' ? pdf() : await png(), u = URL.createObjectURL(data), l = document.createElement('a');
    l.href = u; l.download = 'nivel-da-marca.' + a; document.body.append(l); l.click(); l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 20000);
    setTimeout(abrePop, 900);
  } catch (x) { avisa('Não deu pra salvar agora. Tente de novo.'); console.log(x); }
};

// Imagem pra salvar e mandar: 1080 x 1350
function png() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d'), R = rel, T = textos(), F = '"Diag Sans","Helvetica Neue",Helvetica,Arial,sans-serif';
  const tx = (t, x, y, tam, cor, peso = 700, larg = 920, al = 1.15) => {
    g.font = `${peso} ${tam}px ${F}`; g.fillStyle = cor;
    let l = '';
    for (const p of t.split(' ')) { if (l && g.measureText(l + ' ' + p).width > larg) { g.fillText(l, x, y); y += tam * al; l = p; } else l = l ? l + ' ' + p : p; }
    g.fillText(l, x, y); return y + tam * al;
  };
  g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, 1080, 1350);
  let y = tx('Índice de maturidade da marca ' + R.emp, 80, 110, 34, '#cfcdc8', 500);
  g.lineWidth = 13; g.lineCap = 'round';
  for (let i = 0; i < 41; i++) { const a = Math.PI * (1 - i / 40), c = Math.cos(a), s = Math.sin(a); g.strokeStyle = i < Math.round(R.nota * .41) ? '#d0ff0d' : '#333'; g.beginPath(); g.moveTo(540 + 262 * c, y + 370 - 262 * s); g.lineTo(540 + 338 * c, y + 370 - 338 * s); g.stroke(); }
  g.textAlign = 'center';
  tx(String(R.nota), 540, y + 352, 210, '#fff');
  tx(ETAPAS[R.nv][0], 540, y + 470, 76, '#fff');
  tx(R.tipo[1], 540, y + 530, 34, '#cfcdc8', 500);
  g.textAlign = 'left'; y += 615;
  PILARES.forEach((p, i) => {
    tx(p.n, 80, y, 30, i === R.fraco ? '#d0ff0d' : '#fff', 500);
    g.textAlign = 'right'; tx(String(R.s[i]), 1000, y, 30, i === R.fraco ? '#d0ff0d' : '#fff'); g.textAlign = 'left';
    g.fillStyle = '#2b2b2b'; g.fillRect(80, y + 16, 920, 12);
    g.fillStyle = i === R.fraco ? '#d0ff0d' : '#fff'; g.fillRect(80, y + 16, Math.max(12, 9.2 * R.s[i]), 12);
    y += 74;
  });
    tx(LINK, 80, 1290, 28, '#cfcdc8', 500);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('png')), 'image/png'));
}

// PDF em 3 páginas A4, com botões que abrem no navegador
const SITE = 'https://juniorsturmer.com.br', UTM = '?utm_source=pdf&utm_medium=niveldamarca';
function pdf() {
  const d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), R = rel, T = textos(), M = 18, L = 174, K = '#0a0a0a', C = '#5c5b58', V = '#d0ff0d', P = '#f6f5f2';
  const linhas = (t, tam, larg, b) => { d.setFont('helvetica', b ? 'bold' : 'normal').setFontSize(tam); return d.splitTextToSize(t, larg); };
  const alt = (tam, e = 1.38) => tam * .3528 * e;
  const tx = (t, x, y, tam, { b = 0, cor = K, larg = L, e = 1.38, al = 'left' } = {}) => { const ls = linhas(t, tam, larg, b); d.setTextColor(cor); ls.forEach((l, i) => d.text(l, x, y + i * alt(tam, e), { align: al })); return y + ls.length * alt(tam, e); };
  const cx = (x, y, w, h, cor, r = 4) => d.setFillColor(cor).roundedRect(x, y, w, h, r, r, 'F');
  const botao = (t, x, y, w, url, forte) => { cx(x, y, w, 11, forte ? V : '#262626', 5.5); d.setFont('helvetica', 'bold').setFontSize(10).setTextColor(forte ? K : '#ffffff').text(t, x + w / 2, y + 6.9, { align: 'center' }); d.link(x, y, w, 11, { url }); };
  const oferta = HOTMART ? ['Quero o manual prático de marca', HOTMART] : ['Conversar com o Junior', SITE + '/contato/' + UTM];

  // ---------- página 1: índice e retrato
  d.setFillColor(K).rect(0, 0, 210, 142, 'F');
  // nome com a mesma letra do site
  { const c = document.createElement('canvas'), g = c.getContext('2d'), F = '700 96px "Helvetica Neue LT Std","HelveticaNeue-CondensedBold","Helvetica Neue Condensed Bold",Archivo,"Arial Narrow",sans-serif';
    const pinta = () => { g.font = F; try { g.fontStretch = 'extra-condensed'; } catch {} };
    pinta(); c.width = Math.ceil(g.measureText('JUNIOR STURMER').width) + 8; c.height = 110; pinta();
    g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#ffffff'; g.fillText('JUNIOR STURMER', 2, 90);
    d.addImage(c.toDataURL('image/png'), 'PNG', M, 14.2, 7 * c.width / c.height, 7); }
  tx('Nível da Marca', M + L, 20, 10, { cor: '#cfcdc8', al: 'right' });
  tx(`Índice de maturidade da marca ${R.emp}`, 105, 34, 12, { cor: '#cfcdc8', al: 'center' });
  d.setLineCap('round').setLineWidth(1.75);
  for (let i = 0; i < 41; i++) { const a = Math.PI * (1 - i / 40), c = Math.cos(a), k = Math.sin(a); d.setDrawColor(i < Math.round(R.nota * .41) ? V : '#333333').line(105 + 34 * c, 86 - 34 * k, 105 + 44 * c, 86 - 44 * k); }
  tx(String(R.nota), 105, 83, 58, { b: 1, cor: '#ffffff', al: 'center' });
  tx(ETAPAS[R.nv][0], 105, 101, 27, { b: 1, cor: '#ffffff', al: 'center' });
  tx(ETAPAS[R.nv][2], 105, 109, 10.5, { cor: '#cfcdc8', larg: 124, al: 'center' });
  ETAPAS.forEach((x, i) => { const w = 41.2, px = M + i * (w + 3); cx(px, 124, w, 2, i <= R.nv ? V : '#333333', 1); tx(x[0], px + w / 2, 131.5, 9, { b: i === R.nv, cor: i === R.nv ? '#ffffff' : '#8d8b86', al: 'center' }); });
  let y = tx(R.tipo[1], M, 159, 21, { b: 1, larg: 88, e: 1.1 });
  y = tx(R.tipo[2], M, y + 2, 11.5, { cor: C, larg: 86 });
  // radar
  const pos = (i, v) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [158 + Math.cos(a) * v * .3, 182 + Math.sin(a) * v * .3]; };
  const pol = (f, est) => { const p = PILARES.map((_, i) => pos(i, f(i))); d.lines(p.slice(1).map((q, i) => [q[0] - p[i][0], q[1] - p[i][1]]), p[0][0], p[0][1], [1, 1], est, true); };
  d.setLineWidth(.2).setDrawColor('#cfcdc8'); [25, 50, 75, 100].forEach(v => pol(() => v, 'S'));
  d.setLineWidth(.8).setDrawColor(K).setFillColor(V); pol(i => Math.max(5, R.s[i]), 'FD');
  PILARES.forEach((p, i) => { const [px, py] = pos(i, 112); tx(p.n.replace(' percebido', ''), px, py + (i === 3 ? 2.5 : 1), 8.5, { al: i % 3 ? (i < 3 ? 'left' : 'right') : 'center' }); });
  y = Math.max(y + 6, 228);
  const col = (L - 8) / 2, blocos = T.leitura;
  tx('O que as suas respostas mostram', M, y, 14, { b: 1 }); y += 7.5;
  const a1 = tx(blocos[0], M, y, 10.4, { cor: C, larg: col }) + 1.6; tx(blocos[1], M, a1, 10.4, { cor: C, larg: col });
  const a2 = tx(blocos[2], M + col + 8, y, 10.4, { cor: C, larg: col }) + 1.6; tx(blocos[3], M + col + 8, a2, 10.4, { cor: C, larg: col });

  // ---------- página 2: os seis pontos
  d.addPage();
  tx('Os seis pontos da sua marca', M, 28, 22, { b: 1 });
  y = 38;
  PILARES.forEach((p, i) => {
    const [fx, k] = faixa(R.s[i]), h = 25.5;
    cx(M, y, L, h, P);
    tx(String(R.s[i]), M + 14, y + 14.5, 23, { b: 1, al: 'center' }); tx(fx, M + 14, y + 20.5, 7.5, { cor: C, al: 'center' });
    tx(p.n, M + 32, y + 8.5, 12.5, { b: 1 });
    d.setFillColor('#dddbd5').roundedRect(M + 78, y + 5.9, L - 85, 2.2, 1.1, 1.1, 'F'); d.setFillColor(K).roundedRect(M + 78, y + 5.9, Math.max(3, (L - 85) * R.s[i] / 100), 2.2, 1.1, 1.1, 'F');
    tx(p[k], M + 32, y + 14.4, 9.6, { cor: K, larg: L - 40 });
    d.setFont('helvetica', 'bold').setFontSize(8.6).setTextColor(C).text('Pra acompanhar:', M + 32, y + 20.6);
    tx(p.numero, M + 58.5, y + 20.6, 8.6, { cor: C, larg: L - 62 });
    y += h + 3;
  });
  const f = PILARES[R.fraco]; y += 3;
  const cinza = R.s[R.fraco] >= 70 ? f.topo + '. ' + f.f : f.custo;
  cx(M, y, L, 21 + linhas(T.gargalo, 16, L - 18, 1).length * alt(16, 1.15) + linhas(cinza, 10.5, L - 18).length * alt(10.5) + T.provas.reduce((t, p) => t + linhas(p, 10.5, L - 24, 1).length * alt(10.5) + 1.2, 0), K, 6);
  let z = tx(T.gargalo, M + 9, y + 13, 16, { b: 1, cor: '#ffffff', larg: L - 18, e: 1.15 }) + 1.5;
  z = tx(cinza, M + 9, z, 10.5, { cor: '#cfcdc8', larg: L - 18 }) + 2.5;
  T.provas.forEach(p => { d.setFillColor(V).circle(M + 10.2, z - 1.1, 1.1, 'F'); z = tx(p, M + 14, z, 10.5, { b: 1, cor: '#ffffff', larg: L - 24 }) + 1.2; });

  // ---------- página 3: leitura cruzada, plano e contatos
  d.addPage();
  tx('O que aparece quando eu cruzo tudo', M, 26, 18, { b: 1 });
  const n = R.cruza.length, cw = n > 1 ? (L - 6) / 2 : L;
  const hs = R.cruza.map(c => 17 + linhas(c[1], 11.5, cw - 14, 1).length * alt(11.5, 1.2) + linhas(c[2], 9.2, cw - 14).length * alt(9.2)), ch = Math.max(...hs);
  R.cruza.forEach((c, i) => { const px = M + i * (cw + 6); cx(px, 32, cw, ch, P); const q = tx(c[1], px + 7, 41, 11.5, { b: 1, larg: cw - 14, e: 1.2 }) + 1.5; tx(c[2], px + 7, q, 9.2, { cor: C, larg: cw - 14 }); });
  y = 32 + ch + 15;
  tx(R.nota === 100 ? 'Os três pontos que eu protegeria primeiro' : `Três passos pra ir de ${R.nota} pra ${R.sim}`, M, y, 18, { b: 1 }); y += 6;
  T.ordem.forEach((p, i) => {
    const q = PILARES[p], w = L - 34, t1 = linhas(q.faz, 9.6, w), t2 = linhas(q.semana, 9.6, w - 21), h = 16 + (t1.length + t2.length) * alt(9.6) + 1.5;
    cx(M, y, L, h, P); cx(M + 6, y + 6, 15, 15, i === 2 && R.nota < 100 ? V : K, 4);
    tx(String(R.nota === 100 ? i + 1 : R.degraus[i]), M + 13.5, y + 15.6, 15, { b: 1, cor: i === 2 && R.nota < 100 ? K : '#ffffff', al: 'center' });
    tx(q.n, M + 27, y + 9.4, 12.5, { b: 1 });
    const e1 = tx(q.faz, M + 27, y + 15, 9.6, { cor: C, larg: w }) + 1.5;
    d.setFont('helvetica', 'bold').setFontSize(9.6).setTextColor(K).text('Nesta semana:', M + 27, e1); tx(q.semana, M + 52, e1, 9.6, { larg: w - 25 });
    y += h + 3;
  });
  if (R.nota < 100) tx('Simulação: a mesma conta do índice, com esses três pontos em um nível forte.', M, y + 2, 8, { cor: C });
  y = 224;
  d.setFillColor(K).rect(0, y, 210, 73, 'F');
  tx(HOTMART ? 'O diagnóstico mostra o quê. O manual mostra como.' : 'Quer ajuda pra tirar isso do papel?', M, y + 14, 17, { b: 1, cor: '#ffffff' });
  tx(HOTMART ? `Manual prático de marca, ${PRECO}. O passo a passo dos seus três pontos.` : 'Me chame e a gente olha o seu resultado junto.', M, y + 21, 10.5, { cor: '#cfcdc8' });
  botao(oferta[0], M, y + 27, L, oferta[1], 1);
  const bw = (L - 9) / 4;
  [['Site', SITE + '/' + UTM], ['Instagram', 'https://www.instagram.com/juniorsturmer/'], ['LinkedIn', 'https://www.linkedin.com/in/juniorsturmer/'], ['Fazer de novo', SITE + '/niveldamarca/' + UTM]].forEach(([t, u], i) => botao(t, M + i * (bw + 3), y + 41, bw, u));
  tx('Este diagnóstico parte só do que você respondeu. Uma análise completa também ouve clientes, equipe e mercado.', M, y + 60, 8, { cor: '#a9a7a2' });
  const tot = d.getNumberOfPages();
  for (let i = 1; i <= tot; i++) { d.setPage(i); const cor = i === tot ? '#a9a7a2' : C; tx('juniorsturmer.com.br', M, 290, 8.5, { cor }); d.link(M, 286, 34, 6, { url: SITE + '/' + UTM }); tx('@juniorsturmer', 105, 290, 8.5, { cor, al: 'center' }); d.link(92, 286, 26, 6, { url: 'https://www.instagram.com/juniorsturmer/' }); tx(`${i} de ${tot}`, M + L, 290, 8.5, { cor, al: 'right' }); }
  d.setProperties({ title: 'Nível da Marca: ' + R.emp, author: 'Junior Sturmer' });
  return d.output('blob');
}

// Página de entrada
arco($('arcoEx'), 0, 'de 100');
$('arcoEx').classList.add('tr3');
$('arcoEx').querySelector('b').textContent = '?';
$('minEx').innerHTML = PILARES.map((p, i) => `<div>${p.n}<i style="--v:${[58, 42, 66, 50, 74, 38][i]}%"></i><span>?</span></div>`).join('');
$('seis').innerHTML = PILARES.map(p => `<div><h3>${p.n}</h3><p>${p.q}</p></div>`).join('');
// Setas do carrossel: o mesmo comportamento da Home (assets/v2.js)
var wrap = document.querySelector('.rows-wrap');
if (wrap && document.getAnimations) {
  var anims = function () {
    var out = [];
    wrap.querySelectorAll('.row').forEach(function (r) { r.getAnimations().forEach(function (a) { out.push(a); }); });
    return out;
  };
  var rate = 1, target = 1, raf = null, timer = null;
  var step = function () {
    rate += (target - rate) * 0.12;
    if (Math.abs(target - rate) < 0.02) rate = target;
    anims().forEach(function (a) { a.playbackRate = rate; });
    raf = rate === target ? null : requestAnimationFrame(step);
  };
  var go = function (t) { target = t; if (!raf) raf = requestAnimationFrame(step); };
  wrap.querySelectorAll('.rw-btn').forEach(function (b) {
    var dir = parseFloat(b.getAttribute('data-dir'));
    var holding = false;
    b.addEventListener('pointerdown', function (e) {
      holding = true; b.classList.add('held'); clearTimeout(timer); go(dir * 9);
    });
    var release = function () {
      if (!holding) return;
      holding = false; b.classList.remove('held');
      clearTimeout(timer); timer = setTimeout(function () { go(1); }, 500);
    };
    b.addEventListener('pointerup', release);
    b.addEventListener('pointerleave', release);
    b.addEventListener('pointercancel', release);
    b.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clearTimeout(timer); go(dir * 9); timer = setTimeout(function () { go(1); }, 700); }
    });
  });
}
document.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { e.i = 0; pergunta(); });
const io = new IntersectionObserver(x => $('cola').classList.toggle('on', e.tela === 'ini' && !x[0].isIntersecting && x[0].boundingClientRect.top < 0));
io.observe($('ops0'));
inicio();
}
