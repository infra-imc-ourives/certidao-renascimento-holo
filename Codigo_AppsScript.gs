/**
 * CERTIDÃO DE RENASCIMENTO · HOLO COCRIAÇÃO
 * Recebe as respostas do formulário (index.html), grava uma linha por aluna(o)
 * na planilha vinculada a este script e, se configurado, envia uma cópia
 * completa da Certidão para o e-mail da aluna(o).
 *
 * Instalação: veja o arquivo GUIA_INSTALACAO.md
 */

var NOME_ABA = "Certidões";
var TOKEN = "holo-certidao";                 // igual ao token enviado pelo formulário
var NOME_REMETENTE = "Holo Cocriação";        // nome que aparece no e-mail da aluna
var RESPONDER_PARA = "";                      // e-mail de suporte para respostas (opcional)
var ASSUNTO_COPIA = "Sua Certidão de Renascimento · Holo Cocriação";
var COL_ID = "ID da entrega";                 // coluna técnica: evita linha duplicada em reenvio
var COL_ERRO_EMAIL = "Cópia por e-mail";
var COL_VERSAO = "Versão do formulário";     // coluna técnica: qual build gerou a entrega

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (!e || !e.postData || !e.postData.contents) return resposta({ ok: false, erro: "requisição vazia" });
    var dados = JSON.parse(e.postData.contents);
    if (dados.token !== TOKEN) return resposta({ ok: false, erro: "token inválido" });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var aba = ss.getSheetByName(NOME_ABA) || ss.insertSheet(NOME_ABA);
    var colunas = dados.colunas || [];
    var valores = dados.valores || [];
    if (!colunas.length) return resposta({ ok: false, erro: "entrega sem colunas" });

    // Cabeçalho: criado na primeira entrega; colunas novas são acrescentadas se surgirem.
    // A contagem por rótulo evita que dois campos de mesmo nome virem uma coluna só.
    var ultimaCol = aba.getLastColumn();
    var cabecalho = ultimaCol > 0 ? aba.getRange(1, 1, 1, ultimaCol).getValues()[0] : [];
    var existentes = contar(cabecalho);
    var vistas = {};
    var novas = [];
    colunas.forEach(function (c) {
      vistas[c] = (vistas[c] || 0) + 1;
      if (vistas[c] > (existentes[c] || 0)) novas.push(c);
    });
    if (novas.indexOf(COL_ID) === -1 && !existentes[COL_ID]) novas.push(COL_ID);
    if (novas.indexOf(COL_VERSAO) === -1 && !existentes[COL_VERSAO]) novas.push(COL_VERSAO);

    if (novas.length) {
      garantirColunas(aba, cabecalho.length + novas.length);
      aba.getRange(1, cabecalho.length + 1, 1, novas.length).setValues([novas]);
      cabecalho = cabecalho.concat(novas);
      aba.getRange(1, 1, 1, cabecalho.length).setFontWeight("bold").setBackground("#01132C").setFontColor("#00C7E9");
      aba.setFrozenRows(1);
      aba.setFrozenColumns(Math.min(4, cabecalho.length));
    }

    // Monta a linha consumindo cada rótulo repetido uma vez, na ordem de envio
    var proxima = {};
    var linha = cabecalho.map(function (c) {
      var i = colunas.indexOf(c, proxima[c] || 0);
      if (i === -1) return "";
      proxima[c] = i + 1;
      return valores[i];
    });

    // Uma entrega = uma linha. Reenvio da mesma aluna(o) atualiza a linha, não duplica.
    var idEntrega = String(dados.idEntrega || "");
    var colId = cabecalho.indexOf(COL_ID);
    if (colId !== -1) linha[colId] = idEntrega;
    var colVersao = cabecalho.indexOf(COL_VERSAO);
    if (colVersao !== -1) linha[colVersao] = String(dados.versao || "");
    var alvo = (idEntrega && colId !== -1) ? procurarLinha(aba, colId + 1, idEntrega) : 0;
    var atualizada = false;
    if (alvo) {
      aba.getRange(alvo, 1, 1, linha.length).setValues([linha]);
      atualizada = true;
    } else {
      garantirColunas(aba, linha.length);
      aba.appendRow(linha);
    }

    // Cópia para a aluna(o)
    var copiaEnviada = false;
    if (dados.enviarCopia && dados.emailAluno && /.+@.+\..+/.test(dados.emailAluno)) {
      try {
        enviarCopia(dados.emailAluno, dados.nomeAluno, colunas, valores);
        copiaEnviada = true;
      } catch (errMail) {
        // registra a falha sem bloquear a entrega
        var col = cabecalho.indexOf(COL_ERRO_EMAIL);
        if (col === -1) {
          garantirColunas(aba, cabecalho.length + 1);
          aba.getRange(1, cabecalho.length + 1).setValue(COL_ERRO_EMAIL);
          col = cabecalho.length;
        }
        aba.getRange(alvo || aba.getLastRow(), col + 1).setValue("falhou: " + errMail);
      }
    }
    return resposta({ ok: true, copia: copiaEnviada, atualizada: atualizada });
  } catch (err) {
    return resposta({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/** Planilha nova nasce com 26 colunas; a Certidão tem mais de 350. */
function garantirColunas(aba, quantas) {
  var max = aba.getMaxColumns();
  if (quantas > max) aba.insertColumnsAfter(max, quantas - max);
}

function contar(lista) {
  var c = {};
  lista.forEach(function (x) { c[x] = (c[x] || 0) + 1; });
  return c;
}

/** Procura o id da entrega na coluna indicada. Devolve o número da linha ou 0. */
function procurarLinha(aba, coluna, id) {
  var ultima = aba.getLastRow();
  if (ultima < 2) return 0;
  var col = aba.getRange(2, coluna, ultima - 1, 1).getValues();
  for (var i = 0; i < col.length; i++) if (String(col[i][0]) === id) return i + 2;
  return 0;
}

function enviarCopia(email, nome, colunas, valores) {
  var primeiroNome = (nome || "").split(" ")[0];
  var html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#1A1A2E;line-height:1.6">'
    + '<div style="background:#01132C;padding:28px 32px;border-radius:12px 12px 0 0;text-align:center">'
    + '<div style="color:#00C7E9;font-size:12px;letter-spacing:4px;text-transform:uppercase">Holo Cocriação · Edição Frequência Blindada</div>'
    + '<div style="color:#fff;font-size:24px;font-weight:bold;margin-top:8px">Certidão de Renascimento</div>'
    + '<div style="color:#9DB6D6;font-size:13px;margin-top:6px">Conteúdo e autoria intelectual: Elainne Ourives</div></div>'
    + '<div style="padding:28px 32px;background:#fff;border:1px solid #E1E6EE;border-top:0">'
    + '<p>Olá' + (primeiroNome ? ", " + escapeHtml(primeiroNome) : "") + '.</p>'
    + '<p>Esta é a cópia completa da Certidão de Renascimento que você entregou. Guarde este e-mail: ele é a sua identidade de entrada, o retrato do seu ponto de partida e a declaração do destino interno que você escolheu construir.</p>'
    + '<hr style="border:0;border-top:1px solid #E1E6EE;margin:24px 0">';

  for (var i = 0; i < colunas.length; i++) {
    var v = valores[i];
    if (v === "" || v === null || v === undefined) continue;
    if (colunas[i] === "Turma" || colunas[i] === "Marque antes de continuar:") continue;
    html += '<div style="margin:0 0 16px">'
      + '<div style="font-size:12px;color:#0B6B8F;font-weight:bold;text-transform:uppercase;letter-spacing:1px">' + escapeHtml(colunas[i]) + '</div>'
      + '<div style="font-size:15px;white-space:pre-wrap">' + escapeHtml(String(v)) + '</div></div>';
  }

  html += '<hr style="border:0;border-top:1px solid #E1E6EE;margin:24px 0">'
    + '<p style="font-size:13px;color:#6B6878">Esta Certidão será lida por Elainne e poderá ser organizada pela equipe autorizada e pela MestrIA Holo para orientação educacional dentro do curso. Não é diagnóstico psicológico ou médico e não substitui acompanhamento profissional.</p>'
    + '</div></div>';

  var opcoes = { name: NOME_REMETENTE, htmlBody: html };
  if (RESPONDER_PARA) opcoes.replyTo = RESPONDER_PARA;
  MailApp.sendEmail(email, ASSUNTO_COPIA, "Sua Certidão de Renascimento (abra em um leitor com suporte a HTML).", opcoes);
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function doGet() {
  return ContentService.createTextOutput("Certidão de Renascimento · endpoint ativo").setMimeType(ContentService.MimeType.TEXT);
}

function resposta(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
