import { exigirPapel } from "@/lib/auth";
import { listarCargos, listarCiclos } from "@/lib/dados";
import { criarCiclo, definirCicloAtivo, excluirCargo, salvarCargo } from "@/app/actions/admin";
import { FormAcao, BotaoEnviar } from "@/components/FormAcao";
import { Cabecalho, Selo } from "@/components/ui";

export default async function CargosECiclos() {
  await exigirPapel("admin");
  const cargos = listarCargos();
  const ciclos = listarCiclos();

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Cargos & ciclos" />

      <section className="card p-5">
        <h2>Ciclos de avaliação</h2>
        <p className="mt-1 text-sm text-slate-500">
          Só o ciclo ativo aceita respostas. Ao ativar um ciclo novo, o anterior é encerrado e fica disponível só para
          consulta (Calibração e Consolidado permitem escolher o ciclo).
        </p>
        <ul className="mt-4 divide-y divide-slate-100">
          {ciclos.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <span className="flex items-center gap-2">
                <span className="font-medium">{c.nome}</span>
                {c.ativo ? <Selo tom="verde">ativo</Selo> : <Selo>encerrado</Selo>}
              </span>
              <FormAcao
                action={definirCicloAtivo}
                confirmar={c.ativo ? `Encerrar “${c.nome}”? Ninguém poderá mais editar respostas dele.` : `Ativar “${c.nome}”? O ciclo ativo atual será encerrado.`}
              >
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="acao" value={c.ativo ? "encerrar" : "ativar"} />
                <BotaoEnviar className="btn">
                  {c.ativo ? "Encerrar" : "Ativar"}
                </BotaoEnviar>
              </FormAcao>
            </li>
          ))}
          {ciclos.length === 0 && <li className="py-2 text-sm text-slate-500">Nenhum ciclo criado.</li>}
        </ul>
        <FormAcao action={criarCiclo} className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
          <div className="w-72">
            <label className="rotulo">Novo ciclo</label>
            <input name="nome" required placeholder="Ex.: Fase 1 — mar/2027" className="input" />
          </div>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" name="ativar" defaultChecked /> Ativar agora
          </label>
          <BotaoEnviar>Criar ciclo</BotaoEnviar>
        </FormAcao>
      </section>

      <section className="card p-5">
        <h2>Cargos</h2>
        <p className="mt-1 text-sm text-slate-500">
          O cargo define as metas usadas no gap. Marque “início de carreira” para que, no PDI, gaps de atitude/autonomia
          entrem antes de gaps técnicos de mesmo tamanho (a nota não muda).
        </p>
        <div className="mt-4 space-y-2">
          {cargos.map((c) => (
            <div key={c.id} className="flex flex-wrap items-end gap-3 rounded-lg bg-slate-50 p-3">
              <FormAcao action={salvarCargo} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={c.id} />
                <div className="w-56">
                  <label className="rotulo">Nome</label>
                  <input name="nome" required defaultValue={c.nome} className="input" />
                </div>
                <div className="w-20">
                  <label className="rotulo">Ordem</label>
                  <input name="ordem" type="number" defaultValue={c.ordem} className="input" />
                </div>
                <label className="flex items-center gap-2 pb-2 text-sm">
                  <input type="checkbox" name="inicio_carreira" defaultChecked={Boolean(c.inicio_carreira)} /> Início de carreira
                </label>
                <BotaoEnviar className="btn">Salvar</BotaoEnviar>
              </FormAcao>
              <FormAcao action={excluirCargo} confirmar={`Excluir o cargo “${c.nome}” e as metas dele?`}>
                <input type="hidden" name="id" value={c.id} />
                <BotaoEnviar className="btn text-red-700!">Excluir</BotaoEnviar>
              </FormAcao>
            </div>
          ))}
        </div>
        <FormAcao action={salvarCargo} className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
          <div className="w-56">
            <label className="rotulo">Novo cargo</label>
            <input name="nome" required placeholder="Ex.: Pleno" className="input" />
          </div>
          <div className="w-20">
            <label className="rotulo">Ordem</label>
            <input name="ordem" type="number" defaultValue={(cargos.at(-1)?.ordem ?? 0) + 1} className="input" />
          </div>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" name="inicio_carreira" /> Início de carreira
          </label>
          <BotaoEnviar>Criar cargo</BotaoEnviar>
        </FormAcao>
      </section>
    </div>
  );
}
