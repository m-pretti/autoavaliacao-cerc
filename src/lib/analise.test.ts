import { test } from "node:test";
import assert from "node:assert/strict";
import { calibrar, diagnosticar, consolidarAtributos, parseValor, formatarNumero } from "./analise";
import { importarCsv, decodificarArquivo } from "./importacao";
import { ATRIBUTOS, TOTAL_ATRIBUTOS } from "./instrumento";

const todos = (v: string) => Object.fromEntries(ATRIBUTOS.map((a) => [a.id, v]));

test("instrumento tem 37 atributos com ids únicos e 5 níveis cada", () => {
  assert.equal(TOTAL_ATRIBUTOS, 37);
  assert.equal(new Set(ATRIBUTOS.map((a) => a.id)).size, 37);
  for (const a of ATRIBUTOS) assert.equal(a.rubrica.length, 5, a.id);
});

test("parseValor aceita 1–5 e SO e rejeita o resto", () => {
  assert.equal(parseValor("3"), 3);
  assert.equal(parseValor(" so "), "SO");
  assert.equal(parseValor("0"), null);
  assert.equal(parseValor("6"), null);
  assert.equal(parseValor("2.5"), null);
  assert.equal(parseValor(""), null);
  assert.equal(parseValor(undefined), null);
});

test("calibração: auto acima, abaixo e alinhada", () => {
  assert.equal(calibrar(todos("4"), todos("2")).leitura, "auto-acima");
  assert.equal(calibrar(todos("2"), todos("4")).leitura, "auto-abaixo");
  assert.equal(calibrar(todos("3"), todos("3")).leitura, "alinhadas");
  const c = calibrar(todos("4"), todos("2"));
  assert.equal(c.divergenciasFortes, 37);
  assert.equal(c.mediaDiferenca, 2);
});

test("calibração ignora SO e respostas vazias", () => {
  const auto = { ...todos("SO"), "clean-code": "3", "iac": "2" };
  const gestor = { "clean-code": "1", "iac": "2", "lideranca": "3" };
  const c = calibrar(auto, gestor);
  assert.equal(c.comparaveis, 2);
  assert.equal(c.leitura, "insuficiente");
  assert.equal(c.linhas.find((l) => l.atributoId === "lideranca")!.diferenca, null);
});

test("gap: SO não vira gap, pendente e sem meta são separados", () => {
  const metas = { ...Object.fromEntries(ATRIBUTOS.map((a) => [a.id, 3])), "lideranca": undefined };
  const gestor = { "clean-code": "1", "iac": "SO", "lideranca": "2", "design-apis": "3", "eval-modelos": "4" };
  const d = diagnosticar(gestor, metas, false);
  const por = (id: string) => d.linhas.find((l) => l.atributoId === id)!;
  assert.equal(por("clean-code").gap, -2);
  assert.equal(por("clean-code").situacao, "abaixo");
  assert.equal(por("iac").situacao, "so");
  assert.equal(por("iac").gap, null);
  assert.equal(por("lideranca").situacao, "sem-meta");
  assert.equal(por("design-apis").situacao, "no-alvo");
  assert.equal(por("eval-modelos").situacao, "acima");
  assert.equal(d.so.length, 1);
  assert.equal(d.pendentes, 37 - 5);
  assert.deepEqual(d.prioridades.map((l) => l.atributoId), ["clean-code"]);
});

test("PDI: em início de carreira, comportamental vem antes do técnico de mesmo gap", () => {
  const metas = Object.fromEntries(ATRIBUTOS.map((a) => [a.id, 3]));
  const gestor = { "clean-code": "2", "autonomia-execucao": "2", "iac": "1" };
  const junior = diagnosticar(gestor, metas, true).prioridades.map((l) => l.atributoId);
  const senior = diagnosticar(gestor, metas, false).prioridades.map((l) => l.atributoId);
  assert.deepEqual(junior, ["iac", "autonomia-execucao", "clean-code"]);
  assert.deepEqual(senior, ["iac", "clean-code", "autonomia-execucao"]);
});

test("PDI: progressão só marca gap zero em início de carreira", () => {
  const metas = { "clean-code": 2 };
  assert.equal(diagnosticar({ "clean-code": "2" }, metas, true).progressao.length, 1);
  assert.equal(diagnosticar({ "clean-code": "2" }, metas, false).progressao.length, 0);
});

test("consolidado por atributo conta SO, negativos e média", () => {
  const metas = Object.fromEntries(ATRIBUTOS.map((a) => [a.id, 3]));
  const ds = [
    diagnosticar({ "clean-code": "1" }, metas, false),
    diagnosticar({ "clean-code": "4" }, metas, false),
    diagnosticar({ "clean-code": "SO" }, metas, false),
  ];
  const cc = consolidarAtributos(ds).find((c) => c.atributoId === "clean-code")!;
  assert.equal(cc.comGap, 2);
  assert.equal(cc.mediaGap, -0.5);
  assert.equal(cc.negativos, 1);
  assert.equal(cc.so, 1);
});

test("formatarNumero usa vírgula e sinal", () => {
  assert.equal(formatarNumero(-0.5), "-0,5");
  assert.equal(formatarNumero(1), "+1,0");
  assert.equal(formatarNumero(null), "—");
});

test("importa CSV da planilha em Windows-1252 com cabeçalho e colunas vazias", () => {
  const csv = [
    "Bloco;Atributo;Nome;;;;",
    "Fundamentos de Engenharia de Software;Clean Code;2;;;;",
    "Fundamentos de Engenharia de Software;Padrões de arquitetura;SO;;;;",
    "Engenharia Assistida por IA & Agentes;Curadoria crítica & ownership do output;3;;;;",
    "Fundamentos de Engenharia de Software;Revisão de código (humano + gerado por IA);2",
    "Autonomia;Atributo inventado;3",
    "Autonomia;Agente de mudança;7",
  ].join("\r\n");
  const bytes = Buffer.from(csv, "latin1"); // latin1 == cp1252 para estes caracteres
  const r = importarCsv(decodificarArquivo(bytes));
  assert.deepEqual(r.valores, {
    "clean-code": "2",
    "padroes-arquitetura": "SO",
    "curadoria-output": "3",
    "revisao-codigo": "2",
  });
  assert.deepEqual(r.desconhecidas, ["Atributo inventado"]);
  assert.deepEqual(r.invalidas, [{ atributo: "Agente de mudança", valor: "7" }]);
});

test("importa CSV em UTF-8 com BOM", () => {
  const r = importarCsv(decodificarArquivo(Buffer.from("﻿Bloco;Atributo;X\nInfluência;Agente de mudança;4", "utf8")));
  assert.deepEqual(r.valores, { "agente-mudanca": "4" });
});
