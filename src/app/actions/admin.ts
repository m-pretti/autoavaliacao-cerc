"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { exigirPapel } from "@/lib/auth";
import { gerarSenhaProvisoria, hashSenha, SENHA_MINIMA } from "@/lib/senha";
import { ATRIBUTO_POR_ID } from "@/lib/instrumento";
import type { EstadoForm } from "./sessao";

const PAPEIS = ["colaborador", "gestor", "admin"] as const;

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const idOuNull = (f: FormData, k: string) => {
  const n = Number(f.get(k));
  return Number.isInteger(n) && n > 0 ? n : null;
};

function emailValido(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Impede que A seja gestor de B e B de A (direta ou indiretamente). */
function criaCiclo(usuarioId: number, gestorId: number | null): boolean {
  let atual = gestorId;
  const vistos = new Set<number>();
  while (atual !== null && !vistos.has(atual)) {
    if (atual === usuarioId) return true;
    vistos.add(atual);
    const r = db().prepare("SELECT gestor_id FROM usuarios WHERE id = ?").get(atual) as
      | { gestor_id: number | null }
      | undefined;
    atual = r?.gestor_id ?? null;
  }
  return false;
}

// --- Pessoas --------------------------------------------------------------

export async function criarPessoa(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirPapel("admin");
  const nome = texto(form, "nome");
  const email = texto(form, "email").toLowerCase();
  const papel = texto(form, "papel") as (typeof PAPEIS)[number];
  let senha = texto(form, "senha");
  if (!nome) return { erro: "Informe o nome." };
  if (!emailValido(email)) return { erro: "E-mail inválido." };
  if (!PAPEIS.includes(papel)) return { erro: "Papel inválido." };
  if (senha && senha.length < SENHA_MINIMA) return { erro: `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.` };
  const gerada = !senha;
  if (gerada) senha = gerarSenhaProvisoria();
  try {
    db()
      .prepare("INSERT INTO usuarios (nome, email, senha_hash, papel, cargo_id, gestor_id) VALUES (?, ?, ?, ?, ?, ?)")
      .run(nome, email, hashSenha(senha), papel, idOuNull(form, "cargo_id"), idOuNull(form, "gestor_id"));
  } catch (e) {
    if (String(e).includes("UNIQUE")) return { erro: "Já existe uma pessoa com este e-mail." };
    throw e;
  }
  revalidatePath("/admin/pessoas");
  return { ok: gerada ? `${nome} cadastrada. Senha provisória: ${senha}` : `${nome} cadastrada.` };
}

export async function atualizarPessoa(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const admin = await exigirPapel("admin");
  const id = idOuNull(form, "id");
  if (!id) return { erro: "Pessoa inválida." };
  const nome = texto(form, "nome");
  const email = texto(form, "email").toLowerCase();
  const papel = texto(form, "papel") as (typeof PAPEIS)[number];
  const gestorId = idOuNull(form, "gestor_id");
  const ativo = form.get("ativo") === "on" ? 1 : 0;
  if (!nome) return { erro: "Informe o nome." };
  if (!emailValido(email)) return { erro: "E-mail inválido." };
  if (!PAPEIS.includes(papel)) return { erro: "Papel inválido." };
  if (id === admin.id && (papel !== "admin" || !ativo)) {
    return { erro: "Você não pode remover o próprio acesso de admin nem se desativar." };
  }
  if (gestorId === id || criaCiclo(id, gestorId)) return { erro: "Esse gestor criaria um ciclo na hierarquia." };
  try {
    db()
      .prepare("UPDATE usuarios SET nome = ?, email = ?, papel = ?, cargo_id = ?, gestor_id = ?, ativo = ? WHERE id = ?")
      .run(nome, email, papel, idOuNull(form, "cargo_id"), gestorId, ativo, id);
  } catch (e) {
    if (String(e).includes("UNIQUE")) return { erro: "Já existe uma pessoa com este e-mail." };
    throw e;
  }
  if (!ativo) db().prepare("DELETE FROM sessoes WHERE usuario_id = ?").run(id);
  revalidatePath("/admin/pessoas");
  return { ok: "Salvo." };
}

export async function redefinirSenha(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirPapel("admin");
  const id = idOuNull(form, "id");
  if (!id) return { erro: "Pessoa inválida." };
  const senha = gerarSenhaProvisoria();
  db().prepare("UPDATE usuarios SET senha_hash = ? WHERE id = ?").run(hashSenha(senha), id);
  db().prepare("DELETE FROM sessoes WHERE usuario_id = ?").run(id);
  return { ok: `Nova senha provisória: ${senha}` };
}

// --- Cargos ---------------------------------------------------------------

export async function salvarCargo(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirPapel("admin");
  const id = idOuNull(form, "id");
  const nome = texto(form, "nome");
  const ordem = Number(form.get("ordem")) || 0;
  const inicio = form.get("inicio_carreira") === "on" ? 1 : 0;
  if (!nome) return { erro: "Informe o nome do cargo." };
  try {
    if (id) {
      db().prepare("UPDATE cargos SET nome = ?, ordem = ?, inicio_carreira = ? WHERE id = ?").run(nome, ordem, inicio, id);
    } else {
      db().prepare("INSERT INTO cargos (nome, ordem, inicio_carreira) VALUES (?, ?, ?)").run(nome, ordem, inicio);
    }
  } catch (e) {
    if (String(e).includes("UNIQUE")) return { erro: "Já existe um cargo com este nome." };
    throw e;
  }
  revalidatePath("/admin", "layout");
  return { ok: id ? "Cargo salvo." : `Cargo “${nome}” criado. Cadastre as metas dele na tela de Metas.` };
}

export async function excluirCargo(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirPapel("admin");
  const id = idOuNull(form, "id");
  if (!id) return { erro: "Cargo inválido." };
  const { n } = db().prepare("SELECT COUNT(*) AS n FROM usuarios WHERE cargo_id = ?").get(id) as { n: number };
  if (n > 0) return { erro: `Há ${n} pessoa(s) neste cargo. Mude o cargo delas antes de excluir.` };
  db().prepare("DELETE FROM cargos WHERE id = ?").run(id);
  revalidatePath("/admin", "layout");
  return { ok: "Cargo excluído." };
}

// --- Ciclos ---------------------------------------------------------------

export async function criarCiclo(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirPapel("admin");
  const nome = texto(form, "nome");
  if (!nome) return { erro: "Informe o nome do ciclo." };
  const ativar = form.get("ativar") === "on";
  db().transaction(() => {
    if (ativar) db().prepare("UPDATE ciclos SET ativo = 0").run();
    db().prepare("INSERT INTO ciclos (nome, ativo) VALUES (?, ?)").run(nome, ativar ? 1 : 0);
  })();
  revalidatePath("/", "layout");
  return { ok: `Ciclo “${nome}” criado${ativar ? " e ativado" : ""}.` };
}

export async function definirCicloAtivo(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirPapel("admin");
  const id = idOuNull(form, "id");
  const ativar = form.get("acao") === "ativar";
  if (!id) return { erro: "Ciclo inválido." };
  db().transaction(() => {
    db().prepare("UPDATE ciclos SET ativo = 0").run();
    if (ativar) db().prepare("UPDATE ciclos SET ativo = 1 WHERE id = ?").run(id);
  })();
  revalidatePath("/", "layout");
  return { ok: ativar ? "Ciclo ativado. Os demais foram encerrados." : "Ciclo encerrado. Nenhum ciclo aceita respostas agora." };
}

// --- Metas ----------------------------------------------------------------

export async function salvarMetas(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirPapel("admin");
  const cargos = new Set(
    (db().prepare("SELECT id FROM cargos").all() as { id: number }[]).map((c) => c.id),
  );
  const novas: [number, string, number][] = [];
  for (const [chave, bruto] of form.entries()) {
    const m = /^meta:(\d+):(.+)$/.exec(chave);
    if (!m) continue;
    const cargoId = Number(m[1]);
    const atributoId = m[2];
    const valor = Number(bruto);
    if (!cargos.has(cargoId) || !ATRIBUTO_POR_ID[atributoId]) continue;
    if (bruto !== "" && Number.isInteger(valor) && valor >= 1 && valor <= 5) novas.push([cargoId, atributoId, valor]);
  }
  db().transaction(() => {
    db().prepare("DELETE FROM metas").run();
    const ins = db().prepare("INSERT INTO metas (cargo_id, atributo_id, valor) VALUES (?, ?, ?)");
    for (const n of novas) ins.run(...n);
  })();
  revalidatePath("/admin/metas");
  revalidatePath("/consolidado");
  return { ok: `${novas.length} metas salvas.` };
}
