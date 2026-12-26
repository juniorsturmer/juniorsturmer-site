# Criativo "Quem fundou essas marcas?"

Template 1080 x 1350 (sai em 2160 x 2700) medido sobre o criativo original. Esta pasta não entra no site publicado.

1. Copie `pautas/_modelo.json` para `pautas/<segmento>.json` e preencha 8 marcas.
2. Fotos: `python3 recortar.py foto.jpg fotos/nome.png` (tira o fundo, aplica o P&B quente, enquadra a cabeça).
3. Logos: SVG ou PNG com fundo transparente em `logos/`. `cor` pinta um SVG de uma cor só; `escalaLogo` ajusta o tamanho.
4. `node render.mjs pautas/<segmento>.json` gera `saida/<segmento>.png`. Com `--rascunho`, o que falta vira espaço reservado.

Campos opcionais: `ajustes` (por foto: `escala`, `x`), `titulo` (o trecho entre `[ ]` recebe o risco verde), `handle`, `rodape`.

Conferir antes de publicar: nome dos fundadores, ano de fundação, identidade da pessoa na foto e licença da foto.

## Especificação

| Item | Valor |
|---|---|
| Fundo | `#F8F3E9` |
| Texto | `#0A0A0A` |
| Verde (risco e setas) | `#D6F50A` |
| Fios | `#D9D5CA`, 1 px, de x=160 a 920; y = 433, 622, 807, 992, 1175 |
| Divisor central | x=540, y de 433 a 1155 |
| Fonte | Google Sans Flex (OFL), a mais próxima da original |
| Título | 116.5 px, peso 365, linhas de base 267 e 364 |
| Nomes / marcas | 15.6 px; marca em peso 500, ano em 400 |
| @ / rodapé | 13.6 px com +6.1 de espaçamento / 14.8 px com +1 |
| Fotos | P&B quente, sem fundo, cortadas retas na base |
| Logos | área visual igual, teto de 152 x 90 px |
