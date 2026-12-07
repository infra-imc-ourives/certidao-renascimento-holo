/**
 * API da Certidão de Renascimento · Holo Cocriação
 *
 *   POST /certidoes            recebe a entrega do formulário e grava/atualiza a linha do e-mail
 *   GET  /certidoes?email=...  devolve a Certidão daquele e-mail (exige TOKEN_LEITURA)
 *   GET  /health               confere se a API e o banco estão de pé
 *
 * Configuração só por variáveis de ambiente — veja .env.example.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const { Pool } = require("pg");

const DATABASE_URL = process.env.DATABASE_URL;
const TOKEN_ENVIO = process.env.TOKEN_ENVIO || "holo-certidao"; // o mesmo que o formulário envia
const TOKEN_LEITURA = process.env.TOKEN_LEITURA || "";          // sem ele, a leitura fica desligada
const ORIGENS = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
const PORT = Number(process.env.PORT) || 3000;

if (!DATABASE_URL) {
  console.error("DATABASE_URL não definida.");
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL, max: 5, connectionTimeoutMillis: 8000 });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizarEmail = (s) => String(s || "").trim().toLowerCase();

function tokenConfere(recebido, esperado) {
  if (!esperado) return false;
  const a = crypto.createHash("sha256").update(String(recebido || "")).digest();
  const b = crypto.createHash("sha256").update(esperado).digest();
  return crypto.timingSafeEqual(a, b);
}

const app = express();
app.disable("x-powered-by");

// O formulário envia text/plain (evita pré-voo de CORS e segue o mesmo formato do Apps Script).
app.use(express.text({ type: "*/*", limit: "2mb" }));

// CORS: só para o formulário. Sem ALLOWED_ORIGINS, aceita qualquer origem (o envio já exige o token).
app.use((req, res, next) => {
  const origem = req.headers.origin;
  if (origem && (ORIGENS.length === 0 || ORIGENS.includes(origem))) {
    res.setHeader("Access-Control-Allow-Origin", ORIGENS.length === 0 ? "*" : origem);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch (err) {
    console.error("health:", err.message);
    res.status(503).json({ ok: false });
  }
});

app.post("/certidoes", async (req, res) => {
  let dados;
  try {
    dados = JSON.parse(req.body || "");
  } catch {
    return res.status(400).json({ ok: false, erro: "corpo inválido" });
  }
  if (!dados || typeof dados !== "object" || !tokenConfere(dados.token, TOKEN_ENVIO)) {
    return res.status(401).json({ ok: false, erro: "token inválido" });
  }

  const email = normalizarEmail(dados.emailAluno);
  if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, erro: "e-mail inválido" });

  const { colunas, valores } = dados;
  if (!Array.isArray(colunas) || !Array.isArray(valores) || !colunas.length || colunas.length !== valores.length) {
    return res.status(400).json({ ok: false, erro: "entrega sem colunas" });
  }
  const turmaIdx = colunas.indexOf("Turma");
  const respostas = [];
  colunas.forEach((c, i) => {
    const v = valores[i];
    if (v === "" || v === null || v === undefined) return;
    // o Postgres rejeita o caractere NUL em texto e em JSONB
    respostas.push({ coluna: String(c).replace(/\u0000/g, ""), valor: String(v).replace(/\u0000/g, "") });
  });

  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    const r = await cliente.query(
      `INSERT INTO certidoes_renascimento (email, nome, turma, versao, id_entrega, respostas)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT (email) DO UPDATE SET
         nome          = EXCLUDED.nome,
         turma         = EXCLUDED.turma,
         versao        = EXCLUDED.versao,
         respostas     = EXCLUDED.respostas,
         envios        = CASE WHEN certidoes_renascimento.id_entrega IS DISTINCT FROM EXCLUDED.id_entrega
                              THEN certidoes_renascimento.envios + 1 ELSE certidoes_renascimento.envios END,
         id_entrega    = EXCLUDED.id_entrega,
         atualizado_em = now()
       RETURNING id, (xmax = 0) AS criada`,
      [
        email,
        String(dados.nomeAluno || "").trim(),
        turmaIdx === -1 ? "" : String(valores[turmaIdx] || ""),
        String(dados.versao || ""),
        String(dados.idEntrega || ""),
        JSON.stringify(respostas),
      ]
    );
    const certidaoId = r.rows[0].id;

    // Respostas separadas: reescreve o conjunto inteiro da certidão na mesma transação.
    await cliente.query("DELETE FROM certidoes_renascimento_respostas WHERE certidao_id = $1", [certidaoId]);
    if (respostas.length) {
      await cliente.query(
        `INSERT INTO certidoes_renascimento_respostas (certidao_id, email, ordem, coluna, valor)
         SELECT $1, $2, t.ordem, t.coluna, t.valor
           FROM unnest($3::int[], $4::text[], $5::text[]) AS t(ordem, coluna, valor)`,
        [
          certidaoId,
          email,
          respostas.map((_, i) => i + 1),
          respostas.map((x) => x.coluna),
          respostas.map((x) => x.valor),
        ]
      );
    }
    await cliente.query("COMMIT");
    res.json({ ok: true, atualizada: !r.rows[0].criada });
  } catch (err) {
    await cliente.query("ROLLBACK").catch(() => {});
    console.error("gravar:", err.message);
    res.status(500).json({ ok: false, erro: "falha ao gravar" });
  } finally {
    cliente.release();
  }
});

app.get("/certidoes", async (req, res) => {
  if (!TOKEN_LEITURA) return res.status(503).json({ ok: false, erro: "leitura desativada" });
  const bearer = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!tokenConfere(bearer, TOKEN_LEITURA)) return res.status(401).json({ ok: false, erro: "não autorizado" });

  const email = normalizarEmail(req.query.email);
  if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, erro: "e-mail inválido" });

  try {
    const r = await pool.query(
      `SELECT email, nome, turma, versao, envios, respostas, criado_em, atualizado_em
         FROM certidoes_renascimento WHERE email = $1`,
      [email]
    );
    if (!r.rows.length) return res.status(404).json({ ok: false, erro: "nenhuma certidão para este e-mail" });
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true, certidao: r.rows[0] });
  } catch (err) {
    console.error("ler:", err.message);
    res.status(500).json({ ok: false, erro: "falha ao consultar" });
  }
});

async function iniciar() {
  await pool.query(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
  app.listen(PORT, () => console.log(`API da Certidão ouvindo na porta ${PORT}`));
}

if (require.main === module) {
  iniciar().catch((err) => {
    console.error("falha ao iniciar:", err.message);
    process.exit(1);
  });
}

module.exports = { app, pool, iniciar };
