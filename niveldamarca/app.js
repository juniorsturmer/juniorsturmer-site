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
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch('/niveldamarca/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: corpo.toString(), keepalive: true });
      if (r.ok) return true;
    } catch {}
    await new Promise(x => setTimeout(x, 1500 * (t + 1)));
  }
  return false;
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
  const venda = !!HOTMART && !e.ex, topo = R.nota === 100, prox = ETAPAS[R.nv + 1], falta = (prox ? prox[1] : 100) - R.nota, pt = n => n === 1 ? '1 ponto' : `${n} pontos`;
  const chama = topo ? 'Sua marca chegou ao topo. O trabalho agora é não sair dele.' : prox ? `Sua marca está a ${pt(falta)} da próxima etapa.` : `Sua marca está a ${pt(falta)} do topo do índice.`;
  const cta = e.ex ? 'Descobrir o nível da minha marca' : topo ? 'Manter minha marca no topo' : 'Elevar minha marca';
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
  : e.ex ? `<div class="oferta"><button class="go buy" data-a="refaz">${cta}${seta}</button></div>`
  : `<div class="oferta" id="oferta"><p class="lead">Eu te chamo no WhatsApp e mostro como aplicar isso na sua empresa.</p><button class="go buy" data-a="chamar">${cta}${seta}</button></div>`}
</div></section>

