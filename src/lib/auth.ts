import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { gerarToken, hashToken } from "./senha";

export type Papel = "colaborador" | "gestor" | "admin";

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
  cargo_id: number | null;
  gestor_id: number | null;
  ativo: number;
}

const COOKIE = "kyp_sessao";
const DURACAO_MS = 1000 * 60 * 60 * 24 * 7; // 7 dias

export async function criarSessao(usuarioId: number): Promise<void> {
  const token = gerarToken();
  const expira = Date.now() + DURACAO_MS;
  const d = db();
  d.prepare("DELETE FROM sessoes WHERE expira_em < ?").run(Date.now());
  d.prepare("INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES (?, ?, ?)").run(
    hashToken(token),
    usuarioId,
    expira,
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expira),
  });
}

export async function encerrarSessao(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessoes WHERE token_hash = ?").run(hashToken(token));
  jar.delete(COOKIE);
}

export const usuarioAtual = cache(async (): Promise<Usuario | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const u = db()
    .prepare(
      `SELECT u.id, u.nome, u.email, u.papel, u.cargo_id, u.gestor_id, u.ativo
         FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id
        WHERE s.token_hash = ? AND s.expira_em > ? AND u.ativo = 1`,
    )
    .get(hashToken(token), Date.now()) as Usuario | undefined;
  return u ?? null;
});

export async function exigirUsuario(): Promise<Usuario> {
  const u = await usuarioAtual();
  if (!u) redirect("/login");
  return u;
}

export async function exigirPapel(...papeis: Papel[]): Promise<Usuario> {
  const u = await exigirUsuario();
  if (!papeis.includes(u.papel)) redirect("/");
  return u;
}

export const ehGestorOuAdmin = (u: Usuario) => u.papel === "gestor" || u.papel === "admin";
