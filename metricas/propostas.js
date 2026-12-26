/* Painel de métricas | Propostas
   Gerador de proposta comercial: marca uma ou mais soluções (várias viram um só projeto), preenche (ou não)
   cliente e empresa, ajusta escopo, investimento, pagamento e prazo, e baixa um PDF A4 único com 3 páginas:
   capa, sobre mim (foto, trajetória e grid das marcas do site; opcional) e proposta.
   O PDF sai do navegador (jsPDF, carregado só quando o editor abre, de /metricas/vendor/, atrás da senha).
   A mesma montagem desenha a prévia na tela e o PDF, então o que aparece é o que sai.
   Dados salvos via /api/painel/propostas/*. */
(function () {
  'use strict';
  const P = window.PAINEL;
  if (!P) return;
  const { $, esc, n, ymdLocal } = P.h;

  P.ICO.proposta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 15.5h6M9 19h3"/></svg>';

  // ---------- soluções (texto base das páginas de serviço do site) ----------
  const SOLUCOES = {
    identidade: {
      nome: 'Identidade visual', titulo: 'Projeto de Identidade Visual',
      apresentacao: 'Logo, cores, tipografia e todo o sistema visual da sua marca, construídos a partir da estratégia do negócio. Uma identidade à altura do que a empresa já é, pronta pra crescer junto com ela. Toda identidade que eu crio parte do negócio: se a empresa já tem estratégia definida, eu parto dela. Se não tem, fazemos juntos uma etapa estratégica antes do início do projeto. É isso que faz a identidade durar.',
      itens: [
        'Logo e variações: versões do logo para cada uso, do digital à frota',
        'Paleta de cores e tipografia: as cores e as fontes que dão personalidade à marca',
        'Elementos gráficos de apoio: grafismos, ícones, padrões e estilo de imagem',
        'Aplicações: papelaria, digital, redes, frota, embalagem, fachada, uniforme ou o que o negócio pedir',
        'Manual de marca: o guia para equipe e fornecedores usarem a marca do jeito certo',
      ],
      etapas: [
        'Imersão: mergulho no seu negócio, no seu cliente e no seu mercado',
        'Construção: desenvolvo o sistema visual e apresento cada etapa pra você',
        'Ajustes: refinamos juntos a partir do seu retorno',
        'Entrega: tudo organizado e pronto pra usar, com orientação pra equipe',
      ],
    },
    diagnostico: {
      nome: 'Diagnóstico de marca', titulo: 'Projeto de Diagnóstico de Marca',
      apresentacao: 'Antes de mudar o logo, o site ou a campanha, vale entender o que está acontecendo com a sua marca. O diagnóstico mostra como ela é vista, onde está perdendo oportunidade e por onde começar. Você recebe um relatório claro, sem enrolação, com o que está funcionando, o que está travando e uma lista de prioridades.',
      itens: [
        'O negócio: modelo, momento, objetivos e o que os sócios esperam da marca',
        'O cliente: como ele enxerga a empresa, por que compra e por que deixaria de comprar',
        'A equipe: como quem está dentro entende e comunica a marca',
        'O mercado: como os concorrentes se posicionam e onde existe espaço livre',
        'Os pontos de contato: site, redes, material comercial, ponto de venda, frota, atendimento',
      ],
      etapas: [
        'Conversa inicial: para entender o momento da empresa',
        'Entrevistas: com sócios, liderança, equipe e clientes',
        'Análise: do mercado e dos pontos de contato',
        'Apresentação: do diagnóstico e das prioridades',
      ],
    },
    estrategia: {
      nome: 'Estratégia e posicionamento de marca', titulo: 'Projeto de Estratégia e Posicionamento de Marca',
      apresentacao: 'A estratégia de marca define o que a sua empresa defende, pra quem fala e como se diferencia, e vira o norte de todas as decisões de marca e comunicação. Você recebe um documento de estratégia de marca, apresentado e explicado pra você e para a liderança, pronto pra guiar identidade visual, comunicação, comercial e marketing.',
      itens: [
        'Posicionamento: o lugar que a marca ocupa na cabeça do cliente e por que ela é a escolha certa',
        'Proposta de valor: o que você entrega que o cliente valoriza e o concorrente não entrega igual',
        'Territórios de marca: os temas que a marca pode ocupar com legitimidade, no conteúdo, nos eventos e nas parcerias',
        'Público: quem é o cliente que importa, o que ele busca e como decide',
        'Tom de voz e mensagens: como a marca fala e o que ela precisa repetir sempre',
        'Arquitetura de marca: como organizar produtos, unidades e marcas para crescer sem virar bagunça',
      ],
      etapas: [
        'Imersão: mergulho no seu negócio, no seu cliente e no seu mercado',
        'Construção: desenvolvo a estratégia e apresento cada etapa pra você',
        'Apresentação: alinhamento com você e com a liderança',
        'Entrega: documento final pronto pra guiar as decisões de marca',
      ],
    },
    experiencias: {
      nome: 'Experiências de marca', titulo: 'Projeto de Experiências de Marca',
      apresentacao: 'Eventos, feiras, ações com clientes e ativações que fazem as pessoas viverem a marca. Eu construo a experiência junto com a sua equipe, do conceito à direção criativa, para que tudo saia fiel à marca.',
      itens: [
        'Conceito e planejamento: a ideia central, o objetivo e o público da experiência',
        'Eventos próprios: do formato à identidade do evento',
        'Feiras: conceito da presença da marca e do estande',
        'Relacionamento com clientes: ações, encontros e momentos que fortalecem a relação',
        'Ativações e collabs: parcerias e ações que colocam a marca em lugares inesperados',
        'Direção criativa: a orientação que a equipe e os fornecedores seguem na produção',
      ],
      etapas: [
        'Imersão: entendimento do objetivo, do público e do momento da marca',
        'Conceito: a ideia central e o planejamento da experiência',
        'Direção criativa: acompanhamento junto à equipe e aos fornecedores',
        'Entrega: a experiência no ar, fiel ao que foi planejado',
      ],
    },
    personalizada: { nome: 'Projeto sob medida', titulo: 'Projeto sob medida', apresentacao: '', itens: [], etapas: [] },
  };
  const ORDEM_SOL = ['identidade', 'diagnostico', 'estrategia', 'experiencias', 'personalizada'];
  const PAGAMENTOS = ['50% para iniciar o projeto e 50% após a aprovação e conclusão', 'À vista via Pix', 'Em até 3x no boleto'];
  const OBS_PADRAO = 'Em todas as etapas, você fala direto comigo.';

  // ---------- estado ----------
  const ESTADO = { modo: 'lista', lista: null, real: true, carregando: false, msg: '', form: null, salvando: false, jsPDF: null, erroPdf: '', cabe: true, confirmar: '' };
  const lembrar = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } return ''; };
  const hojeYmd = () => ymdLocal(new Date());

  // ---------- mais de uma solução: um só projeto ----------
  // Ordem lógica do projeto (o que vem antes prepara o que vem depois).
  const ORDEM_PROJETO = ['diagnostico', 'estrategia', 'identidade', 'experiencias'];
  const COMBO = {
    diagnostico: { curto: 'Diagnóstico', grupo: 'Diagnóstico de marca', papel: 'O diagnóstico mostra como a marca é vista hoje, onde perde oportunidade e por onde começar.', fase: 'Diagnóstico: entrevistas e análise de como a marca é vista hoje' },
    estrategia: { curto: 'Estratégia', grupo: 'Estratégia e posicionamento', papel: 'A estratégia define o que a marca defende, pra quem fala e como se diferencia.', fase: 'Estratégia: posicionamento, proposta de valor e tom de voz' },
    identidade: { curto: 'Identidade Visual', grupo: 'Identidade visual', papel: 'A identidade visual traduz tudo isso em logo, cores, tipografia e um sistema visual à altura da empresa.', fase: 'Identidade visual: construção do sistema visual, com apresentação de cada etapa' },
    experiencias: { curto: 'Experiências de Marca', grupo: 'Experiências de marca', papel: 'As experiências levam a marca para eventos, feiras e ações em que o cliente vive a marca na prática.', fase: 'Experiências: conceito e direção criativa das ações de marca' },
  };
  const listaE = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`);
  const servicosDe = (f) => {
    const xs = (Array.isArray(f.servicos) && f.servicos.length ? f.servicos : [f.servico || 'identidade']).filter((k) => SOLUCOES[k]);
    return xs.length ? xs : ['identidade'];
  };
  // textos padrão para o conjunto de soluções marcadas
  function padrao(servicos) {
    if (servicos.length === 1) { const s = SOLUCOES[servicos[0]]; return { titulo: s.titulo, apresentacao: s.apresentacao, itens: s.itens.join('\n'), etapas: s.etapas.join('\n') }; }
    const xs = ORDEM_PROJETO.filter((k) => servicos.includes(k));
    const nomes = xs.map((k) => COMBO[k].curto);
    const ultimo = xs[xs.length - 1];
    const titulo = `Projeto de ${listaE(nomes)}${['diagnostico', 'estrategia'].includes(ultimo) ? ' de Marca' : ''}`;
    const apresentacao = `Um projeto único, em que uma frente prepara a outra. ${xs.map((k) => COMBO[k].papel).join(' ')} Tudo conduzido por mim, do começo ao fim, para que a marca saia coerente em cada ponto de contato.`;
    // com 3 ou mais frentes, os itens entram só com o título, para a página continuar legível
    const itens = xs.map((k) => [`# ${COMBO[k].grupo}`, ...SOLUCOES[k].itens.map((it) => (xs.length >= 3 ? it.split(':')[0] : it))].join('\n')).join('\n');
    const etapas = ['Imersão: mergulho no seu negócio, no seu cliente e no seu mercado', ...xs.map((k) => COMBO[k].fase), 'Entrega: tudo organizado e pronto pra usar, com orientação pra equipe'].join('\n');
    return { titulo, apresentacao, itens, etapas };
  }

  const ANO_INICIO = 2015; // começo no design e na construção de marcas
  const anosDe = (f) => Math.max(1, Number((f.data || hojeYmd()).slice(0, 4)) - ANO_INICIO);
  const SOBRE_TITULO = 'Aprendi marca construindo negócio.';
  const SOBRE_TEXTO = 'Sou Junior Sturmer, publicitário e estrategista de marca. Comecei no varejo, aprendi design sozinho e há {anos} anos atuo com design e construção de marcas, passando pela direção de arte em agência. Desde 2019 construo e conduzo o marketing e o branding da TruckPag, fintech que nasceu sem investidor e hoje movimenta mais de R$ 2 bilhões por ano. Hoje levo esse olhar de negócio para empresas de todo o Brasil.';

  function novaProposta(servico) {
    const servicos = [servico || 'identidade'];
    const d = padrao(servicos);
    return {
      id: null, numero: '', servico: servicos[0], servicos, cliente: '', empresa: '', contatoId: '', sincCrm: true,
      tituloCapa: 'Proposta', nomeServico: d.titulo, capaImg: '',
      incluirSobre: true, sobreTitulo: SOBRE_TITULO, sobreTexto: SOBRE_TEXTO,
      apresentacao: d.apresentacao, itens: d.itens, etapas: d.etapas, observacao: OBS_PADRAO,
      investimento: '', pagamento: PAGAMENTOS[0], prazo: '', data: hojeYmd(), validade: 15,
      rodape: lembrar('pp_rodape') || 'juniorsturmer.com.br', instagram: '@juniorsturmer',
    };
  }
  // marcar ou desmarcar uma solução. "Sob medida" não se mistura com as outras.
  // Só troca os textos que ainda estão iguais ao padrão do conjunto anterior (o que você editou fica).
  function alternarSolucao(k) {
    const f = ESTADO.form;
    const ant = servicosDe(f);
    let novos;
    if (k === 'personalizada') novos = ['personalizada'];
    else if (ant.includes(k)) novos = ant.filter((x) => x !== k);
    else novos = [...ant.filter((x) => x !== 'personalizada'), k];
    if (!novos.length) return;
    novos = ORDEM_SOL.filter((x) => novos.includes(x));
    const a = padrao(ant), b = padrao(novos);
    const igual = (campo, pad) => !String(f[campo] || '').trim() || String(f[campo]).trim() === pad.trim();
    if (igual('nomeServico', a.titulo) || (ant.length === 1 && igual('nomeServico', SOLUCOES[ant[0]].nome))) f.nomeServico = b.titulo;
    if (igual('apresentacao', a.apresentacao)) f.apresentacao = b.apresentacao;
    if (igual('itens', a.itens)) f.itens = b.itens;
    if (igual('etapas', a.etapas)) f.etapas = b.etapas;
    f.servicos = novos; f.servico = novos[0];
  }

  // ---------- formatação ----------
  const MESES_L = P.h.MESES_L;
  const dataBR = (ymd) => { if (!ymd) return ''; const [a, m, d] = ymd.split('-'); return `${d}/${m}/${a}`; };
  const mesAno = (ymd) => { const [a, m] = (ymd || hojeYmd()).split('-').map(Number); const t = MESES_L[m - 1]; return `${t.charAt(0).toUpperCase()}${t.slice(1)} de ${a}`; };
  const maisDias = (ymd, k) => { const d = new Date(`${ymd || hojeYmd()}T12:00:00`); d.setDate(d.getDate() + Number(k || 0)); return ymdLocal(d); };
  const validadeYmd = (f) => maisDias(f.data, f.validade);
  // "12000", "12.000", "12.000,50", "R$ 12 mil" → número; texto livre fica como está
  function valorNumero(v) {
    const s = String(v || '').replace(/r\$|\s/gi, '');
    if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$|^\d+(\.\d{1,2})?$/.test(s)) return null;
    const num = /,\d{1,2}$/.test(s) || /\.\d{3}/.test(s) ? Number(s.replace(/\./g, '').replace(',', '.')) : Number(s);
    return Number.isFinite(num) ? num : null;
  }
  function valorTexto(v) {
    const num = valorNumero(v);
    if (num === null) return String(v || '').trim();
    return `R$ ${n(num, num % 1 ? 2 : 0)}${num % 1 ? '' : ',00'}`;
  }
  const linhas = (t) => String(t || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const maiuscula = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  const partes = (l) => { const i = l.indexOf(':'); return i > 0 ? [l.slice(0, i).trim(), maiuscula(l.slice(i + 1).trim())] : [l, '']; };
  // fontes padrão do PDF (Helvetica) só aceitam o conjunto WinAnsi: tira o que não sai impresso
  const limpa = (s) => String(s || '').normalize('NFC').replace(/[\u2028\u2029]/g, ' ').replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u20AC]/g, '');
  const numeroDe = (f) => f.numero || proximoNumero(f.data);
  function proximoNumero(ymd) {
    const ano = (ymd || hojeYmd()).slice(0, 4);
    const usados = (ESTADO.lista || []).filter((p) => String(p.numero || '').startsWith(`${ano}-`)).map((p) => Number(p.numero.split('-')[1]) || 0);
    return `${ano}-${String((usados.length ? Math.max(...usados) : 0) + 1).padStart(3, '0')}`;
  }
  const nomeArquivo = (f) => `${['Proposta', f.nomeServico || padrao(servicosDe(f)).titulo, f.empresa || f.cliente].filter(Boolean).join(' ').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim()}.pdf`;

  // ---------- montagem das páginas (mm, A4 210 x 297): capa, sobre mim (opcional) e proposta ----------
  // Gera uma lista de operações de desenho. A mesma lista vira a prévia (canvas) e o PDF (jsPDF).
  const W = 210, H = 297, M = 18, PT = 0.352778;
  const COR = { ink: '#0a0a0a', branco: '#ffffff', lima: '#d0ff0d', g1: '#e9e8e4', g2: '#cfcdc8', g3: '#8d8b86', g4: '#5c5b58', g5: '#3a3a37', linhaEscura: '#2e2e2c' };

  function montar(f, med, rec) {
    const nomeServ = limpa(f.nomeServico || padrao(servicosDe(f)).titulo);
    const para = [f.cliente, f.empresa].map(limpa).filter(Boolean);
    const ops1 = [], ops2 = [], opsS = [];
    const quebra = (s, tam, est, larg) => { med.setFont('helvetica', est); med.setFontSize(tam); return med.splitTextToSize(limpa(s), larg); };
    const txt = (ops, s, x, y, tam, est, cor, al) => ops.push({ k: 'txt', s: limpa(s), x, y, tam, est: est || 'normal', cor, al: al || 'left' });
    // bloco de texto com topo em y; devolve o y do fim
    function bloco(ops, s, x, y, largura, tam, est, cor, lh) {
      const ls = quebra(s, tam, est, largura);
      const alt = tam * PT * (lh || 1.38);
      ls.forEach((l, i) => txt(ops, l, x, y + tam * PT * 0.8 + i * alt, tam, est, cor));
      return y + ls.length * alt;
    }

    // ----- página 1: capa -----
    if (f.capaImg) ops1.push({ k: 'img', src: f.capaImg, x: 0, y: 0, w: W, h: H });
    else ops1.push({ k: 'rect', x: 0, y: 0, w: W, h: H, cor: COR.ink });
    ops1.push({ k: 'rect', x: M, y: M + 0.4, w: 3.2, h: 3.2, cor: COR.lima });
    txt(ops1, 'Junior Sturmer', M + 6, M + 3.3, 11, 'bold', COR.branco);
    let tamTit = 46;
    if (quebra(nomeServ, tamTit, 'bold', W - 2 * M).length > 2) tamTit = 38;
    const lsTit = quebra(f.tituloCapa || 'Proposta', tamTit, 'normal', W - 2 * M);
    const lsServ = quebra(nomeServ, tamTit, 'bold', W - 2 * M);
    const altTit = tamTit * PT * 1.02;
    const lsPara = para.length ? quebra(`Para ${para.join(' · ')}`, 13, 'normal', W - 2 * M) : [];
    let yb = H - M - 34 - lsPara.length * 13 * PT * 1.4 - (lsPara.length ? 7 : 0) - (lsTit.length + lsServ.length) * altTit - 12;
    txt(ops1, 'PROPOSTA COMERCIAL', M, yb, 9, 'bold', COR.lima);
    yb += 6;
    lsTit.forEach((l) => { yb += altTit; txt(ops1, l, M, yb - tamTit * PT * 0.22, tamTit, 'normal', COR.branco); });
    lsServ.forEach((l) => { yb += altTit; txt(ops1, l, M, yb - tamTit * PT * 0.22, tamTit, 'bold', COR.branco); });
    if (lsPara.length) { yb += 7; lsPara.forEach((l) => { yb += 13 * PT * 1.4; txt(ops1, l, M, yb - 13 * PT * 0.3, 13, 'normal', COR.g2); }); }
    ops1.push({ k: 'lin', x1: M, y1: H - M - 9, x2: W - M, y2: H - M - 9, cor: f.capaImg ? '#6a6a66' : COR.linhaEscura, w: 0.25 });
    txt(ops1, f.rodape || 'juniorsturmer.com.br', M, H - M - 2, 9, 'normal', COR.g2);
    txt(ops1, mesAno(f.data), W - M, H - M - 2, 9, 'normal', COR.g2, 'right');

    // ----- página 2: sobre mim -----
    // Foto em arco à esquerda (como no site), texto à direita, grid das marcas embaixo.
    if (f.incluirSobre !== false) {
      opsS.push({ k: 'rect', x: 0, y: 0, w: W, h: H, cor: COR.branco });
      const fw = 76, fh = 148;
      if (rec && rec.foto) opsS.push({ k: 'img', src: rec.foto, x: M, y: M, w: fw, h: fh });
      else opsS.push({ k: 'rect', x: M, y: M, w: fw, h: fh, cor: COR.g1, raio: 3 });
      const xr = M + fw + 10, wr = W - M - xr;
      // título e texto ao lado da foto; reduzem juntos se não couberem na altura dela
      const sobreTxt = String(f.sobreTexto || '').replace(/\{anos\}/g, String(anosDe(f)));
      let e = 1, bloc;
      const montaR = (k) => {
        const o = [];
        txt(o, 'SOBRE MIM', xr, M + 2.6, 7.5, 'bold', COR.g3);
        let y = bloco(o, f.sobreTitulo || SOBRE_TITULO, xr, M + 8, wr, 23 * k, 'bold', COR.ink, 1.1);
        y = bloco(o, sobreTxt, xr, y + 6, wr, 10.8 * k, 'normal', COR.g4, 1.52);
        return { o, y };
      };
      bloc = montaR(e);
      while (bloc.y > M + fh && e > 0.7) { e = Math.round((e - 0.04) * 100) / 100; bloc = montaR(e); }
      // bloco de texto centralizado na altura da foto
      const desloc = Math.max(0, (M + fh - bloc.y) / 2);
      opsS.push(...bloc.o.map((o) => ({ ...o, y: o.y + desloc })));
      // grid das marcas no estilo da seção Projetos do site: miniaturas grandes, cantos arredondados,
      // nome da marca sobre um degradê escuro; a última casa é "50+ marcas"
      const yg = M + fh + 11;
      txt(opsS, 'MARCAS QUE EU AJUDEI A CONSTRUIR', M, yg + 2.6, 7.5, 'bold', COR.g3);
      const colsG = 6, linhasG = 3, gapG = 3, cel = (W - 2 * M - gapG * (colsG - 1)) / colsG, y0 = yg + 7, raioG = 2.6;
      const minis = (rec && rec.miniaturas) || MINIATURAS.map(() => null);
      const total = colsG * linhasG;
      for (let i = 0; i < total; i++) {
        const x = M + (i % colsG) * (cel + gapG), y = y0 + Math.floor(i / colsG) * (cel + gapG);
        if (i === total - 1) {
          opsS.push({ k: 'rect', x, y, w: cel, h: cel, cor: COR.ink, raio: raioG });
          txt(opsS, '50+', x + 2.6, y + cel - 9.6, 20, 'bold', COR.lima);
          txt(opsS, 'marcas em', x + 2.6, y + cel - 5.6, 6.2, 'bold', COR.branco);
          txt(opsS, 'vários segmentos', x + 2.6, y + cel - 2.7, 6.2, 'bold', COR.branco);
        } else if (minis[i]) { opsS.push({ k: 'img', src: minis[i], x, y, w: cel, h: cel }); opsS.push({ k: 'borda', x, y, w: cel, h: cel, raio: raioG, cor: COR.g1, w2: 0.25 }); }
        else opsS.push({ k: 'rect', x, y, w: cel, h: cel, cor: COR.g1, raio: raioG });
      }
      const rodS = H - M + 2;
      txt(opsS, f.rodape || 'juniorsturmer.com.br', M, rodS, 8, 'normal', COR.g3);
      if (f.instagram) txt(opsS, f.instagram, W / 2, rodS, 8, 'bold', COR.ink, 'center');
    }

    // ----- última página: escopo, investimento, pagamento e prazo -----
    ops2.push({ k: 'rect', x: 0, y: 0, w: W, h: H, cor: COR.branco });

    // caixa preta do fim (investimento, pagamento, prazo): altura pelo conteúdo, colada no rodapé
    const cw = W - 2 * M, pad = 8;
    const cols = [
      ['INVESTIMENTO', valorTexto(f.investimento) || 'A definir', 17, 'bold', 0.31],
      ['FORMA DE PAGAMENTO', f.pagamento || 'A combinar', 10.5, 'normal', 0.39],
      ['PRAZO DE DESENVOLVIMENTO DO PROJETO', f.prazo || 'A definir', 13, 'bold', 0.30],
    ];
    let xc = M + pad;
    const colsM = cols.map(([rot, val, tam, est, fr]) => {
      const lw = (cw - 2 * pad) * fr - 6;
      const ls = quebra(val, tam, est, lw);
      const rls = quebra(rot, 7.5, 'bold', lw);
      const rotH = rls.length * 7.5 * PT * 1.3;
      const c = { rls, rotH, ls, tam, est, x: xc, alt: rotH + ls.length * tam * PT * 1.3 };
      xc += (cw - 2 * pad) * fr;
      return c;
    });
    const rotMax = Math.max(...colsM.map((c) => c.rotH));
    colsM.forEach((c) => { c.alt += rotMax - c.rotH; c.rotH = rotMax; });
    const caixaH = Math.max(32, pad * 2 + 5 + Math.max(...colsM.map((c) => c.alt)));
    const rodY = H - M + 2;
    const caixaY = rodY - 8 - caixaH;
    const limite = caixaY - 8;

    // conteúdo do meio, com redução automática de escala se não couber
    function conteudo(s) {
      const ops = [];
      let y = M + 2;
      const meta = [];
      if (para.length) meta.push(['PARA', para.join('\n')]);
      meta.push(['DATA', dataBR(f.data)], ['VÁLIDA ATÉ', dataBR(validadeYmd(f))]);
      const mw = cw / 3;
      let yMeta = y;
      meta.forEach(([rot, val], i) => {
        const x = M + i * mw;
        txt(ops, rot, x, y + 2.6, 7.5, 'bold', COR.g3);
        const yf = bloco(ops, val, x, y + 4.6, mw - 6, 10 * s, 'normal', COR.ink, 1.3);
        yMeta = Math.max(yMeta, yf);
      });
      y = yMeta + 9 * s;
      y = bloco(ops, nomeServ, M, y, cw, 22 * s, 'bold', COR.ink, 1.1);
      if (f.apresentacao.trim()) { y += 3.5 * s; y = bloco(ops, f.apresentacao, M, y, cw, 10.5 * s, 'normal', COR.g4, 1.45); }
      const lsItens = linhas(f.itens);
      const agrupado = lsItens.some((l) => l.startsWith('#'));
      const itens = lsItens.filter((l) => !l.startsWith('#')).map(partes);
      if (agrupado && itens.length) {
        y += 9 * s;
        txt(ops, 'O QUE ENTRA', M, y + 2.6, 7.5, 'bold', COR.g3);
        y += 7 * s;
        const grupos = [];
        lsItens.forEach((l) => { if (l.startsWith('#')) grupos.push({ nome: l.replace(/^#+\s*/, ''), itens: [] }); else { if (!grupos.length) grupos.push({ nome: '', itens: [] }); grupos[grupos.length - 1].itens.push(partes(l)); } });
        const gap = 8, iw = (cw - gap) / 2;
        // desenha um grupo numa coluna; com medir=true só calcula a altura
        const grupo = (g, x, y0, medir) => {
          const o = medir ? [] : ops;
          let yy = y0;
          if (g.nome) {
            o.push({ k: 'rect', x, y: yy + 0.6, w: 2.2, h: 2.2, cor: COR.ink });
            txt(o, g.nome.toUpperCase(), x + 4, yy + 2.75, 8 * Math.max(s, 0.9), 'bold', COR.ink);
            yy += 5.5 * s;
            o.push({ k: 'lin', x1: x, y1: yy, x2: x + iw, y2: yy, cor: COR.g1, w: 0.3 });
            yy += 3 * s;
          }
          g.itens.forEach((it) => {
            const tmp = medir ? [] : o;
            let yi = bloco(tmp, it[0], x, yy, iw, 10 * s, 'bold', COR.ink, 1.28);
            if (it[1]) yi = bloco(tmp, it[1], x, yi + 0.4, iw, 9 * s, 'normal', COR.g4, 1.36);
            yy = yi + 3.2 * s;
          });
          return yy - y0;
        };
        const colY = [y, y];
        grupos.forEach((g) => {
          const c = colY[0] <= colY[1] ? 0 : 1;
          const alt = grupo(g, M + c * (iw + gap), colY[c], true);
          grupo(g, M + c * (iw + gap), colY[c], false);
          colY[c] += alt + 4 * s;
        });
        y = Math.max(...colY);
      } else if (itens.length) {
        y += 9 * s;
        txt(ops, 'O QUE ENTRA', M, y + 2.6, 7.5, 'bold', COR.g3);
        y += 7 * s;
        const gap = 8, iw = (cw - gap) / 2;
        for (let r = 0; r < itens.length; r += 2) {
          let yr = y;
          [itens[r], itens[r + 1]].forEach((it, j) => {
            if (!it) return;
            const x = M + j * (iw + gap);
            txt(ops, String(r + j + 1).padStart(2, '0'), x, y + 10 * s * PT * 0.8, 8.5 * s, 'bold', COR.g3);
            let yi = bloco(ops, it[0], x + 8, y, iw - 8, 10.5 * s, 'bold', COR.ink, 1.3);
            if (it[1]) yi = bloco(ops, it[1], x + 8, yi + 0.6, iw - 8, 9.5 * s, 'normal', COR.g4, 1.38);
            yr = Math.max(yr, yi);
          });
          y = yr + 4.5 * s;
        }
      }
      const etapas = linhas(f.etapas).map(partes);
      if (etapas.length) {
        y += 4.5 * s;
        txt(ops, 'COMO FUNCIONA', M, y + 2.6, 7.5, 'bold', COR.g3);
        y += 7 * s;
        const porLinha = etapas.length <= 6 ? etapas.length : 4, gap = etapas.length > 4 ? 4.5 : 6, ew = (cw - gap * (porLinha - 1)) / porLinha;
        for (let r = 0; r < etapas.length; r += porLinha) {
          let yr = y;
          etapas.slice(r, r + porLinha).forEach((et, j) => {
            const x = M + j * (ew + gap);
            ops.push({ k: 'lin', x1: x, y1: y, x2: x + ew, y2: y, cor: COR.ink, w: 0.5 });
            txt(ops, String(r + j + 1).padStart(2, '0'), x, y + 5.2, 8.5 * s, 'bold', COR.g3);
            let ye = bloco(ops, et[0], x, y + 7.2, ew, 10 * s, 'bold', COR.ink, 1.25);
            if (et[1]) ye = bloco(ops, et[1], x, ye + 0.6, ew, 9 * s, 'normal', COR.g4, 1.36);
            yr = Math.max(yr, ye);
          });
          y = yr + 5 * s;
        }
      }
      if (f.observacao.trim()) { y += 2 * s; y = bloco(ops, f.observacao, M, y, cw, 9.5 * s, 'normal', COR.g4, 1.38); }
      return { ops, y };
    }
    let s = 1, r = conteudo(s);
    while (r.y > limite && s > 0.78) { s = Math.round((s - 0.04) * 100) / 100; r = conteudo(s); }
    ops2.push(...r.ops);

    ops2.push({ k: 'rect', x: M, y: caixaY, w: cw, h: caixaH, cor: COR.ink, raio: 3 });
    colsM.forEach((c, i) => {
      c.rls.forEach((l, j) => txt(ops2, l, c.x, caixaY + pad + 2.4 + j * 7.5 * PT * 1.3, 7.5, 'bold', COR.lima));
      c.ls.forEach((l, j) => txt(ops2, l, c.x, caixaY + pad + c.rotH + 5 + c.tam * PT * 0.8 + j * c.tam * PT * 1.3, c.tam, c.est, COR.branco));
      if (i) ops2.push({ k: 'lin', x1: c.x - 5, y1: caixaY + pad, x2: c.x - 5, y2: caixaY + caixaH - pad, cor: COR.linhaEscura, w: 0.3 });
    });
    txt(ops2, f.rodape || 'juniorsturmer.com.br', M, rodY, 8, 'normal', COR.g3);
    if (f.instagram) txt(ops2, f.instagram, W / 2, rodY, 8, 'bold', COR.ink, 'center');
    txt(ops2, `Proposta válida até ${dataBR(validadeYmd(f))}`, W - M, rodY, 8, 'normal', COR.g3, 'right');
    return { paginas: opsS.length ? [ops1, opsS, ops2] : [ops1, ops2], cabe: r.y <= limite, escala: s };
  }

  // ---------- desenho: canvas (prévia) e jsPDF (arquivo) ----------
  const FONTE_TELA = '"Painel Sans", "Helvetica Neue", Helvetica, Arial, sans-serif';
  const IMGS = {};
  function imagem(src) {
    if (IMGS[src]) return IMGS[src];
    IMGS[src] = new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
    return IMGS[src];
  }
  async function desenharCanvas(cv, ops) {
    const largCss = cv.clientWidth || 400;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    cv.width = Math.round(largCss * dpr); cv.height = Math.round(largCss * dpr * H / W);
    const k = cv.width / W, ctx = cv.getContext('2d');
    const imgs = await Promise.all(ops.filter((o) => o.k === 'img').map((o) => imagem(o.src)));
    let ii = 0;
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const o of ops) {
      if (o.k === 'rect') {
        ctx.fillStyle = o.cor;
        if (o.raio && ctx.roundRect) { ctx.beginPath(); ctx.roundRect(o.x * k, o.y * k, o.w * k, o.h * k, o.raio * k); ctx.fill(); }
        else ctx.fillRect(o.x * k, o.y * k, o.w * k, o.h * k);
      } else if (o.k === 'borda') {
        ctx.strokeStyle = o.cor; ctx.lineWidth = Math.max(1, o.w2 * k); ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(o.x * k, o.y * k, o.w * k, o.h * k, o.raio * k); else ctx.rect(o.x * k, o.y * k, o.w * k, o.h * k);
        ctx.stroke();
      } else if (o.k === 'img') {
        const im = imgs[ii++]; if (im) ctx.drawImage(im, o.x * k, o.y * k, o.w * k, o.h * k);
      } else if (o.k === 'lin') {
        ctx.strokeStyle = o.cor; ctx.lineWidth = Math.max(1, o.w * k); ctx.beginPath(); ctx.moveTo(o.x1 * k, o.y1 * k); ctx.lineTo(o.x2 * k, o.y2 * k); ctx.stroke();
      } else if (o.k === 'txt') {
        ctx.fillStyle = o.cor; ctx.textAlign = o.al; ctx.textBaseline = 'alphabetic';
        ctx.font = `${o.est === 'bold' ? 700 : 400} ${o.tam * PT * k}px ${FONTE_TELA}`;
        ctx.fillText(o.s, o.x * k, o.y * k);
      }
    }
  }
  function gerarPdf(paginas, f) {
    const doc = new ESTADO.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    doc.setProperties({ title: `Proposta Nº ${numeroDe(f)} · ${limpa(f.nomeServico)}`, author: 'Junior Sturmer', subject: 'Proposta comercial', creator: 'juniorsturmer.com.br' });
    paginas.forEach((ops, i) => {
      if (i) doc.addPage('a4', 'portrait');
      for (const o of ops) {
        if (o.k === 'rect') { doc.setFillColor(o.cor); if (o.raio) doc.roundedRect(o.x, o.y, o.w, o.h, o.raio, o.raio, 'F'); else doc.rect(o.x, o.y, o.w, o.h, 'F'); }
        else if (o.k === 'borda') { doc.setDrawColor(o.cor); doc.setLineWidth(o.w2); doc.roundedRect(o.x, o.y, o.w, o.h, o.raio, o.raio, 'S'); }
        else if (o.k === 'img') doc.addImage(o.src, 'JPEG', o.x, o.y, o.w, o.h, undefined, 'FAST');
        else if (o.k === 'lin') { doc.setDrawColor(o.cor); doc.setLineWidth(o.w); doc.line(o.x1, o.y1, o.x2, o.y2); }
        else if (o.k === 'txt') { doc.setFont('helvetica', o.est); doc.setFontSize(o.tam); doc.setTextColor(o.cor); doc.text(o.s, o.x, o.y, { align: o.al }); }
      }
    });
    return doc;
  }
  let MEDIDOR = null;
  const medidor = () => (MEDIDOR = MEDIDOR || new ESTADO.jsPDF({ unit: 'mm', format: 'a4' }));
  function carregarJsPdf() {
    if (ESTADO.jsPDF) return Promise.resolve(ESTADO.jsPDF);
    if (window.jspdf && window.jspdf.jsPDF) { ESTADO.jsPDF = window.jspdf.jsPDF; return Promise.resolve(ESTADO.jsPDF); }
    return new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = '/metricas/vendor/jspdf.umd.min.js';
      s.onload = () => { if (window.jspdf && window.jspdf.jsPDF) { ESTADO.jsPDF = window.jspdf.jsPDF; ok(ESTADO.jsPDF); } else erro(new Error('gerador de PDF indisponível')); };
      s.onerror = () => erro(new Error('não deu para carregar o gerador de PDF'));
      document.head.appendChild(s);
    });
  }

  // ---------- página Sobre mim: foto e miniaturas (as mesmas do site) ----------
  const FOTO_SOBRE = '/assets/img/junior-sturmer-historia.jpg';
  // portfólio completo da seção Projetos do site, na mesma ordem (a última casa do grid é "50+ marcas")
  const MARCAS = [['03-truckpag', 'TruckPag'], ['04-allvale', 'AllVale'], ['05-solidcash', 'SolidCash'], ['06-dairylog', 'DairyLog'], ['07-pcg-colonhesi', 'PCG Colonhesi'], ['08-beneti-alimentos', 'Beneti Alimentos'], ['09-american-seguros', 'American Seguros'], ['10-acm-pre-moldados', 'ACM Pré-Moldados'], ['11-puts-delivery', 'Puts Delivery'], ['12-ascensao-imoveis', 'Ascensão Imóveis'], ['13-forma-ceramicas', 'Forma Cerâmicas'], ['14-gotrucks', 'GoTrucks'], ['15-brascarga', 'BrasCarga'], ['16-solari', 'Solari'], ['17-pet-bico-torto', 'Pet Bico Torto'], ['18-enilda-store', 'Enilda Store'], ['19-mato-verde', 'Mato Verde']];
  const MINIATURAS = MARCAS.map(([arq]) => `/assets/img/projetos/${arq}.webp`);
  const carregarImg = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  // foto recortada em arco (topo em meio círculo), sobre fundo branco, já em JPEG para o PDF
  function fotoEmArco(im) {
    const k = 12, w = 76 * k, h = 148 * k;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, w / 2); ctx.arc(w / 2, w / 2, w / 2, Math.PI, 0); ctx.lineTo(w, h); ctx.closePath(); ctx.clip();
    const esc2 = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    const dw = im.naturalWidth * esc2, dh = im.naturalHeight * esc2;
    const fx = 0.46; // a pessoa fica um pouco à esquerda do centro na foto original
    const sx = Math.min(0, Math.max(w - dw, w / 2 - dw * fx));
    ctx.drawImage(im, sx, (h - dh) / 2, dw, dh);
    return cv.toDataURL('image/jpeg', 0.86);
  }
  function miniatura(im, nome) {
    const t = 420, raio = Math.round(t * 2.6 / 26.5);
    const cv = document.createElement('canvas'); cv.width = t; cv.height = t;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, t, t);
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(0, 0, t, t, raio); else ctx.rect(0, 0, t, t); ctx.clip();
    ctx.drawImage(im, 0, 0, t, t);
    const g = ctx.createLinearGradient(0, t * 0.5, 0, t);
    g.addColorStop(0, 'rgba(10,10,10,0)'); g.addColorStop(1, 'rgba(10,10,10,0.62)');
    ctx.fillStyle = g; ctx.fillRect(0, t * 0.5, t, t * 0.5);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
    ctx.font = `600 ${Math.round(t * 0.078)}px "Painel Sans", "Helvetica Neue", Helvetica, Arial, sans-serif`;
    ctx.fillText(nome, Math.round(t * 0.085), Math.round(t * 0.9));
    return cv.toDataURL('image/jpeg', 0.86);
  }
  let RECURSOS = null;
  const recursos = () => (RECURSOS = RECURSOS || Promise.all([carregarImg(FOTO_SOBRE), ...MINIATURAS.map(carregarImg)]).then(([foto, ...minis]) => ({
    foto: foto ? fotoEmArco(foto) : null,
    miniaturas: minis.map((m, i) => (m ? miniatura(m, MARCAS[i][1]) : null)),
  })));

  // imagem da capa: recorta no formato A4 (preenchendo a página), reduz e escurece para o texto ler bem
  function prepararCapa(arquivo) {
    return new Promise((ok, erro) => {
      const url = URL.createObjectURL(arquivo);
      const im = new Image();
      im.onload = () => {
        const cw = 1240, ch = Math.round(cw * H / W);
        const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        const ctx = cv.getContext('2d');
        const esc2 = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
        const dw = im.naturalWidth * esc2, dh = im.naturalHeight * esc2;
        ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(im, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        const g = ctx.createLinearGradient(0, 0, 0, ch);
        g.addColorStop(0, 'rgba(10,10,10,0.55)'); g.addColorStop(0.35, 'rgba(10,10,10,0.30)'); g.addColorStop(0.62, 'rgba(10,10,10,0.62)'); g.addColorStop(1, 'rgba(10,10,10,0.92)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
        URL.revokeObjectURL(url);
        let q = 0.84, d = cv.toDataURL('image/jpeg', q);
        while (d.length > 2_300_000 && q > 0.5) { q -= 0.08; d = cv.toDataURL('image/jpeg', q); }
        ok(d);
      };
      im.onerror = () => { URL.revokeObjectURL(url); erro(new Error('não deu para ler a imagem')); };
      im.src = url;
    });
  }

  // ---------- API ----------
  async function api(rota, corpo) {
    const r = await fetch(`/api/painel/propostas/${rota}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo || {}) });
    if (r.status === 401) { location.reload(); throw new Error('sessão expirada'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
    return j;
  }
  async function carregarLista() {
    ESTADO.carregando = true;
    try { const j = await api('listar'); ESTADO.lista = j.propostas || []; ESTADO.real = true; }
    catch (e) { ESTADO.lista = []; ESTADO.real = false; }
    ESTADO.carregando = false;
    if (location.hash === '#/propostas') P.redesenhar();
  }
  const contatosCrm = () => { const d = P.dados(); return (d && d.crm && Array.isArray(d.crm.contatos) ? d.crm.contatos : []).filter((c) => c.etapa !== 'perdido'); };

  // ---------- telas ----------
  const nomeSol = (k) => (SOLUCOES[k] || SOLUCOES.personalizada).nome;
  function telaLista() {
    const l = ESTADO.lista;
    const corpo = l === null ? '<div class="soon">Carregando as propostas…</div>'
      : !l.length ? `<div class="soon"><b style="display:block;color:var(--ink);margin-bottom:4px">Nenhuma proposta ainda.</b>Clique em "Criar proposta" para montar a primeira.</div>`
        : `<div class="tbl-wrap"><table class="tbl pp-tbl"><thead><tr><th>Nº</th><th>Cliente</th><th>Solução</th><th class="n">Investimento</th><th>Data</th><th></th></tr></thead><tbody>
        ${l.map((p) => `<tr>
          <td class="pp-num">${esc(p.numero || '')}</td>
          <td><div class="t-tit">${esc(p.empresa || p.cliente || 'Sem cliente')}</div>${p.empresa && p.cliente ? `<div class="t-cat">${esc(p.cliente)}</div>` : ''}</td>
          <td>${esc(p.nomeServico || nomeSol(p.servico))}</td>
          <td class="n">${esc(valorTexto(p.investimento) || '–')}</td>
          <td>${esc(dataBR(p.data))}</td>
          <td class="n"><div class="acoes pp-acoes">
            <button class="btn btn-s" type="button" data-pp-abrir="${esc(p.id)}">Abrir</button>
            <button class="btn btn-s" type="button" data-pp-pdf="${esc(p.id)}">PDF</button>
            <button class="btn btn-s" type="button" data-pp-dup="${esc(p.id)}">Duplicar</button>
            <button class="btn btn-s" type="button" data-pp-apagar="${esc(p.id)}">${ESTADO.confirmar === p.id ? 'Clique de novo para apagar' : 'Apagar'}</button>
          </div></td></tr>`).join('')}
        </tbody></table></div>`;
    return `
      ${!ESTADO.real ? '<div class="callout" style="margin-bottom:16px">Sem conexão com o servidor (teste local). Dá para montar e baixar o PDF, mas nada fica salvo.</div>' : ''}
      ${ESTADO.msg ? `<div class="callout" style="margin-bottom:16px">${esc(ESTADO.msg)}</div>` : ''}
      <div class="crm-topo">
        <div class="card-s">Capa, sobre mim e proposta em um PDF A4 de 3 páginas, pronto para mandar.</div>
        <button class="btn dark" type="button" id="pp-criar">+ Criar proposta</button>
      </div>
      <div class="card">${corpo}</div>`;
  }

  const campo = (rot, html, dica) => `<label class="pp-f"><span>${rot}${dica ? ` <em>${dica}</em>` : ''}</span>${html}</label>`;
  const inp = (k, ph, tipo) => `<input class="inp" type="${tipo || 'text'}" data-f="${k}" value="${esc(ESTADO.form[k] ?? '')}"${ph ? ` placeholder="${esc(ph)}"` : ''}>`;
  const area = (k, linhasN, ph) => `<textarea class="inp pp-area" rows="${linhasN}" data-f="${k}"${ph ? ` placeholder="${esc(ph)}"` : ''}>${esc(ESTADO.form[k] ?? '')}</textarea>`;
  function telaEditor() {
    const f = ESTADO.form;
    const cts = contatosCrm();
    const ct = cts.find((c) => c.id === f.contatoId);
    return `
      ${ESTADO.msg ? `<div class="callout" style="margin-bottom:16px">${esc(ESTADO.msg)}</div>` : ''}
      <div class="crm-topo">
        <button class="btn" type="button" id="pp-voltar">← Propostas</button>
        <div class="acoes">
          ${ESTADO.real ? `<button class="btn" type="button" id="pp-salvar"${ESTADO.salvando ? ' disabled' : ''}>${f.id ? 'Salvar' : 'Salvar rascunho'}</button>` : ''}
          <button class="btn dark" type="button" id="pp-baixar"${ESTADO.salvando ? ' disabled' : ''}>Baixar PDF</button>
        </div>
      </div>
      <div class="pp-ed">
        <form class="pp-form" id="pp-form" autocomplete="off" onsubmit="return false">
          <div class="card">
            <div class="pp-sec">Soluções <em>marque mais de uma para um projeto integrado</em></div>
            <div class="pp-pills" role="group">${ORDEM_SOL.map((k) => `<button type="button" role="checkbox" aria-checked="${servicosDe(f).includes(k)}" data-sol="${k}">${servicosDe(f).includes(k) && k !== 'personalizada' ? '<b aria-hidden="true">✓</b> ' : ''}${esc(SOLUCOES[k].nome)}</button>`).join('')}</div>
            ${servicosDe(f).length > 1 ? `<div class="card-s">Um só projeto: ${esc(listaE(ORDEM_PROJETO.filter((k) => servicosDe(f).includes(k)).map((k) => COMBO[k].grupo.toLowerCase())))}, com escopo e etapas unificados.</div>` : ''}
          </div>
          <div class="card">
            <div class="pp-sec">Cliente <em>opcional</em></div>
            ${cts.length ? campo('Puxar de um contato do CRM', `<select class="sel pp-sel" data-f="contatoId"><option value="">Nenhum</option>${cts.map((c) => `<option value="${esc(c.id)}"${c.id === f.contatoId ? ' selected' : ''}>${esc([c.nome, c.empresa].filter(Boolean).join(' · '))}</option>`).join('')}</select>`) : ''}
            <div class="pp-2">${campo('Nome do cliente', inp('cliente', 'Ex.: Marina Costa'))}${campo('Empresa', inp('empresa', 'Ex.: Alfa Logística'))}</div>
            ${ct ? `<label class="pp-chk"><input type="checkbox" data-f="sincCrm"${f.sincCrm ? ' checked' : ''}> Ao salvar, atualizar o contato no CRM (valor, data e validade da proposta${['novo', 'conversa', 'reuniao'].includes(ct.etapa) ? ', e mover para a etapa Proposta' : ''})</label>` : ''}
          </div>
          <div class="card">
            <div class="pp-sec">Capa</div>
            <div class="pp-2">${campo('Título', inp('tituloCapa', 'Proposta'))}${campo('Nome do projeto', inp('nomeServico', padrao(servicosDe(f)).titulo))}</div>
            <div class="pp-capa">
              ${f.capaImg ? `<img src="${f.capaImg}" alt="Imagem da capa">` : '<span class="pp-capa-v">Sem imagem: capa preta</span>'}
              <div class="acoes">
                <label class="btn btn-s">${f.capaImg ? 'Trocar imagem' : 'Escolher imagem'}<input type="file" accept="image/*" id="pp-capa" hidden></label>
                ${f.capaImg ? '<button class="btn btn-s" type="button" id="pp-capa-tirar">Tirar</button>' : ''}
              </div>
            </div>
            <div class="card-s">Opcional. A imagem preenche a página e ganha um escurecido para o título ler bem.</div>
          </div>
          <div class="card">
            <div class="pp-sec">Sobre mim <em>página 2</em></div>
            <label class="pp-chk"><input type="checkbox" data-f="incluirSobre"${f.incluirSobre !== false ? ' checked' : ''}> Incluir a página com foto, trajetória e as marcas em que eu trabalhei</label>
            ${f.incluirSobre !== false ? `${campo('Título', inp('sobreTitulo', SOBRE_TITULO))}${campo('Resumo da trajetória', area('sobreTexto', 6), '{anos} vira o total de anos desde 2015')}<button class="pp-link" type="button" id="pp-sobre-padrao">Voltar ao texto padrão</button>` : ''}
          </div>
          <div class="card">
            <div class="pp-sec">Escopo</div>
            ${campo('Apresentação', area('apresentacao', 5))}
            ${campo('O que entra', area('itens', 6, 'Logo e variações: versões para cada uso'), 'um por linha, "Título: descrição". Linha com # vira grupo')}
            ${campo('Como funciona', area('etapas', 4, 'Imersão: mergulho no negócio'), 'uma etapa por linha')}
            ${campo('Observação', inp('observacao', OBS_PADRAO))}
            ${!servicosDe(f).includes('personalizada') ? '<button class="pp-link" type="button" id="pp-restaurar">Voltar ao texto padrão</button>' : ''}
          </div>
          <div class="card">
            <div class="pp-sec">Investimento, pagamento e prazo</div>
            <div class="pp-2">${campo('Investimento', inp('investimento', 'Ex.: 12000'))}${campo('Prazo de desenvolvimento', inp('prazo', 'Ex.: 45 dias úteis'))}</div>
            ${campo('Forma de pagamento', inp('pagamento', 'Ex.: 50% para iniciar o projeto e 50% após a aprovação e conclusão'))}
            <div class="pp-chips">${PAGAMENTOS.map((t) => `<button type="button" class="pp-chip" data-pag="${esc(t)}">${esc(t)}</button>`).join('')}</div>
            <div class="pp-2">${campo('Data da proposta', inp('data', '', 'date'))}${campo('Validade', `<select class="sel pp-sel" data-f="validade">${[7, 10, 15, 30, 60].map((d) => `<option value="${d}"${Number(f.validade) === d ? ' selected' : ''}>${d} dias</option>`).join('')}</select>`)}</div>
            <div class="pp-2">${campo('Rodapé', inp('rodape', 'juniorsturmer.com.br'), 'site ou contato')}${campo('Instagram', inp('instagram', '@juniorsturmer'), 'centro do rodapé')}</div>
          </div>
        </form>
        <div class="pp-prev-col">
          <div class="pp-prev" id="pp-prev">
          </div>
          <div class="callout pp-aviso" id="pp-aviso" hidden></div>
        </div>
      </div>`;
  }

  P.VIEWS.propostas = {
    nome: 'Propostas', ico: 'proposta', sub: 'Gerador de proposta comercial em PDF: capa, sobre mim e proposta, só para você.',
    html() {
      if (ESTADO.lista === null && !ESTADO.carregando) carregarLista();
      return ESTADO.modo === 'editor' && ESTADO.form ? telaEditor() : telaLista();
    },
  };

  // ---------- prévia ----------
  let tPrev = null;
  async function atualizarPrevia() {
    const box = $('#pp-prev');
    if (!box || !ESTADO.form) return;
    let rec = null;
    try { await carregarJsPdf(); rec = await recursos(); } catch (e) { const av = $('#pp-aviso'); if (av) { av.hidden = false; av.textContent = `Prévia indisponível: ${e.message}. Recarregue a página.`; } return; }
    const L = montar(ESTADO.form, medidor(), rec);
    ESTADO.cabe = L.cabe;
    const nomes = L.paginas.length === 3 ? ['Capa', 'Sobre mim', 'Proposta'] : ['Capa', 'Proposta'];
    if (box.children.length !== L.paginas.length) {
      box.innerHTML = nomes.map((nm, i) => `<div class="pp-pag"><canvas aria-label="Página ${i + 1}, ${nm}"></canvas><span>${i + 1} · ${nm}</span></div>`).join('');
    }
    const cvs = box.querySelectorAll('canvas');
    for (let i = 0; i < L.paginas.length; i++) await desenharCanvas(cvs[i], L.paginas[i]);
    const av = $('#pp-aviso');
    if (av) {
      av.hidden = L.cabe && L.escala === 1;
      av.innerHTML = !L.cabe ? '<b>O escopo passou do espaço da página da proposta.</b>Encurte a apresentação, os itens ou as etapas para caber tudo.'
        : L.escala < 1 ? `<b>Texto reduzido para caber.</b>A página da proposta está em ${Math.round(L.escala * 100)}% do tamanho normal. Se preferir letra maior, encurte um pouco o escopo.` : '';
    }
  }
  const agendarPrevia = () => { clearTimeout(tPrev); tPrev = setTimeout(atualizarPrevia, 180); };

  // ---------- ações ----------
  function dadosParaSalvar() { const f = { ...ESTADO.form }; delete f.sincCrm; return f; }
  async function salvar() {
    if (!ESTADO.real) return null;
    ESTADO.salvando = true;
    try {
      const j = await api('salvar', dadosParaSalvar());
      ESTADO.lista = j.propostas || ESTADO.lista;
      ESTADO.form.id = j.proposta.id; ESTADO.form.numero = j.proposta.numero;
      let msg = `Proposta Nº ${j.proposta.numero} salva.`;
      const f = ESTADO.form, ct = contatosCrm().find((c) => c.id === f.contatoId);
      if (ct && f.sincCrm) {
        try {
          const corpo = { id: ct.id, valorProposta: valorNumero(f.investimento) ?? '', dataProposta: f.data, validadeProposta: validadeYmd(f) };
          if (['novo', 'conversa', 'reuniao'].includes(ct.etapa)) corpo.etapa = 'proposta';
          const r = await fetch('/api/painel/crm/salvar', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
          const jc = await r.json().catch(() => ({}));
          if (r.ok && jc.crm) { P.definirDados('crm', jc.crm); msg += ' Contato atualizado no CRM.'; } else msg += ' Não deu para atualizar o CRM.';
        } catch (e) { msg += ' Não deu para atualizar o CRM.'; }
      }
      ESTADO.msg = msg;
      lembrar('pp_rodape', f.rodape || '');
      return j.proposta;
    } catch (e) { ESTADO.msg = `Não deu para salvar: ${e.message}`; return null; }
    finally { ESTADO.salvando = false; }
  }
  async function baixar(form) {
    await carregarJsPdf();
    const L = montar(form, medidor(), await recursos());
    gerarPdf(L.paginas, form).save(nomeArquivo(form));
    return L;
  }
  async function abrirProposta(id) {
    const j = await api('abrir', { id });
    return { ...novaProposta(j.proposta.servico), ...j.proposta, sincCrm: true };
  }

  P.aoRenderizar((k) => {
    if (k !== 'propostas') return;
    const v = $('#view');
    const criar = $('#pp-criar');
    if (criar) criar.addEventListener('click', () => { ESTADO.form = novaProposta('identidade'); ESTADO.modo = 'editor'; ESTADO.msg = ''; P.redesenhar(); window.scrollTo(0, 0); });
    v.querySelectorAll('[data-pp-abrir],[data-pp-dup],[data-pp-pdf]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.ppAbrir || b.dataset.ppDup || b.dataset.ppPdf;
      b.disabled = true;
      try {
        const f = await abrirProposta(id);
        if (b.dataset.ppPdf) { await baixar(f); b.disabled = false; return; }
        if (b.dataset.ppDup) { f.id = null; f.numero = ''; f.data = hojeYmd(); }
        ESTADO.form = f; ESTADO.modo = 'editor'; ESTADO.msg = b.dataset.ppDup ? 'Cópia criada. Ela ganha um número novo ao salvar.' : '';
        P.redesenhar(); window.scrollTo(0, 0);
      } catch (e) { ESTADO.msg = `Não deu para abrir: ${e.message}`; P.redesenhar(); }
    }));
    v.querySelectorAll('[data-pp-apagar]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.ppApagar;
      if (ESTADO.confirmar !== id) { ESTADO.confirmar = id; P.redesenhar(); return; }
      ESTADO.confirmar = '';
      try { const j = await api('apagar', { id }); ESTADO.lista = j.propostas || []; ESTADO.msg = 'Proposta apagada.'; }
      catch (e) { ESTADO.msg = `Não deu para apagar: ${e.message}`; }
      P.redesenhar();
    }));

    const form = $('#pp-form');
    if (!form) return;
    $('#pp-voltar').addEventListener('click', () => { ESTADO.modo = 'lista'; ESTADO.msg = ''; P.redesenhar(); window.scrollTo(0, 0); });
    form.addEventListener('input', (e) => {
      const el = e.target.closest('[data-f]'); if (!el) return;
      const kf = el.dataset.f;
      ESTADO.form[kf] = el.type === 'checkbox' ? el.checked : el.value;
      if (kf === 'contatoId') {
        const ct = contatosCrm().find((c) => c.id === el.value);
        if (ct) { ESTADO.form.cliente = ct.nome || ''; ESTADO.form.empresa = ct.empresa || ''; }
        P.redesenhar(); return;
      }
      if (kf === 'incluirSobre') { P.redesenhar(); return; }
      agendarPrevia();
    });
    form.addEventListener('change', (e) => { const el = e.target.closest('select[data-f], input[type=checkbox][data-f]'); if (el && el.dataset.f !== 'contatoId') { ESTADO.form[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; agendarPrevia(); } });
    form.querySelectorAll('[data-sol]').forEach((b) => b.addEventListener('click', () => { alternarSolucao(b.dataset.sol); P.redesenhar(); }));
    const sobreP = $('#pp-sobre-padrao');
    if (sobreP) sobreP.addEventListener('click', () => { Object.assign(ESTADO.form, { sobreTitulo: SOBRE_TITULO, sobreTexto: SOBRE_TEXTO }); P.redesenhar(); });
    form.querySelectorAll('[data-pag]').forEach((b) => b.addEventListener('click', () => { ESTADO.form.pagamento = b.dataset.pag; const i2 = form.querySelector('[data-f=pagamento]'); if (i2) i2.value = b.dataset.pag; agendarPrevia(); }));
    const rest = $('#pp-restaurar');
    if (rest) rest.addEventListener('click', () => {
      const d = padrao(servicosDe(ESTADO.form));
      Object.assign(ESTADO.form, { nomeServico: d.titulo, apresentacao: d.apresentacao, itens: d.itens, etapas: d.etapas, observacao: OBS_PADRAO });
      P.redesenhar();
    });
    const capa = $('#pp-capa');
    if (capa) capa.addEventListener('change', async () => {
      const arq = capa.files[0]; if (!arq) return;
      try { ESTADO.form.capaImg = await prepararCapa(arq); ESTADO.msg = ''; } catch (e) { ESTADO.msg = `Imagem: ${e.message}`; }
      P.redesenhar();
    });
    const tirar = $('#pp-capa-tirar');
    if (tirar) tirar.addEventListener('click', () => { ESTADO.form.capaImg = ''; P.redesenhar(); });
    const bs = $('#pp-salvar');
    if (bs) bs.addEventListener('click', async () => { bs.disabled = true; await salvar(); P.redesenhar(); });
    $('#pp-baixar').addEventListener('click', async (e) => {
      const b = e.currentTarget; b.disabled = true; b.textContent = 'Gerando…';
      try {
        if (ESTADO.real) await salvar();
        const L = await baixar(ESTADO.form);
        if (!L.cabe) ESTADO.msg = `${ESTADO.msg ? `${ESTADO.msg} ` : ''}Atenção: o escopo passou do espaço da página 2.`;
      } catch (err) { ESTADO.msg = `Não deu para gerar o PDF: ${err.message}`; }
      P.redesenhar();
    });
    atualizarPrevia();
  });
  // botão verde "+ Nova proposta" do menu lateral: abre o editor com uma proposta em branco
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#nav-nova-proposta'); if (!b) return;
    e.preventDefault();
    ESTADO.form = novaProposta('identidade'); ESTADO.modo = 'editor'; ESTADO.msg = '';
    if (location.hash === '#/propostas') P.redesenhar(); else location.hash = '#/propostas';
    window.scrollTo(0, 0);
  });
  let tRes;
  window.addEventListener('resize', () => { clearTimeout(tRes); tRes = setTimeout(() => { if ($('#pp-prev')) atualizarPrevia(); }, 200); });
})();
