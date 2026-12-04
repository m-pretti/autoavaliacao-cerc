import { exigirUsuario } from "@/lib/auth";
import { pessoa } from "@/lib/dados";
import { trocarSenha } from "@/app/actions/sessao";
import { FormAcao, BotaoEnviar } from "@/components/FormAcao";
import { Cabecalho } from "@/components/ui";

export default async function Conta() {
  const u = await exigirUsuario();
  const p = pessoa(u.id)!;
  return (
    <div className="max-w-xl space-y-6">
      <Cabecalho titulo="Minha conta" />
      <section className="card p-5">
        <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
          <dt className="text-slate-500">Nome</dt>
          <dd>{p.nome}</dd>
          <dt className="text-slate-500">E-mail</dt>
          <dd>{p.email}</dd>
          <dt className="text-slate-500">Cargo</dt>
          <dd>{p.cargo_nome ?? "—"}</dd>
          <dt className="text-slate-500">Gestor</dt>
          <dd>{p.gestor_nome ?? "—"}</dd>
        </dl>
        <p className="mt-3 text-xs text-slate-500">Para corrigir esses dados, fale com um admin.</p>
      </section>
      <section className="card p-5">
        <h2>Trocar senha</h2>
        <FormAcao action={trocarSenha} className="mt-4 space-y-3">
          <div>
            <label className="rotulo" htmlFor="atual">Senha atual</label>
            <input id="atual" name="atual" type="password" required autoComplete="current-password" className="input" />
          </div>
          <div>
            <label className="rotulo" htmlFor="nova">Nova senha</label>
            <input id="nova" name="nova" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </div>
          <div>
            <label className="rotulo" htmlFor="confirmacao">Confirme a nova senha</label>
            <input id="confirmacao" name="confirmacao" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </div>
          <BotaoEnviar>Trocar senha</BotaoEnviar>
        </FormAcao>
      </section>
    </div>
  );
}
