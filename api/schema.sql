-- Certidão de Renascimento · tabela de respostas
-- Uma linha por aluna(o). O e-mail (minúsculo, sem espaços) é a chave de consulta.
-- A API executa este arquivo na inicialização; é seguro rodar várias vezes.

CREATE TABLE IF NOT EXISTS certidoes_renascimento (
  id             BIGSERIAL PRIMARY KEY,
  email          TEXT        NOT NULL,
  nome           TEXT        NOT NULL DEFAULT '',
  turma          TEXT        NOT NULL DEFAULT '',
  versao         TEXT        NOT NULL DEFAULT '',   -- versão do formulário que gerou a entrega
  id_entrega     TEXT        NOT NULL DEFAULT '',   -- id guardado no aparelho; reenvio igual não conta como nova entrega
  envios         INTEGER     NOT NULL DEFAULT 1,    -- quantas entregas distintas já chegaram deste e-mail
  respostas      JSONB       NOT NULL,              -- [{"coluna": "...", "valor": "..."}], na ordem do formulário, só campos preenchidos
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT certidoes_renascimento_email_minusculo CHECK (email = lower(btrim(email)))
);

CREATE UNIQUE INDEX IF NOT EXISTS certidoes_renascimento_email_uq
  ON certidoes_renascimento (email);

-- Respostas separadas: uma linha por pergunta respondida, só deste formulário.
-- É reescrita a cada entrega (o JSONB acima continua sendo a cópia completa).
CREATE TABLE IF NOT EXISTS certidoes_renascimento_respostas (
  id           BIGSERIAL PRIMARY KEY,
  certidao_id  BIGINT  NOT NULL REFERENCES certidoes_renascimento (id) ON DELETE CASCADE,
  email        TEXT    NOT NULL,   -- repetido de propósito: permite pesquisar sem JOIN
  ordem        INTEGER NOT NULL,   -- posição da pergunta no formulário (1 = primeira)
  coluna       TEXT    NOT NULL,   -- texto da pergunta, igual ao cabeçalho da planilha
  valor        TEXT    NOT NULL,
  CONSTRAINT certidoes_renascimento_respostas_ordem_uq UNIQUE (certidao_id, ordem)
);

CREATE INDEX IF NOT EXISTS certidoes_renascimento_respostas_email_idx
  ON certidoes_renascimento_respostas (email);

-- Preenche a partir das certidões que já existiam antes desta tabela.
INSERT INTO certidoes_renascimento_respostas (certidao_id, email, ordem, coluna, valor)
SELECT c.id, c.email, x.ordem, x.r->>'coluna', x.r->>'valor'
  FROM certidoes_renascimento c
 CROSS JOIN LATERAL jsonb_array_elements(c.respostas) WITH ORDINALITY AS x(r, ordem)
 WHERE NOT EXISTS (SELECT 1 FROM certidoes_renascimento_respostas q WHERE q.certidao_id = c.id);
