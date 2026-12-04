"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/auth";
import { envio, pessoa, podeEditar, respostas, type Tipo } from "@/lib/dados";
import { ATRIBUTO_POR_ID, TOTAL_ATRIBUTOS } from "@/lib/instrumento";
import { contarRespondidas, parseValor } from "@/lib/analise";

export type Resultado = { ok: true } | { ok: false; erro: string };

interface Alvo {
  cicloId: number;
  avaliadoId: number;
  tipo: Tipo;
}

/** Confere sessão, ciclo ativo e permissão. Retorna mensagem de erro ou null. */
async function validar({ cicloId, avaliadoId, tipo }: Alvo, exigirAberta = true) {
  const u = await exigirUsuario();
  if (tipo !== "auto" && tipo !== "gestor") return { u, erro: "Tipo de avaliação inválido." };
  const ciclo = db().prepare("SELECT ativo FROM ciclos WHERE id = ?").get(cicloId) as { ativo: number } | undefined;
  if (!ciclo) return { u, erro: "Ciclo não encontrado." };
  if (!ciclo.ativo) return { u, erro: "Este ciclo está encerrado e não aceita alterações." };
  const avaliado = pessoa(avaliadoId);
  if (!avaliado || !avaliado.ativo) return { u, erro: "Pessoa não encontrada." };
  if (!podeEditar(u, avaliado, tipo)) return { u, erro: "Você não tem permissão para editar esta avaliação." };
  if (exigirAberta && envio(cicloId, avaliadoId, tipo)) {
    return { u, erro: "Avaliação concluída. Reabra para editar." };
  }
  return { u, erro: null };
}

function revalidar() {
  revalidatePath("/equipe");
  revalidatePath("/calibracao");
  revalidatePath("/consolidado");
}

export async function salvarResposta(alvo: Alvo, atributoId: string, valor: string | null): Promise<Resultado> {
  const { u, erro } = await validar(alvo);
  if (erro) return { ok: false, erro };
  if (!ATRIBUTO_POR_ID[atributoId]) return { ok: false, erro: "Atributo inválido." };

  if (valor === null) {
    db()
      .prepare("DELETE FROM respostas WHERE ciclo_id = ? AND avaliado_id = ? AND tipo = ? AND atributo_id = ?")
      .run(alvo.cicloId, alvo.avaliadoId, alvo.tipo, atributoId);
  } else {
    const v = parseValor(valor);
    if (v === null) return { ok: false, erro: "Valor inválido." };
    gravar(alvo, u.id, { [atributoId]: String(v) });
  }
  return { ok: true };
}

function gravar(alvo: Alvo, avaliadorId: number, valores: Record<string, string>) {
  const stmt = db().prepare(
    `INSERT INTO respostas (ciclo_id, avaliado_id, tipo, atributo_id, valor, avaliador_id, atualizado_em)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT (ciclo_id, avaliado_id, tipo, atributo_id)
     DO UPDATE SET valor = excluded.valor, avaliador_id = excluded.avaliador_id, atualizado_em = excluded.atualizado_em`,
  );
  db().transaction(() => {
    for (const [atributoId, valor] of Object.entries(valores)) {
      stmt.run(alvo.cicloId, alvo.avaliadoId, alvo.tipo, atributoId, valor, avaliadorId);
    }
  })();
}

export async function importarRespostas(alvo: Alvo, valores: Record<string, string>): Promise<Resultado> {
  const { u, erro } = await validar(alvo);
  if (erro) return { ok: false, erro };
  const limpos: Record<string, string> = {};
  for (const [id, valor] of Object.entries(valores)) {
    const v = parseValor(valor);
    if (ATRIBUTO_POR_ID[id] && v !== null) limpos[id] = String(v);
  }
  if (!Object.keys(limpos).length) return { ok: false, erro: "Nenhuma resposta válida para importar." };
  gravar(alvo, u.id, limpos);
  revalidar();
  return { ok: true };
}

export async function concluirAvaliacao(alvo: Alvo): Promise<Resultado> {
  const { u, erro } = await validar(alvo);
  if (erro) return { ok: false, erro };
  const n = contarRespondidas(respostas(alvo.cicloId, alvo.avaliadoId, alvo.tipo));
  if (n < TOTAL_ATRIBUTOS) {
    return { ok: false, erro: `Faltam ${TOTAL_ATRIBUTOS - n} atributos. Use SO quando não houve oportunidade.` };
  }
  db()
    .prepare("INSERT OR IGNORE INTO envios (ciclo_id, avaliado_id, tipo, enviado_por) VALUES (?, ?, ?, ?)")
    .run(alvo.cicloId, alvo.avaliadoId, alvo.tipo, u.id);
  revalidar();
  return { ok: true };
}

export async function reabrirAvaliacao(alvo: Alvo): Promise<Resultado> {
  const { erro } = await validar(alvo, false);
  if (erro) return { ok: false, erro };
  db()
    .prepare("DELETE FROM envios WHERE ciclo_id = ? AND avaliado_id = ? AND tipo = ?")
    .run(alvo.cicloId, alvo.avaliadoId, alvo.tipo);
  revalidar();
  return { ok: true };
}
