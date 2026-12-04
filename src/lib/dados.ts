import "server-only";
import { db } from "./db";
import type { Usuario } from "./auth";
import type { Metas, Respostas } from "./analise";
import { contarRespondidas } from "./analise";

export type Tipo = "auto" | "gestor";

export interface Ciclo {
  id: number;
  nome: string;
  ativo: number;
}

export interface Cargo {
  id: number;
  nome: string;
  ordem: number;
  inicio_carreira: number;
}

export interface Pessoa extends Usuario {
  cargo_nome: string | null;
  inicio_carreira: number | null;
  gestor_nome: string | null;
}

// --- Ciclos ---------------------------------------------------------------

export function cicloAtivo(): Ciclo | null {
  return (db().prepare("SELECT id, nome, ativo FROM ciclos WHERE ativo = 1 LIMIT 1").get() as Ciclo) ?? null;
}

export function listarCiclos(): Ciclo[] {
  return db().prepare("SELECT id, nome, ativo FROM ciclos ORDER BY id DESC").all() as Ciclo[];
}

/** Ciclo pedido na URL (se existir) ou o ativo, ou o mais recente. */
export function resolverCiclo(param?: string): Ciclo | null {
  const id = Number(param);
  if (Number.isInteger(id) && id > 0) {
    const c = db().prepare("SELECT id, nome, ativo FROM ciclos WHERE id = ?").get(id) as Ciclo | undefined;
    if (c) return c;
  }
  return cicloAtivo() ?? listarCiclos()[0] ?? null;
}

// --- Pessoas --------------------------------------------------------------

const SELECT_PESSOA = `
  SELECT u.id, u.nome, u.email, u.papel, u.cargo_id, u.gestor_id, u.ativo,
         c.nome AS cargo_nome, c.inicio_carreira, g.nome AS gestor_nome
    FROM usuarios u
    LEFT JOIN cargos c ON c.id = u.cargo_id
    LEFT JOIN usuarios g ON g.id = u.gestor_id`;

export function pessoa(id: number): Pessoa | null {
  return (db().prepare(`${SELECT_PESSOA} WHERE u.id = ?`).get(id) as Pessoa) ?? null;
}

export function listarPessoas(): Pessoa[] {
  return db().prepare(`${SELECT_PESSOA} ORDER BY u.ativo DESC, u.nome`).all() as Pessoa[];
}

/** Pessoas cujas avaliações o usuário pode ver e cuja avaliação de gestor pode preencher. */
export function pessoasSobGestao(u: Usuario): Pessoa[] {
  if (u.papel === "admin") {
    return db().prepare(`${SELECT_PESSOA} WHERE u.ativo = 1 AND u.id != ? ORDER BY u.nome`).all(u.id) as Pessoa[];
  }
  return db()
    .prepare(`${SELECT_PESSOA} WHERE u.ativo = 1 AND u.gestor_id = ? ORDER BY u.nome`)
    .all(u.id) as Pessoa[];
}

export function podeGerir(u: Usuario, avaliado: Pick<Usuario, "id" | "gestor_id">): boolean {
  if (avaliado.id === u.id) return false;
  return u.papel === "admin" || avaliado.gestor_id === u.id;
}

/** Quem pode editar a avaliação (tipo) de uma pessoa. */
export function podeEditar(u: Usuario, avaliado: Pick<Usuario, "id" | "gestor_id">, tipo: Tipo): boolean {
  return tipo === "auto" ? avaliado.id === u.id : podeGerir(u, avaliado);
}

// --- Cargos e metas -------------------------------------------------------

export function listarCargos(): Cargo[] {
  return db().prepare("SELECT id, nome, ordem, inicio_carreira FROM cargos ORDER BY ordem, nome").all() as Cargo[];
}

export function metasPorCargo(): Record<number, Metas> {
  const linhas = db().prepare("SELECT cargo_id, atributo_id, valor FROM metas").all() as {
    cargo_id: number;
    atributo_id: string;
    valor: number;
  }[];
  const r: Record<number, Metas> = {};
  for (const l of linhas) (r[l.cargo_id] ??= {})[l.atributo_id] = l.valor;
  return r;
}

// --- Respostas ------------------------------------------------------------

export function respostas(cicloId: number, avaliadoId: number, tipo: Tipo): Respostas {
  const linhas = db()
    .prepare("SELECT atributo_id, valor FROM respostas WHERE ciclo_id = ? AND avaliado_id = ? AND tipo = ?")
    .all(cicloId, avaliadoId, tipo) as { atributo_id: string; valor: string }[];
  return Object.fromEntries(linhas.map((l) => [l.atributo_id, l.valor]));
}

export function envio(cicloId: number, avaliadoId: number, tipo: Tipo): { enviado_em: string } | null {
  return (
    (db()
      .prepare("SELECT enviado_em FROM envios WHERE ciclo_id = ? AND avaliado_id = ? AND tipo = ?")
      .get(cicloId, avaliadoId, tipo) as { enviado_em: string }) ?? null
  );
}

export interface Status {
  respondidas: number;
  concluida: boolean;
}

export function statusAvaliacao(cicloId: number, avaliadoId: number, tipo: Tipo): Status {
  return {
    respondidas: contarRespondidas(respostas(cicloId, avaliadoId, tipo)),
    concluida: envio(cicloId, avaliadoId, tipo) !== null,
  };
}
