// Formatos de matéria do blog "Além do Logo".
// Cada categoria tem um formato próprio de diagramação. O texto continua sendo
// markdown comum: o formato só reorganiza os blocos (títulos, listas, citações,
// parágrafos com título em negrito) e cada um ganha um desenho diferente no CSS
// (assets/blog-formatos.css).
//
// Para trocar o formato de um artigo específico, use o campo "Formato" no painel
// (no arquivo: formato: guia). Vazio ou "Automático" segue a categoria.

import { marked } from 'marked';

export const FORMATOS = {
  ensaio:     { nome: 'Ensaio',     desc: 'Leitura longa com índice lateral, capitular e lições numeradas.' },
  manifesto:  { nome: 'Manifesto',  desc: 'Tipográfico, frases curtas em destaque e citação em faixa escura.' },
  guia:       { nome: 'Guia',       desc: 'Passo a passo com cards para marcar, regra de ouro e próximo passo.' },
  visual:     { nome: 'Visual',     desc: 'Capa em tela cheia, títulos na margem e amostras de cor.' },
  reportagem: { nome: 'Reportagem', desc: 'Abertura de revista, citação na margem e fontes citadas no fim.' },
  diario:     { nome: 'Diário',     desc: 'Bastidores em linha do tempo, nota colada e assinatura.' },
};

export const FORMATO_POR_CATEGORIA = {
  'Branding': 'ensaio',
  'Posicionamento': 'manifesto',
  'Estratégia': 'guia',
  'Identidade visual': 'visual',
  'Negócios': 'reportagem',
  'Bastidores': 'diario',
};

// textos dos formatos em cada idioma
export const FMT_TXT = {
  pt: {
    nesteArtigo: 'Neste artigo', nesteGuia: 'Neste guia', guia: 'Guia prático',
    passos: 'passos práticos', secoes: 'partes', minLeitura: 'min de leitura',
    marque: 'Marque o que você já fez', de: 'de', feitos: 'feitos', marcar: 'Marcar como feito',
    regra: 'Regra de ouro', proximo: 'Próximo passo', fontes: 'Fontes citadas', nota: 'Anotação',
    bastidores: 'Direto dos bastidores', assina: 'Junior', cidade: 'Cascavel, PR',
  },
  en: {
    nesteArtigo: 'In this article', nesteGuia: 'In this guide', guia: 'Practical guide',
    passos: 'practical steps', secoes: 'parts', minLeitura: 'min read',
    marque: 'Tick off what you have done', de: 'of', feitos: 'done', marcar: 'Mark as done',
    regra: 'Golden rule', proximo: 'Next step', fontes: 'Sources cited', nota: 'Note',
    bastidores: 'From behind the scenes', assina: 'Junior', cidade: 'Cascavel, Brazil',
  },
};

const slugify = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const tiraTags = (s) => String(s).replace(/<[^>]+>/g, '');
const dois = (n) => String(n).padStart(2, '0');
// "**Um tom só**, com código definido" -> título "Um tom só" e texto "Com código definido"
const limpaResto = (h) => String(h).replace(/^\s*[,;:.\u2013-]\s*/, '').replace(/^([a-zà-ú])/, (c) => c.toUpperCase());

// aceita a chave (guia), o nome (Guia) ou "Automático"
export function resolveFormato(valor, catPt) {
  const v = slugify(valor || '');
  if (v && FORMATOS[v]) return v;
  const porNome = Object.keys(FORMATOS).find((k) => slugify(FORMATOS[k].nome) === v);
  if (porNome) return porNome;
  return FORMATO_POR_CATEGORIA[catPt] || 'ensaio';
}

