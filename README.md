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
- O rodapé mostra a versão publicada (`v1.2`), e ela vai junto com cada entrega na
  coluna `Versão do formulário`. É assim que se confere se o site no ar está atualizado.
- O script responde HTTP 200 mesmo quando recusa a entrega, então o formulário lê o
  corpo da resposta: se vier `ok:false`, a aluna vê o motivo em vez de uma confirmação
  falsa.

## Banco de dados (Postgres) · `api/`

Além da planilha, cada entrega é gravada numa tabela Postgres, **com o e-mail como
chave**. O navegador não fala direto com o banco, então há uma API pequena (Node +
`pg`) em `api/`, que precisa rodar **na mesma rede do Postgres** (o host
`bancos_de_dados_pesquisa_db` é um nome interno do Docker).

| Item | Detalhe |
| --- | --- |
| Tabela | `certidoes_renascimento` (criada sozinha na primeira subida; veja `api/schema.sql`) |
| Chave | `email`, sempre minúsculo e sem espaços, índice único |
| Respostas | coluna `respostas` (JSONB): lista `{coluna, valor}` na ordem do formulário, só campos preenchidos |
| Reenvio | mesmo e-mail atualiza a linha (não duplica). `envios` só sobe quando o `id_entrega` é outro |

**Respostas separadas:** a tabela `certidoes_renascimento_respostas` guarda uma linha por
pergunta respondida (`certidao_id`, `email`, `ordem`, `coluna`, `valor`), só deste
formulário. A API a reescreve junto com a certidão, na mesma transação, e a migração
preenche as certidões que já existiam. Apagar uma certidão apaga as respostas dela.

```sql
-- as respostas de um e-mail, na ordem do formulário
SELECT ordem, coluna, valor FROM certidoes_renascimento_respostas
WHERE email = 'maria@exemplo.com' ORDER BY ordem;

-- quem respondeu algo parecido a uma pergunta
SELECT email, valor FROM certidoes_renascimento_respostas
WHERE coluna ILIKE '%Quem sou eu%' AND valor ILIKE '%texto%';
```

**Subir a API** (Dockerfile em `api/`; variáveis em `api/.env.example`):

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | conexão. Senha com `@` precisa ir codificada: `imc@102030` → `imc%40102030` |
| `TOKEN_LEITURA` | segredo para consultar certidões. Sem ele a leitura fica desligada |
| `ALLOWED_ORIGINS` | domínio(s) do formulário (CORS). Vazio = qualquer origem |

**Ligar o formulário:** preencher `CONFIG.API_URL` no `index.html` com a URL pública da API.
Vazio = só planilha, como antes. Se a API cair, a aluna ainda entrega (a planilha
recebe) e o erro vai só para o console do navegador.

**Recuperar pelo e-mail** (chamada de servidor para servidor — nunca do navegador da aluna):

```
GET {API_URL}/certidoes?email=maria@exemplo.com
Authorization: Bearer {TOKEN_LEITURA}
```

Devolve `{ ok, certidao: { email, nome, turma, versao, envios, respostas[], criado_em, atualizado_em } }`
ou `404` se não houver certidão para o e-mail. Não há leitura sem token: as respostas
são dados sensíveis e o e-mail sozinho não prova quem pergunta.

## Dados

As respostas contêm dados sensíveis. O acesso é controlado apenas pelo
compartilhamento da planilha de destino — restringir a Elainne e à equipe
autorizada.
