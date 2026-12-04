"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { criarSessao, encerrarSessao, exigirUsuario } from "@/lib/auth";
import { conferirSenha, hashSenha, SENHA_MINIMA } from "@/lib/senha";

export type EstadoForm = { erro?: string; ok?: string } | undefined;

export async function entrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const email = String(form.get("email") ?? "").trim();
  const senha = String(form.get("senha") ?? "");
  const u = db()
    .prepare("SELECT id, senha_hash FROM usuarios WHERE email = ? AND ativo = 1")
    .get(email) as { id: number; senha_hash: string } | undefined;
  if (!u || !conferirSenha(senha, u.senha_hash)) return { erro: "E-mail ou senha incorretos." };
  await criarSessao(u.id);
  redirect("/");
}

export async function sair(): Promise<void> {
  await encerrarSessao();
  redirect("/login");
}

export async function trocarSenha(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const u = await exigirUsuario();
  const atual = String(form.get("atual") ?? "");
  const nova = String(form.get("nova") ?? "");
  const confirmacao = String(form.get("confirmacao") ?? "");
  const { senha_hash } = db().prepare("SELECT senha_hash FROM usuarios WHERE id = ?").get(u.id) as {
    senha_hash: string;
  };
  if (!conferirSenha(atual, senha_hash)) return { erro: "Senha atual incorreta." };
  if (nova.length < SENHA_MINIMA) return { erro: `A nova senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.` };
  if (nova !== confirmacao) return { erro: "A confirmação não confere com a nova senha." };
  db().prepare("UPDATE usuarios SET senha_hash = ? WHERE id = ?").run(hashSenha(nova), u.id);
  return { ok: "Senha alterada." };
}
