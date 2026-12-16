/* Leitor leve de planilhas para o painel: .xlsx (zip + XML) e .csv, sem biblioteca externa.
   Usa DecompressionStream do próprio navegador. Devolve { abas: { nome: [[célula, ...], ...] } }.
   Datas formatadas como número de série do Excel chegam como número; quem interpreta é o servidor. */
(function (g) {
  'use strict';

  function u16(v, o) { return v.getUint16(o, true); }
  function u32(v, o) { return v.getUint32(o, true); }

  async function inflar(bytes) {
    const ds = new DecompressionStream('deflate-raw');
    const buf = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
    return new Uint8Array(buf);
  }

  // lê o diretório central do zip e devolve { caminho: Promise<texto> } sob demanda
  function abrirZip(buffer) {
    const v = new DataView(buffer);
    let fim = -1;
    for (let k = buffer.byteLength - 22; k >= Math.max(0, buffer.byteLength - 70000); k--) {
      if (u32(v, k) === 0x06054b50) { fim = k; break; }
    }
    if (fim < 0) throw new Error('O arquivo não é uma planilha .xlsx válida');
    const total = u16(v, fim + 10);
    let p = u32(v, fim + 16);
    const arquivos = {};
    const dec = new TextDecoder('utf-8');
    for (let k = 0; k < total; k++) {
      if (u32(v, p) !== 0x02014b50) break;
      const metodo = u16(v, p + 10);
      const tamC = u32(v, p + 20);
      const nN = u16(v, p + 28), nE = u16(v, p + 30), nC = u16(v, p + 32);
      const local = u32(v, p + 42);
      const nome = dec.decode(new Uint8Array(buffer, p + 46, nN));
      arquivos[nome] = { metodo, tamC, local };
      p += 46 + nN + nE + nC;
    }
    return async function ler(nome) {
      const a = arquivos[nome];
      if (!a) return null;
      const nN = u16(v, a.local + 26), nE = u16(v, a.local + 28);
      const ini = a.local + 30 + nN + nE;
      const bruto = new Uint8Array(buffer, ini, a.tamC);
      const bytes = a.metodo === 0 ? bruto : await inflar(bruto);
      return dec.decode(bytes);
    };
  }

  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  function desescapar(s) {
    return String(s).replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => {
      if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
      return ENT[e.toLowerCase()] || m;
    });
  }
  const textos = (xml) => { let out = ''; const re = /<(?:\w+:)?t\b[^>]*>([\s\S]*?)<\/(?:\w+:)?t>/g; let m; while ((m = re.exec(xml))) out += m[1]; return desescapar(out); };
  function coluna(ref) {
    const letras = (String(ref).match(/^[A-Z]+/) || ['A'])[0];
    let n = 0;
    for (const c of letras) n = n * 26 + (c.charCodeAt(0) - 64);
    return n - 1;
  }

  async function lerXlsx(buffer) {
    const ler = abrirZip(buffer);
    const wb = await ler('xl/workbook.xml');
    if (!wb) throw new Error('Planilha sem abas');
    const rels = (await ler('xl/_rels/workbook.xml.rels')) || '';
    const alvo = {};
    rels.replace(/<Relationship\b([^>]*)\/?>/g, (m, at) => {
      const id = (at.match(/\bId="([^"]+)"/) || [])[1];
      const t = (at.match(/\bTarget="([^"]+)"/) || [])[1];
      if (id && t) alvo[id] = t.replace(/^\/?xl\//, '').replace(/^\//, '');
      return m;
    });
    const compartilhadas = [];
    const ss = await ler('xl/sharedStrings.xml');
    if (ss) { const re = /<si\b[^>]*>([\s\S]*?)<\/si>/g; let m; while ((m = re.exec(ss))) compartilhadas.push(textos(m[1])); }
    const abas = {};
    const reAba = /<sheet\b([^>]*)\/?>/g;
    let ma;
    while ((ma = reAba.exec(wb))) {
      const nome = desescapar((ma[1].match(/\bname="([^"]*)"/) || [])[1] || `Aba ${Object.keys(abas).length + 1}`);
      const rid = (ma[1].match(/\br:id="([^"]+)"/) || ma[1].match(/\bid="([^"]+)"/) || [])[1];
      const caminho = `xl/${alvo[rid] || ''}`;
      const xml = await ler(caminho);
      if (!xml) continue;
      const linhas = [];
      // linha vazia vem como <row r="2"/>: sem tratar isso, a linha seguinte "subia" uma posição
      const reLinha = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;
      let ml;
      while ((ml = reLinha.exec(xml))) {
        const r = Number((ml[1].match(/\br="(\d+)"/) || [])[1]) || linhas.length + 1;
        const linha = [];
        const reCel = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
        let mc;
        let pos = 0;
        while ((mc = reCel.exec(ml[2] || ''))) {
          const at = mc[1];
          const ref = (at.match(/\br="([A-Z]+)\d+"/) || [])[1];
          const col = ref ? coluna(ref) : pos;
          pos = col + 1;
          const tipo = (at.match(/\bt="([^"]+)"/) || [])[1] || 'n';
          const corpo = mc[2] || '';
          const vv = (corpo.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
          let valor = '';
          if (tipo === 's') valor = compartilhadas[Number(vv)] ?? '';
          else if (tipo === 'inlineStr') valor = textos(corpo);
          else if (tipo === 'str' || tipo === 'e') valor = desescapar(vv || '');
          else if (tipo === 'b') valor = vv === '1';
          else if (vv !== undefined) { const num = Number(vv); valor = Number.isFinite(num) ? num : desescapar(vv); }
          linha[col] = valor;
        }
        for (let k = 0; k < linha.length; k++) if (linha[k] === undefined) linha[k] = '';
        linhas[r - 1] = linha;
      }
      for (let k = 0; k < linhas.length; k++) if (!linhas[k]) linhas[k] = [];
      abas[nome] = linhas;
    }
    return { abas };
  }

  function lerCsv(texto) {
    texto = String(texto).replace(/^﻿/, '');
    const primeira = texto.split(/\r?\n/)[0] || '';
    const sep = (primeira.match(/;/g) || []).length > (primeira.match(/,/g) || []).length ? ';' : primeira.includes('\t') && !primeira.includes(',') ? '\t' : ',';
    const linhas = [];
    let linha = [], campo = '', aspas = false;
    for (let k = 0; k < texto.length; k++) {
      const c = texto[k];
      if (aspas) {
        if (c === '"' && texto[k + 1] === '"') { campo += '"'; k++; }
        else if (c === '"') aspas = false;
        else campo += c;
      } else if (c === '"') aspas = true;
      else if (c === sep) { linha.push(campo); campo = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && texto[k + 1] === '\n') k++;
        linha.push(campo); linhas.push(linha); linha = []; campo = '';
      } else campo += c;
    }
    if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
    return linhas;
  }

  async function lerArquivo(arquivo) {
    const nome = String(arquivo.name || '').toLowerCase();
    if (nome.endsWith('.csv') || nome.endsWith('.tsv') || nome.endsWith('.txt')) return { abas: { [arquivo.name]: lerCsv(await arquivo.text()) } };
    return lerXlsx(await arquivo.arrayBuffer());
  }

  g.Planilha = { lerArquivo, lerXlsx, lerCsv };
})(typeof window !== 'undefined' ? window : globalThis);
