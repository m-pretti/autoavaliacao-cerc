import { exigirPapel } from "@/lib/auth";
import { listarCargos, listarPessoas, type Cargo, type Pessoa } from "@/lib/dados";
import { atualizarPessoa, criarPessoa, redefinirSenha } from "@/app/actions/admin";
import { FormAcao, BotaoEnviar } from "@/components/FormAcao";
import { Cabecalho, Selo } from "@/components/ui";

const PAPEIS = [
  { valor: "colaborador", rotulo: "Colaborador" },
  { valor: "gestor", rotulo: "Gestor" },
  { valor: "admin", rotulo: "Admin" },
];

function Campos({ p, cargos, gestores }: { p?: Pessoa; cargos: Cargo[]; gestores: Pessoa[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <div>
        <label className="rotulo">Nome</label>
        <input name="nome" required defaultValue={p?.nome} className="input" />
      </div>
      <div>
        <label className="rotulo">E-mail</label>
        <input name="email" type="email" required defaultValue={p?.email} className="input" />
      </div>
      <div>
        <label className="rotulo">Papel</label>
        <select name="papel" defaultValue={p?.papel ?? "colaborador"} className="input">
          {PAPEIS.map((x) => (
            <option key={x.valor} value={x.valor}>{x.rotulo}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="rotulo">Cargo</label>
        <select name="cargo_id" defaultValue={p?.cargo_id ?? ""} className="input">
          <option value="">— sem cargo —</option>
          {cargos.map((c) => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="rotulo">Gestor</label>
        <select name="gestor_id" defaultValue={p?.gestor_id ?? ""} className="input">
          <option value="">— sem gestor —</option>
          {gestores
            .filter((g) => g.id !== p?.id)
            .map((g) => (
              <option key={g.id} value={g.id}>{g.nome}</option>
            ))}
        </select>
      </div>
    </div>
  );
}

export default async function Pessoas() {
  const eu = await exigirPapel("admin");
  const pessoas = listarPessoas();
  const cargos = listarCargos();
  const gestores = pessoas.filter((p) => p.ativo && (p.papel === "gestor" || p.papel === "admin"));

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Pessoas"
        subtitulo="Cadastre as pessoas, o cargo (que define as metas) e o gestor (quem preenche a avaliação de gestor)."
      />

      <section className="card p-5">
        <h2>Nova pessoa</h2>
        <FormAcao action={criarPessoa} className="mt-4 space-y-3">
          <Campos cargos={cargos} gestores={gestores} />
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-64">
              <label className="rotulo">Senha inicial (opcional)</label>
              <input name="senha" type="text" minLength={8} placeholder="Em branco = gerar senha provisória" className="input" />
            </div>
            <BotaoEnviar>Cadastrar</BotaoEnviar>
          </div>
        </FormAcao>
        {gestores.length === 0 && (
          <p className="mt-3 text-xs text-slate-500">Só pessoas com papel Gestor ou Admin aparecem como opção de gestor.</p>
        )}
      </section>

      <section className="card divide-y divide-slate-100">
        {pessoas.map((p) => (
          <details key={p.id} className="group">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-slate-50">
              <span className={`min-w-48 font-medium ${p.ativo ? "" : "text-slate-400 line-through"}`}>{p.nome}</span>
              <span className="min-w-56 text-sm text-slate-500">{p.email}</span>
              <Selo tom={p.papel === "admin" ? "vermelho" : p.papel === "gestor" ? "azul" : "cinza"}>
                {PAPEIS.find((x) => x.valor === p.papel)?.rotulo}
              </Selo>
              <span className="text-sm text-slate-600">{p.cargo_nome ?? "sem cargo"}</span>
              <span className="text-sm text-slate-500">{p.gestor_nome ? `gestor: ${p.gestor_nome}` : "sem gestor"}</span>
              {!p.ativo && <Selo>inativa</Selo>}
              <span className="ml-auto text-xs text-marca-600 group-open:hidden">Editar</span>
            </summary>
            <div className="space-y-4 bg-slate-50/50 px-5 pb-5 pt-2">
              <FormAcao action={atualizarPessoa} className="space-y-3">
                <input type="hidden" name="id" value={p.id} />
                <Campos p={p} cargos={cargos} gestores={gestores} />
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="ativo" defaultChecked={Boolean(p.ativo)} disabled={p.id === eu.id} />
                    Ativa (pode entrar e aparece nas equipes)
                  </label>
                  {p.id === eu.id && <input type="hidden" name="ativo" value="on" />}
                  <BotaoEnviar>Salvar</BotaoEnviar>
                </div>
              </FormAcao>
              <FormAcao
                action={redefinirSenha}
                confirmar={`Gerar uma nova senha provisória para ${p.nome}? A senha atual deixa de funcionar.`}
              >
                <input type="hidden" name="id" value={p.id} />
                <BotaoEnviar className="btn">Gerar nova senha provisória</BotaoEnviar>
              </FormAcao>
            </div>
          </details>
        ))}
      </section>
    </div>
  );
}
