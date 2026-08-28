# Certidão de Renascimento · Holo Cocriação

Formulário web da Certidão de Renascimento (Edição Frequência Blindada).
Conteúdo e autoria intelectual: Elainne Ourives.

## Arquivos

| Arquivo | Função |
| --- | --- |
| `index.html` | O formulário completo: identidade visual, 26 blocos, 5 sonhos, Certidão Oficial, salvamento automático no aparelho da aluna, entrega e cópia para download. Página única, sem dependências além do Google Fonts (o logotipo já está embutido em base64). |
| `Codigo_AppsScript.gs` | Script do Google Apps Script que recebe cada entrega, grava uma linha na planilha da equipe e envia a cópia por e-mail para a aluna. |
| `GUIA_INSTALACAO.md` | Passo a passo de instalação e publicação (≈15 minutos). |

## Antes de publicar

Preencher o bloco `CONFIG` no topo do `<script>` do `index.html`:

```js
const CONFIG = {
  ENDPOINT: "",            // obrigatório — URL /exec do Web App do Apps Script
  LINK_PRIVACIDADE: "",    // opcional
  CANAL_DADOS: "",         // opcional
  ENVIAR_COPIA_ALUNO: true,
  ...
};
```

Sem o `ENDPOINT`, o formulário funciona mas não consegue entregar as respostas.
O detalhamento de cada campo está no `GUIA_INSTALACAO.md`.

## Publicação

O `index.html` está na raiz do repositório, então qualquer hospedagem estática
serve sem configuração adicional — Vercel, Netlify, GitHub Pages ou subdomínio
próprio (ex.: `certidao.holococriacao.com.br`). Não publicar em serviço que
injete anúncios ou rastreadores.

## Alterar as perguntas

Todo o conteúdo está no bloco `ETAPAS` do `index.html`, em texto simples.
Editar um rótulo ali é suficiente: o formulário se redesenha sozinho e a
planilha cria automaticamente a coluna de qualquer pergunta nova.

## Como a entrega chega na planilha

Ao entregar, o formulário monta ~354 colunas (uma por pergunta) e envia tudo para o
Web App do Apps Script, que grava uma linha na aba `Certidões`.

- Cada rótulo de coluna é único. Perguntas repetidas entre os cinco sonhos levam o
  prefixo do sonho (`SONHO 3 · Nome do sonho`), senão as cinco respostas cairiam na
  mesma coluna e quatro se perderiam.
- O script amplia a planilha quando ela é menor que o número de colunas necessárias
  (uma planilha nova do Google nasce com 26).
- Cada entrega carrega um `ID da entrega` guardado no aparelho da aluna. Reenviar
  reescreve a mesma linha em vez de duplicá-la — inclusive quando a primeira tentativa
  chegou ao servidor mas a resposta se perdeu no caminho.
- O rodapé mostra a versão publicada (`v1.1`), e ela vai junto com cada entrega na
  coluna `Versão do formulário`. É assim que se confere se o site no ar está atualizado.
- O script responde HTTP 200 mesmo quando recusa a entrega, então o formulário lê o
  corpo da resposta: se vier `ok:false`, a aluna vê o motivo em vez de uma confirmação
  falsa.

## Dados

As respostas contêm dados sensíveis. O acesso é controlado apenas pelo
compartilhamento da planilha de destino — restringir a Elainne e à equipe
autorizada.
