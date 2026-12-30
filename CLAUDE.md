# Site juniorsturmer.com.br

## Regra do blog: todo post sai em português e em inglês

Vale para qualquer post novo ou alterado em `conteudo/blog/`, venha de onde vier o pedido. Um post só está pronto para publicar quando o mesmo arquivo tem as duas versões.

1. Junto com o texto em português, preencha o campo `en:` no cabeçalho do arquivo: `titulo`, `resumo`, `capa_alt`, `slug` e `texto` (modelo abaixo).
2. A versão em inglês é o texto inteiro, nunca um resumo: mesmos subtítulos, listas, citação, imagens, links, números e fontes. Adapte para soar natural em inglês, sem traduzir ao pé da letra. Explique em poucas palavras o que só um brasileiro conhece.
3. Não use travessão. Na citação e nas listas, mantenha a mesma marcação do português, porque o site monta o layout a partir dela.
4. Links para outros posts usam o endereço em português (`/blog/endereco-do-post/`). O site troca pela versão em inglês.
5. Ao editar um post em português, atualize também o `en.texto`. Não troque o `slug` em inglês de um post já publicado.
6. Antes de publicar, rode `npm install && npm run build`. O log precisa mostrar o mesmo número de artigos em `/blog/` e `/en/blog/`, sem a linha "ATENÇÃO".

O Junior aprova o texto em português. A versão em inglês faz parte da mesma publicação e não precisa de um pedido à parte.

```
---
titulo: "Título em português"
resumo: "Resumo em português."
data: 2026-12-30
categoria: Branding
capa: /blog/imagens/nome-da-capa.jpg
capa_alt: "Descrição da capa em português."
destaque: false
rascunho: false
linkedin: ""
en:
  titulo: "Title in English"
  resumo: "Summary in English."
  capa_alt: "Cover description in English."
  slug: "title-in-english"
  linkedin: ""
  texto: |
    Full article in English, in markdown,
    with 4 spaces at the start of every line.
---
Texto completo em português, em markdown.
```

Se um post chegar sem inglês, o card aparece em `/en/blog/` com o aviso "In Portuguese" e abre a versão em português. É só uma proteção: complete o `en:` assim que possível.
