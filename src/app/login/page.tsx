import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { entrar } from "@/app/actions/sessao";
import { FormAcao, BotaoEnviar } from "@/components/FormAcao";
import { INSTRUMENTO_VERSAO } from "@/lib/instrumento";

export default async function Login() {
  if (await usuarioAtual()) redirect("/");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-marca-600">KYP</p>
        <h1 className="mt-1">Avaliação de Competências</h1>
        <p className="mt-1 text-sm text-slate-500">Instrumento {INSTRUMENTO_VERSAO}</p>
        <FormAcao action={entrar} className="mt-6 space-y-4">
          <div>
            <label className="rotulo" htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" required autoComplete="username" className="input" />
          </div>
          <div>
            <label className="rotulo" htmlFor="senha">Senha</label>
            <input id="senha" name="senha" type="password" required autoComplete="current-password" className="input" />
          </div>
          <BotaoEnviar className="btn-primario w-full">Entrar</BotaoEnviar>
        </FormAcao>
      </div>
    </main>
  );
}
