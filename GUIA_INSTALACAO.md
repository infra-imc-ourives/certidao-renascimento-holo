# Certidão de Renascimento · Guia de instalação

Três arquivos:

1. `index.html`: o formulário completo (identidade visual, 26 blocos, 5 sonhos, Certidão Oficial, salvamento automático no aparelho da aluna, botão de entrega e cópia para download).
2. `Codigo_AppsScript.gs`: o script que recebe cada entrega e grava uma linha na planilha da equipe.
3. Este guia.

Tempo estimado de instalação: 15 minutos.

## Passo 1: criar a planilha de respostas

1. Crie uma planilha nova no Google Drive da IMC Ourives (sugestão de nome: `Certidões de Renascimento · Holo 21`).
2. Restrinja o compartilhamento apenas a quem lerá as Certidões (Elainne, equipe autorizada). As respostas contêm dados sensíveis.

## Passo 2: instalar o script

1. Na planilha, menu **Extensões → Apps Script**.
2. Apague o conteúdo do editor e cole todo o conteúdo de `Codigo_AppsScript.gs`.
3. Salve (ícone de disquete).
4. Clique em **Implantar → Nova implantação**.
5. Em "Selecionar tipo", escolha **App da Web**.
6. Configure:
   - Descrição: `Certidão Holo`
   - Executar como: **Eu** (a conta dona da planilha)
   - Quem pode acessar: **Qualquer pessoa**
7. Clique em **Implantar**, autorize as permissões quando o Google pedir, e copie a **URL do app da Web** (termina em `/exec`).

Se o Google mostrar o aviso "app não verificado", clique em Avançado → Acessar (não seguro). É o padrão para scripts internos.

O `TOKEN` do script serve para descartar envios acidentais, não é senha: ele viaja
dentro do `index.html`, que é público. Quem descobrir a URL do app pode gravar uma
linha na planilha. Se aparecerem linhas estranhas, troque o `TOKEN` no script e no
`index.html` e publique de novo.

## Passo 3: ativar o envio no formulário

Abra `index.html` em um editor de texto e preencha os três campos no topo do bloco `CONFIG`:

```
ENDPOINT: "https://script.google.com/macros/s/.../exec",
LINK_PRIVACIDADE: "https://...",        (opcional)
CANAL_DADOS: "e-mail ou WhatsApp",       (opcional)
ENVIAR_COPIA_ALUNO: true,
```

Só o `ENDPOINT` é obrigatório. `LINK_PRIVACIDADE` e `CANAL_DADOS` correspondem à frase que já existe no documento de Elainne ("Política de privacidade vigente: consulte o link disponibilizado na plataforma do Holo. Canal oficial para informações, correção ou exclusão de dados: ______"). Se ficarem vazios, o formulário mostra a frase original e omite a linha do canal.

`ENVIAR_COPIA_ALUNO: true` faz a aluna receber, ao entregar, um e-mail com a Certidão completa (todas as perguntas e respostas), enviado pela conta Google dona da planilha. Para desligar, troque para `false`. Limite do Google: 100 e-mails por dia em conta pessoal, 1.500 por dia em conta Google Workspace. No script, é possível definir o nome do remetente e o e-mail de resposta (`NOME_REMETENTE`, `RESPONDER_PARA`).

Salve. Nada mais precisa ser editado.

## Passo 4: publicar o formulário

Qualquer hospedagem de arquivo estático serve. Opções, da mais simples para a mais integrada:

- **Vercel / Netlify**: arrastar a pasta com o `index.html`. Mesmo caminho já usado no dashboard da campanha.
- **Subdomínio próprio**, por exemplo `certidao.holococriacao.com.br`.
- **Dentro do app Elainne Ourives / Hubla**: incorporar o link como aula ou botão do Ciclo 0.

Não publicar em serviço que injete anúncios ou rastreadores.

## Como saber qual versão está publicada

O rodapé do formulário mostra a versão (`v1.1`). Se o site publicado não mostrar a
versão, ou mostrar uma anterior, o arquivo no ar não é o mais recente: republique o
`index.html` deste repositório. A versão fica no topo do `<script>`, na constante
`VERSAO`, e acompanha cada entrega na planilha.

## Passo 5: testar

1. Abra o link publicado, preencha nome, e-mail, marque os seis itens do acordo, avance até a última etapa, assine e clique em **Entregar minha Certidão**.
2. Confira se a linha apareceu na aba `Certidões` da planilha (o cabeçalho e as colunas necessárias são criados automaticamente na primeira entrega).
3. Opcional: volte em **Rever minhas respostas**, mude uma resposta e clique em **Atualizar minha entrega**. A mesma linha deve ser atualizada, sem criar uma segunda.
4. Apague a linha de teste.

Se a entrega for recusada pelo script (por exemplo, token diferente), o formulário
mostra o motivo em vermelho em vez de dizer que entregou. Nenhuma resposta se perde:
elas continuam salvas no aparelho.

## Como a aluna usa

- Preenche em quantas sessões quiser. O progresso fica salvo no navegador e no aparelho em que começou (se trocar de celular para computador, começa do zero: avisar isso na orientação de entrega).
- Pode pular qualquer pergunta. Só são obrigatórios: nome, e-mail, os seis itens do acordo e a assinatura final.
- Ao entregar, pode baixar uma cópia em texto da própria Certidão.
- Depois de entregar, pode rever as respostas e clicar em **Atualizar minha entrega**. A linha dela na planilha é reescrita, não duplicada (o formulário guarda um identificador da entrega no próprio aparelho).

## Onde a equipe vê as respostas

Na planilha criada no Passo 1, aba **Certidões**. Cada Certidão entregue vira uma linha; cada pergunta vira uma coluna, com o texto da pergunta no cabeçalho (cerca de 350 colunas; o script amplia a planilha sozinho, já que uma planilha nova nasce com 26). As quatro primeiras colunas ficam congeladas: data de envio, turma, acordo e nome. As tabelas viram colunas do tipo `Diante do medo · Quem eu fui`; opções marcadas ficam separadas por ` | `.

Perguntas que se repetem entre os cinco sonhos são identificadas pelo sonho a que
pertencem: `SONHO 1 · Nome do sonho`, `SONHO 2 · Nome do sonho`, e assim por diante.
As duas últimas colunas são técnicas e não devem ser apagadas nem reordenadas:
`ID da entrega` é o que permite ao script reescrever a linha de uma aluna que reenviou,
em vez de criar uma linha nova; `Versão do formulário` registra qual versão do
`index.html` gerou aquela entrega.

Quem tem acesso à planilha vê tudo; quem não tem, não vê nada. Não existe painel separado.

Para leitura individual, recomenda-se um Google Docs por aluna gerado a partir da linha (pode ser automatizado em uma segunda etapa) ou a leitura direta pela MestrIA.

## Alterar perguntas depois

Todo o conteúdo está no bloco `ETAPAS` dentro do `index.html`, em texto simples. Editar um rótulo ali é suficiente; o formulário se redesenha sozinho. Se uma pergunta for adicionada após as primeiras entregas, a planilha cria a coluna nova automaticamente.
