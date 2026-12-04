import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { listarCargos, metasPorCargo } from "@/lib/dados";
import { salvarMetas } from "@/app/actions/admin";
import { BLOCOS } from "@/lib/instrumento";
import { FormAcao, BotaoEnviar } from "@/components/FormAcao";
import { Cabecalho, Vazio } from "@/components/ui";

export default async function Metas() {
  await exigirPapel("admin");
  const cargos = listarCargos();
  const metas = metasPorCargo();

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Metas por cargo"
        subtitulo="Nota esperada (1–5) em cada atributo, por cargo. Usada só para calcular o gap no Consolidado."
      />
      <div className="rounded-xl border border-marca-100 bg-marca-50 p-4 text-sm text-marca-700">
        As metas ficam fora das telas de preenchimento de propósito: ver a meta antes de se avaliar ancoraria a resposta.
        Deixe a célula em branco quando não houver meta para o atributo naquele cargo.
      </div>
      {cargos.length === 0 ? (
        <Vazio>
          Nenhum cargo cadastrado. Crie os cargos em <Link href="/admin/ciclos" className="link">Cargos &amp; ciclos</Link>.
        </Vazio>
      ) : (
        <FormAcao action={salvarMetas} className="space-y-4">
          <div className="card overflow-x-auto">
            <table className="tabela">
              <thead className="sticky top-0 bg-white">
                <tr>
                  <th>Atributo</th>
                  {cargos.map((c) => (
                    <th key={c.id} className="w-28 text-center normal-case">
                      {c.nome}
                      {c.inicio_carreira ? <span className="block text-[10px] font-normal text-slate-400">início de carreira</span> : null}
                    </th>
                  ))}
                </tr>
              </thead>
              {BLOCOS.map((b) => (
                <tbody key={b.id}>
                  <tr>
                    <td colSpan={cargos.length + 1} className="bg-slate-50 font-medium text-slate-700">{b.nome}</td>
                  </tr>
                  {b.atributos.map((a) => (
                    <tr key={a.id}>
                      <td className="pl-6">{a.nome}</td>
                      {cargos.map((c) => (
                        <td key={c.id} className="text-center">
                          <select
                            name={`meta:${c.id}:${a.id}`}
                            defaultValue={metas[c.id]?.[a.id] ?? ""}
                            aria-label={`Meta de ${a.nome} para ${c.nome}`}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm tabular-nums"
                          >
                            <option value="">—</option>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>{n}</option>
                            ))}
                          </select>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          <div className="flex justify-end">
            <BotaoEnviar>Salvar metas</BotaoEnviar>
          </div>
        </FormAcao>
      )}
    </div>
  );
}
