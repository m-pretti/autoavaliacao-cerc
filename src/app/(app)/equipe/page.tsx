import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { listarCiclos, pessoasSobGestao, resolverCiclo, statusAvaliacao, type Status } from "@/lib/dados";
import { TOTAL_ATRIBUTOS } from "@/lib/instrumento";
import { Cabecalho, Progresso, SeletorCiclo, SemCiclo, Selo, Vazio } from "@/components/ui";

function StatusCelula({ s }: { s: Status }) {
  if (s.concluida) return <Selo tom="verde">Concluída</Selo>;
  if (s.respondidas === 0) return <Selo>Não iniciada</Selo>;
  return <Progresso feito={s.respondidas} total={TOTAL_ATRIBUTOS} />;
}

export default async function Equipe({ searchParams }: { searchParams: Promise<{ ciclo?: string }> }) {
  const u = await exigirPapel("gestor", "admin");
  const ciclo = resolverCiclo((await searchParams).ciclo);
  if (!ciclo) return <SemCiclo />;
  const pessoas = pessoasSobGestao(u);

  return (
    <div>
      <Cabecalho
        titulo="Equipe"
        subtitulo={
          u.papel === "admin"
            ? "Como admin, você vê e pode avaliar todas as pessoas ativas."
            : "Pessoas que têm você como gestor."
        }
        acoes={<SeletorCiclo ciclos={listarCiclos()} atual={ciclo} base="/equipe" />}
      />
      {pessoas.length === 0 ? (
        <Vazio>
          Ninguém está vinculado a você como gestor. Um admin define o gestor de cada pessoa em <strong>Pessoas</strong>.
        </Vazio>
      ) : (
        <div className="card overflow-x-auto">
          <table className="tabela">
            <thead>
              <tr>
                <th>Pessoa</th>
                <th>Cargo</th>
                <th>Autoavaliação</th>
                <th>Avaliação do gestor</th>
                <th className="text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {pessoas.map((p) => {
                const qs = `ciclo=${ciclo.id}`;
                return (
                  <tr key={p.id}>
                    <td>
                      <p className="font-medium">{p.nome}</p>
                      {u.papel === "admin" && p.gestor_nome && (
                        <p className="text-xs text-slate-500">Gestor: {p.gestor_nome}</p>
                      )}
                    </td>
                    <td>
                      {p.cargo_nome ?? <span className="text-slate-400">sem cargo</span>}
                      {p.inicio_carreira ? <span className="ml-2"><Selo tom="azul">início de carreira</Selo></span> : null}
                    </td>
                    <td>
                      <StatusCelula s={statusAvaliacao(ciclo.id, p.id, "auto")} />
                    </td>
                    <td>
                      <StatusCelula s={statusAvaliacao(ciclo.id, p.id, "gestor")} />
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <Link href={`/equipe/${p.id}?${qs}`} className="btn-primario">
                        {ciclo.ativo ? "Avaliar" : "Ver avaliação"}
                      </Link>{" "}
                      <Link href={`/calibracao?pessoa=${p.id}&${qs}`} className="btn">
                        Calibração
                      </Link>{" "}
                      <Link href={`/consolidado?pessoa=${p.id}&${qs}`} className="btn">
                        Gaps
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
