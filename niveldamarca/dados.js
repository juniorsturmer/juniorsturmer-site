// Conteúdo do diagnóstico: perguntas, pontos e textos do resultado.
// Cada opção é [o que aparece no botão, como a resposta volta no resultado]. A posição (0 a 3) é a pontuação,
// a não ser que a opção traga um terceiro valor com os pontos. multi: aceita mais de uma resposta.
const MOMENTO = [
  ['A empresa cresceu e a marca não acompanhou', 'Você contou que a empresa cresceu e a marca não acompanhou. É um bom problema, mas ele cobra: a empresa já joga num tamanho e o cliente ainda enxerga outro.'],
  ['O cliente compara e decide pelo preço', 'Você contou que o cliente compara e decide pelo preço. Isso costuma acontecer quando a diferença existe, mas não aparece antes do valor.'],
  ['Quem conhece gosta, mas pouca gente conhece', 'Você contou que quem conhece gosta, mas pouca gente conhece. Quando é assim, o desafio é fazer essa boa experiência circular além de quem já comprou.'],
  ['Cada material parece de uma empresa diferente', 'Você contou que cada material parece de uma empresa diferente. Quando a marca muda toda hora, o cliente precisa conhecer de novo a cada contato.'],
  ['A marca é nova e quero começar certo', 'Você contou que a marca é nova. É a melhor fase pra fazer essa leitura, porque decidir agora custa menos do que corrigir depois.'],
  ['Está bem, mas quero saber onde melhorar', 'Você contou que a marca está bem e quer saber onde melhorar. É uma boa hora pra olhar, porque dá pra escolher o próximo passo sem pressa.']
];
const PERGUNTAS = [
  { t: 'Dá pra explicar em uma frase por que escolher a sua marca?', o: [
    ['Ainda não', 'Ainda não dá pra explicar em uma frase por que escolher a marca.'],
    ['Dá, mas outras diriam o mesmo', 'Existe uma frase pra explicar a marca, mas outras diriam o mesmo.'],
    ['Dá, mas ela muda toda hora', 'Existe uma boa explicação, mas ela muda toda hora.'],
    ['Dá, e só ela pode dizer isso', 'Existe uma frase clara, que só esta marca pode dizer.']] },
  { t: 'O público que a marca quer atrair está definido?', o: [
    ['Não, é pra todo mundo', 'A marca tenta falar com todo mundo.'],
    ['Existe uma ideia', 'Existe uma ideia de público, mas ele não está definido.'],
    ['Está definido', 'O público está definido.'],
    ['Está, e orienta as decisões', 'O público está definido e orienta as decisões.']] },
  { t: 'Na hora da escolha, o que mais pesa pro cliente?', o: [
    ['O preço', 'Na hora da escolha, o que mais pesa é o preço.'],
    ['A praticidade ou o prazo', 'Na hora da escolha, pesa mais a praticidade ou o prazo do que a marca.'],
    ['A qualidade', 'Na hora da escolha, o que mais pesa é a qualidade.'],
    ['A confiança na marca', 'Na hora da escolha, o que mais pesa é a confiança na marca.']] },
  { t: 'Se o preço subir 10%, o que deve acontecer?', o: [
    ['Muitos clientes saem', 'Com um aumento de 10%, muitos clientes sairiam.'],
    ['Uma parte importante sai', 'Com um aumento de 10%, uma parte importante dos clientes sairia.'],
    ['Alguns reclamam, a maioria fica', 'Com um aumento de 10%, a maioria dos clientes ficaria.'],
    ['Quase nada muda', 'Um aumento de 10% quase não mudaria nada.']] },
  { t: 'Por onde os clientes novos mais chegam?', multi: 3, o: [
    ['Tráfego pago', 'anúncios', 'esforco'],
    ['Prospecção ativa', 'prospecção ativa', 'esforco'],
    ['Indicação', 'indicação', 'organico'],
    ['Redes sociais', 'redes sociais', 'organico'],
    ['Busca no Google', 'busca no Google', 'organico'],
    ['Parceiros ou representantes', 'parceiros ou representantes', 'esforco'],
    ['Eventos e feiras', 'eventos e feiras', 'esforco'],
    ['Loja ou ponto físico', 'loja ou ponto físico', 'esforco'],
    ['Já procuram pela marca', 'procura direta pela marca', 'nome']],
    // Só canais que dependem de esforço: 0 com um, 1 com dois ou mais. Com canal orgânico: 2. Com procura pelo nome: 3.
    pts: a => { const k = a.map(i => PERGUNTAS[4].o[i][2]); return k.includes('nome') ? 3 : k.includes('organico') ? 2 : a.length > 1 ? 1 : 0; },
    frase: a => { const n = a.map(i => PERGUNTAS[4].o[i][1]); return 'Os clientes novos chegam principalmente por ' + (n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' : '') + n.at(-1) + '.'; } },
  { t: 'No mercado em que atua, a sua marca é:', o: [
    ['Pouco conhecida', 'A marca ainda é pouco conhecida no mercado.'],
    ['Conhecida só por quem já comprou', 'A marca é conhecida só por quem já comprou.'],
    ['Lembrada entre as opções', 'A marca é lembrada entre as opções do mercado.'],
    ['A primeira a ser lembrada', 'A marca é a primeira a ser lembrada no mercado.']] },
  { t: 'Sem o logo, daria pra reconhecer a sua marca?', o: [
    ['Não', 'Sem o logo, não daria pra reconhecer a marca.'],
    ['Só por um detalhe', 'Sem o logo, só um detalhe entregaria a marca.'],
    ['Na maioria das vezes', 'Na maioria das vezes, a marca é reconhecida mesmo sem o logo.'],
    ['Na hora', 'A marca é reconhecida na hora, mesmo sem o logo.']] },
  { t: 'Nos lugares onde aparece, a sua marca:', o: [
    ['Muda bastante de um pro outro', 'A marca muda bastante de um lugar pro outro.'],
    ['Repete só o logo', 'De um lugar pro outro, só o logo se repete.'],
    ['Mantém quase tudo igual', 'A marca se mantém quase igual onde aparece.'],
    ['É a mesma em todos', 'A marca é a mesma em todos os lugares.']] },
  { t: 'Depois da primeira compra, como fica a relação com o cliente?', o: [
    ['Ele compra uma vez e o contato acaba', 'O cliente compra uma vez e o contato acaba.', 0],
    ['Volta sozinho, quando precisa', 'O cliente volta sozinho, só quando precisa.', 1],
    ['Compra uma vez, mas o contato continua', 'O cliente compra uma vez, mas o contato continua.', 2],
    ['É recorrente, mas precisa ser ativado todo mês', 'O cliente é recorrente, mas precisa ser ativado todo mês.', 2],
    ['Tem contrato, plano ou assinatura', 'O cliente segue por contrato, plano ou assinatura.', 2],
    ['Existe um plano pra ele voltar e comprar mais', 'Existe um plano pra o cliente voltar e comprar mais.', 3]] },
  { t: 'Quem já é cliente costuma indicar a sua marca?', o: [
    ['Raramente', 'Os clientes raramente indicam a marca.'],
    ['Às vezes', 'Os clientes indicam a marca às vezes.'],
    ['Com frequência', 'Os clientes indicam a marca com frequência.'],
    ['Sempre, sem precisar pedir', 'Os clientes indicam a marca sem ninguém pedir.']] },
  { t: 'Como as decisões sobre a marca acontecem hoje?', o: [
    ['No improviso', 'As decisões sobre a marca acontecem no improviso.'],
    ['Pelo gosto de quem decide', 'As decisões sobre a marca seguem o gosto de quem decide.'],
    ['Com alguma diretriz', 'As decisões sobre a marca seguem alguma diretriz.'],
    ['Com uma estratégia definida', 'As decisões sobre a marca seguem uma estratégia definida.']] },
  { t: 'O que mostra se a sua marca está evoluindo?', o: [
    ['Nada ainda', 'Nada mostra, hoje, se a marca está evoluindo.'],
    ['Só o faturamento', 'Só o faturamento mostra se a marca está evoluindo.'],
    ['Seguidores, alcance e contatos', 'A marca é medida por seguidores, alcance e contatos.'],
    ['Lembrança, preferência e indicação', 'A marca é medida por lembrança, preferência e indicação.']] }
];
const PERFIL = [
  { k: 'seg', t: 'Em que segmento a empresa atua?', duo: 'dens', outro: 'Qual é o segmento?', o: ['Agro', 'Alimentação', 'Automotivo', 'Beleza e estética', 'Comércio e varejo', 'Construção civil', 'Educação', 'Eventos e lazer', 'Finanças e seguros', 'Imobiliário', 'Indústria', 'Jurídico e contábil', 'Logística e transporte', 'Marketing e design', 'Moda', 'Pet', 'Saúde', 'Serviços', 'Tecnologia', 'Turismo e hotelaria', 'Outro'] },
  { k: 'tam', t: 'Quantas pessoas trabalham na empresa?', duo: 1, o: ['Até 10', '11 a 50', '51 a 200', '201 a 500', '501 a 1.000', 'Mais de 1.000'] },
  { k: 'pap', t: 'Qual é o seu cargo hoje?', duo: 'dens', o: ['Sócio ou fundador', 'CEO ou presidente', 'Diretoria', 'Gerência', 'Marketing', 'Comercial', 'Design ou criação', 'Adm. ou financeiro', 'Agência ou consultoria', 'Outro cargo'] }
];
// q: o que o pilar mede | c: até 39 | m: 40 a 69 | f: 70 ou mais
const PILARES = [
  { n: 'Clareza', q: 'Se dá pra entender rápido o que a marca é e pra quem.', c: 'Ainda é difícil entender por que escolher a marca.', m: 'A resposta existe, mas ainda não está firme.', f: 'A marca sabe o que defende e pra quem fala.',
    custo: 'Quando a marca não deixa claro por que existe, o cliente completa a frase sozinho, e o caminho mais fácil é comparar preço. Cada anúncio e cada conversa começam do zero.', faz: 'Definir em uma frase pra quem a marca é e por que ela é a escolha certa, e repetir essa frase em todo lugar.', cap: 'a frase que explica a sua marca' },
  { n: 'Valor percebido', q: 'Se o cliente enxerga motivo pra pagar o que ela cobra.', c: 'O cliente ainda não enxerga motivo pra pagar mais.', m: 'Parte do valor é percebida. O preço ainda entra cedo na conversa.', f: 'O cliente enxerga valor, e o preço pesa menos.',
    custo: 'Quando o valor não aparece, a marca vira mais uma opção numa lista, e lista se decide por preço. A margem que se perde aí é a que faria falta pra crescer.', faz: 'Mostrar a diferença antes de mostrar o preço, com prova concreta do que muda pra quem escolhe a marca.', cap: 'como mostrar valor antes do preço' },
  { n: 'Lembrança', q: 'Se ela vem à cabeça quando o cliente precisa.', c: 'A marca ainda não aparece na cabeça de quem poderia comprar.', m: 'A marca é lembrada por alguns, mas ainda depende de esforço.', f: 'O cliente lembra da marca na hora em que precisa.',
    custo: 'Quem não é lembrado paga pra ser visto toda vez. Se a divulgação para por um mês, a chegada de clientes sente logo em seguida.', faz: 'Escolher poucos canais e aparecer neles sempre com o mesmo assunto.', cap: 'um plano de 30 dias pra ser lembrado' },
  { n: 'Consistência', q: 'Se ela é a mesma em todo lugar onde aparece.', c: 'A marca muda demais de um lugar pro outro.', m: 'Existe uma cara, mas ela se perde no dia a dia.', f: 'A marca é reconhecida em qualquer lugar.',
    custo: 'Cada vez que a marca aparece de um jeito, ela gasta de novo pra ser reconhecida. E material desalinhado faz a empresa parecer menor do que é.', faz: 'Definir o que nunca muda, na imagem e no texto, e revisar primeiro os pontos que o cliente mais vê.', cap: 'o checklist de tudo que o cliente vê' },
  { n: 'Experiência', q: 'Se quem compra volta e recomenda.', c: 'A relação ainda termina junto com a compra.', m: 'O cliente sai satisfeito, mas voltar depende dele.', f: 'Quem compra volta e traz mais gente.',
    custo: 'Cliente que some depois da compra obriga a empresa a conquistar gente nova o tempo todo. É o caminho mais caro pra crescer.', faz: 'Planejar o contato depois da compra e pedir indicação na hora certa.', cap: 'o roteiro pra o cliente voltar e indicar' },
  { n: 'Gestão', q: 'Se ela é cuidada com direção e com medida.', c: 'A marca anda sem direção e sem medida.', m: 'Existe algum cuidado, mas ainda não é rotina.', f: 'A marca tem direção e é acompanhada de perto.',
    custo: 'Sem direção, cada urgência puxa a marca pra um lado. O que melhora num mês se perde no outro, e fica difícil saber o que funcionou.', faz: 'Escrever as regras básicas da marca e acompanhar três ou quatro números todo mês.', cap: 'a rotina mensal de marca, com os números certos' }
];
// curto: por que pesa | passo: o que muda | risco: nota abaixo de 70 | topo: risco de quem já está forte
const CURTO = {
  'Clareza': { semana: 'Peça pra cinco clientes explicarem, com as palavras deles, o que a empresa faz e por que escolheram ela.', numero: 'Quantos clientes explicam a marca do mesmo jeito', curto: 'Sem uma resposta clara, o cliente completa a frase sozinho. E o mais fácil é comparar preço.', passo: 'Uma frase que explica por que escolher a marca', risco: 'Cliente que não entende e compara por preço', topo: 'A mensagem se dilui conforme a empresa cresce' },
  'Valor percebido': { semana: 'Abra a próxima proposta ou anúncio com um resultado concreto que a marca já entregou, antes de falar de preço.', numero: 'Quantas vendas fecham sem desconto', curto: 'Quando o valor não aparece, a marca vira mais uma opção numa lista.', passo: 'A diferença aparece antes do preço', risco: 'Margem que se perde em cada negociação', topo: 'O diferencial de hoje vira o padrão de amanhã' },
  'Lembrança': { semana: 'Escolha dois canais e um único assunto, e apareça neles toda semana durante um mês.', numero: 'Quantos clientes novos chegam pelo nome', curto: 'Quem não é lembrado paga pra ser visto toda vez.', passo: 'Poucos canais, sempre com o mesmo assunto', risco: 'Venda que vai pra quem foi lembrado antes', topo: 'Outra marca ocupa esse espaço na memória' },
  'Consistência': { semana: 'Coloque lado a lado site, Instagram e o último material enviado. Anote tudo o que parece de outra empresa.', numero: 'Quantos dos pontos mais vistos seguem o mesmo padrão', curto: 'Cada vez que a marca muda, ela gasta de novo pra ser reconhecida.', passo: 'O que nunca muda fica definido', risco: 'Verba gasta pra ser reconhecida de novo', topo: 'Cada material novo abre mais uma exceção' },
  'Experiência': { semana: 'Fale com dez clientes dos últimos meses, sem vender nada, e pergunte como foi a experiência.', numero: 'Quantos clientes voltam ou indicam', curto: 'Cliente que some depois da compra obriga a conquistar gente nova o tempo todo.', passo: 'O contato depois da compra é planejado', risco: 'Cliente que compra uma vez e some', topo: 'O cuidado cai quando o volume aumenta' },
  'Gestão': { semana: 'Escreva em uma página o que a marca pode e o que não pode fazer, e escolha quem responde por ela.', numero: 'Quantas decisões do mês seguiram uma regra escrita', curto: 'Sem direção, o que melhora num mês se perde no outro.', passo: 'Regras simples e números todo mês', risco: 'Avanço de um mês que se perde no outro', topo: 'A rotina para na primeira urgência' }
};
PILARES.forEach(p => Object.assign(p, CURTO[p.n]));
// Índice de maturidade: [nome, nota mínima, descrição]
const ETAPAS = [
  ['Inicial', 0, 'A marca ainda está se formando. O que for decidido agora vai valer por muito tempo.'],
  ['Em estruturação', 35, 'A base existe, mas a marca ainda não trabalha sozinha a favor da empresa.'],
  ['Consistente', 60, 'A marca já ajuda a empresa a crescer. Falta ganhar força onde ela ainda depende de esforço.'],
  ['Referência', 80, 'A marca é um dos pontos mais fortes da empresa. O desafio agora é manter e ampliar.']
];
// Retrato da marca: vale o primeiro que encaixar. s = notas dos 6 pilares.
const TIPOS = [
  [s => s.every(x => x > 65), 'Uma marca madura', 'Todos os pontos estão de pé. O trabalho agora é proteger o que foi construído e crescer.'],
  [s => s[4] > 65 && s[2] <= 50, 'Um segredo bem guardado', 'Quem compra gosta e indica. O que falta é mais gente saber que ela existe.'],
  [s => s[2] > 65 && s[4] <= 50, 'Mais lembrada do que vivida', 'A marca atrai, mas a experiência ainda não confirma tudo o que ela promete.'],
  [s => s[3] > 65 && s[1] <= 50, 'Boa imagem, pouco valor percebido', 'A marca se apresenta bem, mas isso ainda não muda a decisão do cliente.'],
  [s => s[0] > 65 && s[5] <= 50, 'Clara na ideia, solta na prática', 'A marca sabe o que quer dizer, mas o dia a dia ainda não segue essa direção.'],
  [s => s[1] > 65 && s[2] <= 50, 'Valorizada por poucos', 'Quem conhece enxerga valor. Falta mais gente chegar até ela.'],
  [s => Math.max(...s) < 40, 'Uma marca em formação', 'Muita coisa ainda está por construir, e isso permite começar pela ordem certa.'],
  [() => true, 'Uma marca em evolução', 'Já existe base pra crescer. O próximo salto vem de resolver poucos pontos, na ordem certa.']
];
// Cruzamentos: r = os pontos das 12 respostas, de 0 a 3. a = o que foi marcado (a[4]: canais, a[8]: relação). O resultado mostra os 2 primeiros que valerem.
const CRUZA = [
  [r => r[9] >= 2 && r[5] <= 1, 'Quem conhece recomenda, mas pouca gente conhece', 'Os clientes indicam, e isso é o mais difícil de conseguir. Mesmo assim, a marca ainda circula pouco. O melhor argumento dela está preso com quem já comprou.'],
  [r => r[7] >= 2 && r[2] <= 1, 'A imagem está organizada, mas ainda não muda a decisão', 'A marca aparece de um jeito consistente e, mesmo assim, outros fatores pesam mais na escolha. O problema parece não ser visual. Trocar o logo agora pode ser investir no lugar errado.'],
  [r => r[1] <= 1 && r[2] <= 1, 'Quem fala com todo mundo acaba comparado com todo mundo', 'O público não está definido e a marca pesa pouco na decisão. Uma coisa puxa a outra: sem escolher pra quem é, ela vira mais uma opção.'],
  [r => r[0] <= 1 && r[3] <= 1, 'Falta um motivo que defenda o preço', 'Ainda não há uma razão clara pra escolher a marca, e um aumento pequeno já afastaria clientes. As duas respostas falam da mesma coisa. Resolver a primeira ajuda na segunda.'],
  [r => r[5] >= 2 && r[4] <= 1, 'A marca é conhecida, mas não é procurada', 'Ela está entre as lembradas, só que os clientes novos não chegam por causa disso. Vale perguntar aos próximos 10 clientes como eles encontraram a empresa.'],
  [r => r[0] >= 2 && r[6] <= 1, 'A mensagem está mais forte do que a imagem', 'Existe um bom motivo pra escolher a marca, mas ele não aparece no que ela mostra. Quem conversa entende o valor. Quem só vê, passa direto.'],
  [r => r[9] >= 2 && r[8] <= 1, 'A indicação acontece sem ninguém cuidar dela', 'Os clientes indicam mesmo sem um contato planejado depois da compra. Com um caminho simples, esse número tem espaço pra crescer sem depender de anúncio.'],
  [r => r[10] <= 1 && r[11] <= 1, 'Sem direção e sem medida, marca vira questão de gosto', 'As decisões não seguem uma estratégia e o resultado não é acompanhado. Assim, o que foi construído se perde na próxima mudança.'],
  [r => r[3] >= 2 && r[5] <= 1, 'O valor existe, falta mais gente ver', 'Os clientes ficariam mesmo com um aumento de preço, sinal de que enxergam valor. O limite do crescimento está em quantas pessoas conhecem a marca.'],
  [(r, a) => r[4] <= 1, 'Se o esforço para, a chegada de clientes para junto', 'Os clientes novos vêm de canais que só funcionam enquanto a empresa investe tempo ou dinheiro neles. Eles são importantes. O que falta é a marca trazer uma parte desses clientes sozinha.'],
  [(r, a) => a[8] == 3, 'A recorrência existe, mas ainda dá trabalho', 'O cliente continua, só que precisa ser chamado todo mês. Quando a marca é lembrada na hora certa, uma parte dessa ativação deixa de ser necessária.'],
  [(r, a) => r[4] == 2 && a[4].includes(2) && a[4].length == 1, 'A chegada de clientes depende da memória dos outros', 'Indicação é o melhor sinal de confiança que existe. O risco é depender só dela, porque a empresa não controla quando ela acontece.'],
  [r => r[11] == 2, 'Os números mostram alcance, mas não mostram força', 'Seguidores e contatos dizem se a divulgação foi bem. Pra saber se a marca ficou mais forte, vale acompanhar também quantos chegam pelo nome e quantos vêm por indicação.'],
  [() => true, 'As respostas contam a mesma história', 'Não apareceu contradição grande entre os pontos. Quando é assim, o ganho vem de seguir uma ordem, e não de tentar mexer em tudo ao mesmo tempo.']
];
const SEGMENTO = {
  'Agro': 'No agro, relação e palavra valem muito. A marca precisa levar essa confiança pra onde a conversa pessoal não chega.',
  'Alimentação': 'Em alimentação, a decisão é rápida. Ser reconhecido de longe conta tanto quanto ser bom.',
  'Automotivo': 'No setor automotivo, o cliente tem medo de escolher errado. A marca que passa segurança sai na frente antes do orçamento.',
  'Beleza e estética': 'Em beleza e estética, o cliente escolhe com quem se identifica. A marca precisa mostrar estilo e cuidado antes da primeira visita.',
  'Comércio e varejo': 'No comércio, trocar de loja é fácil. A marca é o que faz o cliente voltar sem precisar de promoção.',
  'Construção civil': 'Na construção, a decisão é cara e demorada. A marca precisa dar segurança do primeiro contato até o fechamento.',
  'Educação': 'Em educação, o que se escolhe é uma promessa de futuro. A marca precisa mostrar que cumpre.',
  'Eventos e lazer': 'Em eventos e lazer, o cliente compra a expectativa. A marca começa a entregar a experiência bem antes do dia.',
  'Finanças e seguros': 'Em finanças e seguros, todo mundo promete segurança. Ganha quem explica a diferença de um jeito simples.',
  'Imobiliário': 'No mercado imobiliário, a escolha é grande e emocional. A marca precisa ser lembrada muito antes da hora da compra.',
  'Indústria': 'Na indústria, produtos parecidos são comuns. A marca ajuda a definir quem entra na conversa como referência e quem entra só pra comparar.',
  'Jurídico e contábil': 'No jurídico e contábil, o serviço é difícil de comparar por quem é de fora. A marca traduz competência em confiança.',
  'Logística e transporte': 'Em logística e transporte, é fácil virar só mais um valor na cotação. A marca ajuda a empresa a ser escolhida por outros motivos.',
  'Marketing e design': 'Em marketing e design, a própria marca é a primeira amostra do trabalho. O cliente avalia por ela antes de pedir o portfólio.',
  'Moda': 'Na moda, o produto muda a cada estação. A marca é o que continua e faz o cliente voltar na próxima.',
  'Pet': 'No mercado pet, quem compra escolhe por afeto e confiança. A marca precisa transmitir os dois rápido.',
  'Saúde': 'Em saúde, a escolha passa por confiança. Marca confusa gera dúvida, e dúvida aqui pesa mais.',
  'Serviços': 'Em serviços, o cliente decide antes de ver o resultado. A marca é uma das poucas provas que ele tem nessa hora.',
  'Tecnologia': 'Em tecnologia, a novidade de hoje pode ser copiada amanhã. Confiança é bem mais difícil de copiar.',
  'Turismo e hotelaria': 'Em turismo e hotelaria, a escolha acontece de longe e pela tela. A marca precisa dar vontade e segurança ao mesmo tempo.',
  'Outro': 'Em qualquer mercado, quando o cliente não percebe a diferença, o preço ganha peso.'
};
const TAMANHO = {
  'Até 10': 'Com até 10 pessoas, a mudança é rápida. Uma boa decisão de marca chega em toda a empresa na mesma semana.',
  '11 a 50': 'Entre 11 e 50 pessoas, a marca deixa de ser informal. É a fase em que o que não está escrito começa a se perder.',
  '51 a 200': 'Com mais de 50 pessoas, muita gente representa a marca todos os dias. Sem direção clara, cada área cria a sua versão.',
  '201 a 500': 'Entre 201 e 500 pessoas, a marca passa por muitas áreas e lideranças. O que não vira regra simples acaba virando opinião.',
  '501 a 1.000': 'Com mais de 500 pessoas, marca é gestão. O desafio é fazer áreas, unidades e lideranças contarem a mesma história.',
  'Mais de 1.000': 'Com mais de 1.000 pessoas, a marca precisa funcionar sem depender de quem a criou. Governança e simplicidade contam mais do que novidade.'
};