<section class="sec claro"><div class="w"><h2>Mande pra quem <span>decide com você</span></h2>${acoes}${venda ? `<p style="margin-top:26px;text-align:center">Prefere olhar isso comigo? <button data-a="chamar" style="text-decoration:underline;font-weight:700">Me chame no WhatsApp</button></p>` : ''}<p class="leg" style="text-align:center">O diagnóstico parte só do que você respondeu. <button data-a="refaz" style="text-decoration:underline">Fazer de novo</button></p></div></section>
<div id="fixo" class="dark"><div class="w"><button class="go buy" data-a="${venda ? 'manual' : e.ex ? 'refaz' : 'oferta'}"><span>${cta}<small>${[e.ex ? 'Leva 2 minutos' : topo ? 'Sua marca em 100' : `Próxima meta: ${R.sim}`, venda ? PRECO : ''].filter(Boolean).join(' · ')}</small></span>${seta}</button></div></div>`;
  // O botão fixo entra depois da abertura e some enquanto a oferta está na tela
  let cima = true, oferta = false;
  const ve = new IntersectionObserver(x => { for (const k of x) k.target.id === 'topoR' ? cima = k.isIntersecting : oferta = k.isIntersecting; $('fixo')?.classList.toggle('on', !cima && !oferta); }, { threshold: 0 });
  ve.observe($('topoR')); ve.observe($('manual'));
  arco($('arcoR'), R.nota, 'de 100');
  mostra('res');
  mede(e.ex ? 'nivel_exemplo' : 'nivel_resultado', { indice: R.nota, etapa: ETAPAS[R.nv][0] });
}
let some;
function avisa(t) { $('msg').textContent = t; $('msg').hidden = false; clearTimeout(some); some = setTimeout(() => $('msg').hidden = true, 5000); }
$('res').onclick = async v => {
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

function pdf() {
  const d = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), R = rel, T = textos(), M = 20, L = 170;
  let y = 0;
  const cabe = h => { if (y + h > 276) { d.addPage(); y = 24; } };
  const tx = (t, tam, { b = 0, cor = '#0a0a0a', dep = 2, larg = L, x = M } = {}) => {
    d.setFont('helvetica', b ? 'bold' : 'normal').setFontSize(tam).setTextColor(cor);
    const ls = d.splitTextToSize(t, larg), a = tam * .3528 * (tam > 18 ? 1.12 : 1.42);
    for (const l of ls) { cabe(a); d.text(l, x, y); y += a; }
    y += dep;
  };
  const tit = (t, h = 40) => { y += 7; cabe(h); tx(t, 17, { b: 1, dep: 2 }); };
  d.setFillColor('#0a0a0a').rect(0, 0, 210, 84, 'F');
  y = 22; tx(`Índice de maturidade da marca · ${R.emp}`, 11, { cor: '#cfcdc8', dep: 7 });
  tx(ETAPAS[R.nv][0], 34, { b: 1, cor: '#ffffff', dep: -5 });
  tx(ETAPAS[R.nv][2], 11, { cor: '#cfcdc8' });
  d.setFont('helvetica', 'bold').setFontSize(50).setTextColor('#d0ff0d').text(String(R.nota), M, 73);
  y = 62; tx(R.tipo[1], 14, { b: 1, cor: '#ffffff', x: 62, larg: 128, dep: 0 }); tx(R.tipo[2], 11, { cor: '#cfcdc8', x: 62, larg: 128 });
  y = 88; tit('O que as suas respostas mostram'); T.leitura.forEach(p => tx(p, 10.5));
  tit('Os seis pontos da marca');
  PILARES.forEach((p, i) => {
    const [fx, k] = faixa(R.s[i]); cabe(19);
    d.setFont('helvetica', 'bold').setFontSize(11).setTextColor('#0a0a0a').text(p.n, M, y);
    d.text(`${R.s[i]} · ${fx}`, M + L, y, { align: 'right' });
    d.setFillColor('#e9e8e4').rect(M, y + 2, L, 2, 'F'); d.setFillColor('#0a0a0a').rect(M, y + 2, Math.max(3, L * R.s[i] / 100), 2, 'F');
    y += 9; tx(p[k], 10, { cor: '#5c5b58', dep: 4 });
  });
  tit(T.gargalo, 50); T.provas.forEach(p => tx('Sua resposta: ' + p, 10.5, { b: 1 })); tx(PILARES[R.fraco].custo, 10.5);
  tit('O que aparece quando eu cruzo tudo'); R.cruza.forEach(c => { cabe(26); tx(c[1], 12, { b: 1, dep: 0 }); tx(c[2], 10.5, { dep: 4 }); });
  tit('Por onde eu começaria', 50); T.ordem.forEach((p, i) => { cabe(14); tx(`${i + 1}. ${PILARES[p].n}`, 12, { b: 1, dep: 0 }); tx(PILARES[p].faz, 10.5, { dep: 3 }); });
  y += 2; tx('Este diagnóstico parte só do que você respondeu. Uma análise completa também ouve clientes, equipe e mercado.', 9, { cor: '#5c5b58' });
  y += 1; if (R.sim > R.nota) tx(`Simulação: com esses três pontos em um nível forte, o índice iria de ${R.nota} pra ${R.sim}.`, 10.5, { b: 1, dep: 3 }); cabe(30); d.setFillColor('#0a0a0a').rect(M, y, L, 30, 'F'); y += 11;
  tx(HOTMART ? MANUAL : 'Quer ajuda pra aplicar?', 15, { b: 1, cor: '#d0ff0d', x: M + 8, larg: 154, dep: 0 }); tx(HOTMART ? 'O passo a passo pra elevar o índice, começando pelos seus três pontos.' : 'Fale comigo em juniorsturmer.com.br/contato', 10.5, { cor: '#ffffff', x: M + 8, larg: 154 });
  const n = d.getNumberOfPages();
  for (let i = 1; i <= n; i++) { d.setPage(i).setFont('helvetica', 'normal').setFontSize(9).setTextColor('#5c5b58').text('Junior Sturmer · juniorsturmer.com.br', M, 288); d.text(`${i} de ${n}`, M + L, 288, { align: 'right' }); }
  return d.output('blob');
}

$('exemplo').onclick = () => {
  e = { tela: 'res', i: 0, mom: 2, r: [1, 2, 1, 2, [0, 2, 3], 1, 1, 2, 1, 3, 1, 1], perf: { seg: 'Serviços', tam: '11 a 50', pap: 'Marketing' }, c: { emp: 'Exemplo' }, ex: 1, t0: 0, seg: 0, v: 5 };
  resultado();
};
// Página de entrada
arco($('arcoEx'), 50, 'Em estruturação');
$('minEx').innerHTML = PILARES.map((p, i) => `<div class="${i === 5 ? 'l' : ''}">${p.n}<i style="--v:${[50, 50, 50, 50, 67, 33][i]}%"></i><span>${[50, 50, 50, 50, 67, 33][i]}</span></div>`).join('');
$('seis').innerHTML = PILARES.map(p => `<div><h3>${p.n}</h3><p>${p.q}</p></div>`).join('');
$('logos').innerHTML = [0, 1].map(k => LOGOS.map(l => `<img src="img/${l[0]}.webp" width="400" height="400" alt="${k ? '' : 'Identidade visual ' + l[1]}">`).join('')).join('');
document.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { e.i = 0; pergunta(); });
const io = new IntersectionObserver(x => $('cola').classList.toggle('on', e.tela === 'ini' && !x[0].isIntersecting && x[0].boundingClientRect.top < 0));
io.observe($('ops0'));
inicio();
}
