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

## Dados

As respostas contêm dados sensíveis. O acesso é controlado apenas pelo
compartilhamento da planilha de destino — restringir a Elainne e à equipe
autorizada.
