/**
 * Importação de respostas a partir do CSV exportado da planilha (aba Autoavaliação ou Gestor).
 * Formato esperado, separado por ";": Bloco;Atributo;<nota>  — nota de 1 a 5 ou SO.
 * Roda no navegador e no servidor (sem dependências de Node).
 */
import { ATRIBUTOS } from "./instrumento";
import { parseValor } from "./analise";

/** Decodifica o arquivo: tenta UTF-8 e, se não for válido, Windows-1252 (padrão do Excel no Brasil). */
export function decodificarArquivo(bytes: ArrayBuffer | Uint8Array): string {
  const dados = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let texto: string;
  try {
    texto = new TextDecoder("utf-8", { fatal: true }).decode(dados);
  } catch {
    texto = new TextDecoder("windows-1252").decode(dados);
  }
  return texto.replace(/^﻿/, "");
}

export function normalizarNome(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9&+/()]+/g, " ")
    .trim();
}

const ATRIBUTO_POR_NOME = new Map(ATRIBUTOS.map((a) => [normalizarNome(a.nome), a.id]));

/** Divide uma linha CSV respeitando aspas. */
function dividirLinha(linha: string, sep: string): string[] {
  const campos: string[] = [];
  let atual = "";
  let aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      if (c === '"' && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else if (c === '"') aspas = false;
      else atual += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) {
      campos.push(atual);
      atual = "";
    } else atual += c;
  }
  campos.push(atual);
  return campos.map((c) => c.trim());
}

export interface ResultadoImportacao {
  valores: Record<string, string>;
  /** Linhas com atributo reconhecido mas valor vazio ou inválido. */
  invalidas: { atributo: string; valor: string }[];
  /** Linhas cujo atributo não existe no instrumento. */
  desconhecidas: string[];
}

export function importarCsv(texto: string): ResultadoImportacao {
  const linhas = texto.split(/\r?\n/).filter((l) => l.trim() !== "");
  const sep = (linhas[0] ?? "").includes(";") ? ";" : ",";
  const resultado: ResultadoImportacao = { valores: {}, invalidas: [], desconhecidas: [] };

  for (const [i, linha] of linhas.entries()) {
    const campos = dividirLinha(linha, sep);
    const nomeAtributo = campos[1] ?? "";
    if (i === 0 && normalizarNome(nomeAtributo) === "atributo") continue; // cabeçalho
    if (!nomeAtributo) continue;
    const id = ATRIBUTO_POR_NOME.get(normalizarNome(nomeAtributo));
    if (!id) {
      resultado.desconhecidas.push(nomeAtributo);
      continue;
    }
    const bruto = campos[2] ?? "";
    const valor = parseValor(bruto);
    if (valor === null) resultado.invalidas.push({ atributo: nomeAtributo, valor: bruto });
    else resultado.valores[id] = String(valor);
  }
  return resultado;
}
