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