// [cor #81D8D0 Tiffany Blue] vira uma amostra de cor
const RE_COR = /\[cor\s+(#[0-9a-f]{3,8})\s*([^\]]*)\]/gi;
const soCores = (txt) => txt.trim() && txt.replace(RE_COR, '').trim() === '';
function amostras(txt) {
  const chips = [...txt.matchAll(RE_COR)].map(([, hex, nome]) => {
    const h = hex.toUpperCase();
    return `<span class="cor" style="--c:${h}"><i aria-hidden="true"></i><span><b>${nome.trim() || h}</b><code>${h}</code></span></span>`;
  });
  return `<div class="cores">${chips.join('')}</div>`;
}

// ---------- 1. markdown em blocos classificados ----------
function blocos(md) {
  const tokens = marked.lexer(md);
  const render = (t) => marked.parser(Object.assign([t], { links: tokens.links }));
  const out = [];
  for (const t of tokens) {
    if (t.type === 'space') continue;
    if (t.type === 'heading' && t.depth <= 2) {
      out.push({ k: 'h2', inner: marked.parseInline(t.text), texto: t.text });
      continue;
    }
    if (t.type === 'paragraph') {
      if (soCores(t.text)) { out.push({ k: 'cores', html: amostras(t.text) }); continue; }
      const html = render(t);
      const m = html.match(/^<p><strong>([\s\S]*?)<\/strong>\s*([\s\S]+?)<\/p>\s*$/);
      if (m && tiraTags(m[2]).trim().length > 2 && !/^<img/.test(m[2].trim())) {
        out.push({ k: 'lead', titulo: m[1].replace(/[.:]\s*$/, ''), texto: limpaResto(m[2]), html });
        continue;
      }
      const curto = tiraTags(html).trim();
      // primeiro parágrafo longo pode ganhar capitular
      if (!out.length && curto.length >= 180) { out.push({ k: 'p', html: html.replace(/^<p>/, '<p class="abre">') }); continue; }
      const frase = out.length > 0 && curto.length > 0 && curto.length <= 80 && !/[:,]$/.test(curto) && !/<a |<img/.test(html);
      out.push({ k: frase ? 'frase' : 'p', html: frase ? html.replace(/^<p>/, '<p class="frase">') : html });
      continue;
    }
    if (t.type === 'list') {
      let html = render(t);
      const itens = t.items.map((i) => i.text.trim());
      const comTitulo = itens.length > 1 && itens.every((x) => /^\*\*[^*]+\*\*/.test(x));
      if (comTitulo) {
        html = html.replace(/<li>\s*(?:<p>)?\s*<strong>([\s\S]*?)<\/strong>\s*([\s\S]*?)\s*(?:<\/p>)?\s*<\/li>/g,
          (_, ti, tx) => `<li><span class="li-t">${ti.replace(/[.:]\s*$/, '')}</span><span class="li-x">${limpaResto(tx.replace(/<\/?p>/g, ' ').trim())}</span></li>`);
        html = html.replace(/^<(ol|ul)([^>]*)>/, '<$1$2 class="lista-t">');
      }
      out.push({ k: t.ordered ? (comTitulo ? 'olT' : 'ol') : (comTitulo ? 'ulT' : 'ul'), html, n: t.items.length });
      continue;
    }
    if (t.type === 'blockquote') { out.push({ k: 'quote', html: render(t) }); continue; }
    if (t.type === 'hr') { out.push({ k: 'hr', html: '<hr>' }); continue; }
    out.push({ k: 'outro', html: render(t) });
  }
  return out;
}

// parágrafos seguidos com título em negrito viram um grupo de blocos.
// Um parágrafo sozinho começando em negrito continua parágrafo comum,
// a menos que venha acompanhado de amostras de cor.
function agrupaBlocos(lista) {
  const out = [];
  for (let i = 0; i < lista.length; i++) {
    const b = lista[i];
    if (b.k !== 'lead') { out.push(b); continue; }
    const itens = [];
    while (i < lista.length && lista[i].k === 'lead') {
      const item = lista[i];
      const cores = lista[i + 1] && lista[i + 1].k === 'cores' ? lista[++i].html : '';
      itens.push({ item, cores });
      i++;
    }
    i--;
    if (itens.length === 1 && !itens[0].cores) { out.push({ k: 'p', html: itens[0].item.html }); continue; }
    const grupo = itens.map(({ item, cores }) => `<div class="bloco${cores ? ' tem-cor' : ''}">${cores ? `<div class="bloco-cor">${cores}</div>` : ''}<div class="bloco-tx"><h3 class="bloco-t">${item.titulo}</h3><p>${item.texto}</p></div></div>`);
    out.push({ k: 'blocos', html: `<div class="blocos" data-n="${grupo.length}">${grupo.join('')}</div>` });
  }
  return out;
}

// ---------- 2. monta o corpo de cada formato ----------
export function montaCorpo(md, fmt, lang) {
  const T = FMT_TXT[lang] || FMT_TXT.pt;
  const lista = agrupaBlocos(blocos(md));

  // títulos de seção: id, número e índice
  const ids = {};
  const toc = [];
  let n = 0;
  for (const b of lista) {
    if (b.k !== 'h2') continue;
    n++;
    let inner = b.inner;
    let num = n;
    const m = tiraTags(inner).match(/^\s*(\d{1,2})[.)]\s+/);
    if (m) { num = +m[1]; inner = inner.replace(/^(\s*)(\d{1,2})[.)]\s+/, '$1'); }
    let id = slugify(tiraTags(inner)) || 'secao';
    if (ids[id]) id += '-' + (++ids[id]); else ids[id] = 1;
    b.id = id; b.num = num; b.inner = inner;
    b.html = `<h2 id="${id}" data-n="${dois(num)}">${inner}</h2>`;
    toc.push({ id, num, titulo: tiraTags(inner) });
  }

  // quantos passos práticos o artigo tem (listas numeradas com título)
  const passos = lista.filter((b) => b.k === 'olT').reduce((s, b) => s + b.n, 0);

  // rótulos de citação por formato
  const quote = (b) => {
    const comAutor = (b.html.match(/<p[ >]/g) || []).length > 1;
    if (fmt === 'guia') return b.html.replace('<blockquote>', comAutor ? '<blockquote class="regra cita">' : `<blockquote class="regra"><span class="q-k">${T.regra}</span>`);
    if (fmt === 'diario') return `<div class="nota">${comAutor ? '' : `<span class="q-k">${T.nota}</span>`}${b.html}</div>`;
    if (fmt === 'visual') return `<figure class="chip-q">${b.html}<figcaption><b>Além do Logo</b><code>#D0FF0D</code></figcaption></figure>`;
    if (fmt === 'reportagem') return b.html.replace('<blockquote>', '<blockquote class="puxada">');
    return b.html;
  };
  const html1 = (b) => (b.k === 'quote' ? quote(b) : b.html);

  // seções: o que vem antes do primeiro título é a abertura
  const secoes = [{ h: null, itens: [] }];
  for (const b of lista) {
    if (b.k === 'h2') secoes.push({ h: b, itens: [] });
    else secoes[secoes.length - 1].itens.push(b);
  }
  const plano = () => lista.map(html1).join('\n');
  let html;

  if (fmt === 'guia') {
    let passoN = 0;
    const comPassos = (b) => {
      if (b.k !== 'olT') return html1(b);
      const li = b.html.replace(/<li>/g, () => {
        passoN++;
        return `<li data-passo="${passoN}"><button type="button" class="passo-ck" aria-pressed="false" aria-label="${T.marcar}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>`;
      });
      return `<div class="passos" data-total="${b.n}"><div class="passos-hd"><span>${T.marque}</span><b><span class="passos-n">0</span> ${T.de} ${b.n} ${T.feitos}</b><i class="passos-bar" aria-hidden="true"><i></i></i></div>${li}</div>`;
    };
    const partes = secoes.map((s, i) => {
      const corpo = (s.h ? s.h.html + '\n' : '') + s.itens.map(comPassos).join('\n');
      const ultima = i === secoes.length - 1 && s.h && secoes.length > 2;
      return ultima ? `<section class="acao"><span class="acao-k">${T.proximo}</span>${corpo}</section>` : corpo;
    });
    html = partes.join('\n');
  } else if (fmt === 'visual') {
    html = secoes.map((s) => {
      if (!s.h && !s.itens.length) return '';
      const c = s.itens.map(html1).join('\n');
      return s.h
        ? `<section class="sec"><div class="sec-h">${s.h.html}</div><div class="sec-c">${c}</div></section>`
        : `<section class="sec sec-intro"><div class="sec-c">${c}</div></section>`;
    }).join('\n');
  } else if (fmt === 'diario') {
    // a linha do tempo termina num separador (---) ou, se a última parte tiver
    // mais de um parágrafo, o último vira o fecho assinado
    let fecho = [];
    const ult = secoes[secoes.length - 1];
    const hr = ult.itens.findIndex((b) => b.k === 'hr');
    if (hr >= 0) { fecho = ult.itens.slice(hr + 1); ult.itens = ult.itens.slice(0, hr); }
    else if (ult.h && ult.itens.filter((b) => b.k === 'p' || b.k === 'frase').length > 1 && ['p', 'frase'].includes(ult.itens[ult.itens.length - 1].k)) fecho = [ult.itens.pop()];
    const abre = secoes[0].itens.map(html1).join('\n');
    const etapas = secoes.slice(1).map((s) => `<section class="etapa" id="etapa-${s.h.id}"><span class="etapa-n" aria-hidden="true">${s.h.num}</span><div class="etapa-c">${s.h.html}\n${s.itens.map(html1).join('\n')}</div></section>`).join('\n');
    const fim = fecho.length ? `<div class="fecho">${fecho.map(html1).join('\n')}<p class="assina">${T.assina}<span>${T.cidade}</span></p></div>` : `<p class="assina">${T.assina}<span>${T.cidade}</span></p>`;
    html = `${abre}\n${etapas ? `<div class="linha">${etapas}</div>\n` : ''}${fim}`;
  } else {
    html = plano();
  }

  return { html, toc, passos };
}

// fontes externas citadas no texto (usado na reportagem)
export function fontesCitadas(html, lang) {
  const T = FMT_TXT[lang] || FMT_TXT.pt;
  const vistos = new Set();
  const itens = [];
  for (const [, href, txt] of html.matchAll(/<a href="(https?:\/\/(?!(?:www\.)?juniorsturmer\.com\.br)[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    if (vistos.has(href)) continue;
    vistos.add(href);
    let host = href;
    try { host = new URL(href).hostname.replace(/^www\./, ''); } catch (e) {}
    const t = tiraTags(txt).trim();
    itens.push(`<li><a href="${href}" target="_blank" rel="noopener"><b>${host}</b><span>${t.charAt(0).toUpperCase() + t.slice(1)}</span></a></li>`);
  }
  return itens.length ? `<aside class="fontes" aria-label="${T.fontes}"><span class="fontes-k">${T.fontes}</span><ol>${itens.join('')}</ol></aside>` : '';
}
