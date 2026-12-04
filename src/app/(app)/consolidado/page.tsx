import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import {
  envio,
  listarCiclos,
  metasPorCargo,
  pessoasSobGestao,
  resolverCiclo,
  respostas,
  type Ciclo,
  type Pessoa,
} from "@/lib/dados";
import { consolidarAtributos, diagnosticar, formatarNumero, type Diagnostico, type LinhaGap, type Metas } from "@/lib/analise";
import { ATRIBUTO_POR_ID, BLOCOS, GRUPO_ROTULO, TOTAL_ATRIBUTOS } from "@/lib/instrumento";
import { Cabecalho, Delta, NotaCelula, SeletorCiclo, SemCiclo, Selo, Vazio, type Tom } from "@/components/ui";

const SITUACAO: Record<LinhaGap["situacao"], { rotulo: string; tom: Tom }> = {
  abaixo: { rotulo: "Abaixo do alvo", tom: "vermelho" },
  "no-alvo": { rotulo: "No alvo", tom: "cinza" },
  acima: { rotulo: "Acima do alvo", tom: "verde" },
  so: { rotulo: "Sem oportunidade", tom: "roxo" },
  pendente: { rotulo: "Sem nota", tom: "cinza" },
  "sem-meta": { rotulo: "Sem meta", tom: "amarelo" },
};

const TOM_GRUPO: Record<string, Tom> = { tecnico: "azul", ia: "roxo", comportamental: "amarelo" };

export default async function Consolidado({
  searchParams,
}: {
  searchParams: Promise<{ ciclo?: string; pessoa?: string }>;
}) {
  const u = await exigirPapel("gestor", "admin");
  const sp = await searchParams;
  const ciclo = resolverCiclo(sp.ciclo);
  if (!ciclo) return <SemCiclo />;
  const pessoas = pessoasSobGestao(u);
  const metas = metasPorCargo();
  const selecionada = sp.pessoa ? pessoas.find((p) => p.id === Number(sp.pessoa)) : undefined;
  if (sp.pessoa && !selecionada) notFound();

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Consolidado de gaps"
        subtitulo="Avaliação do gestor × meta do cargo. SO não vira gap: vira sinal de exposição/stretch."
        acoes={<SeletorCiclo ciclos={listarCiclos()} atual={ciclo} base="/consolidado" extras={{ pessoa: sp.pessoa }} />}
      />
      {pessoas.length === 0 ? (
        <Vazio>Não há pessoas sob sua gestão.</Vazio>
      ) : selecionada ? (
        <DetalhePessoa p={selecionada} ciclo={ciclo} metas={metasDe(selecionada, metas)} />
      ) : (
        <VisaoTime pessoas={pessoas} ciclo={ciclo} metas={metas} />
      )}
    </div>
  );
}

function metasDe(p: Pessoa, metas: Record<number, Metas>): Metas {
  return p.cargo_id ? (metas[p.cargo_id] ?? {}) : {};
}

function diagnosticoDe(p: Pessoa, ciclo: Ciclo, metas: Metas): Diagnostico {
  return diagnosticar(respostas(ciclo.id, p.id, "gestor"), metas, Boolean(p.inicio_carreira));
}

// ---------------------------------------------------------------------------

function VisaoTime({ pessoas, ciclo, metas }: { pessoas: Pessoa[]; ciclo: Ciclo; metas: Record<number, Metas> }) {
  const diags = pessoas.map((p) => ({ p, d: diagnosticoDe(p, ciclo, metasDe(p, metas)) }));
  const consolidado = consolidarAtributos(diags.map((x) => x.d));
  const porId = Object.fromEntries(consolidado.map((c) => [c.atributoId, c]));
  const concluidas = pessoas.filter((p) => envio(ciclo.id, p.id, "gestor")).length;
  const totalSO = consolidado.reduce((s, c) => s + c.so, 0);
  const limiarSO = Math.max(2, Math.ceil(pessoas.length / 2));
  const semMeta = pessoas.filter((p) => !p.cargo_id || !Object.keys(metasDe(p, metas)).length);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Numero valor={`${concluidas}/${pessoas.length}`} rotulo="avaliações do gestor concluídas" />
        <Numero valor={String(diags.reduce((s, x) => s + x.d.prioridades.length, 0))} rotulo="gaps negativos no time" />
        <Numero valor={String(totalSO)} rotulo="marcações SO no time" />
      </div>

      {semMeta.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Sem cargo ou sem metas cadastradas, não há gap para calcular: {semMeta.map((p) => p.nome).join(", ")}. Um admin
          ajusta isso em Pessoas e Metas por cargo.
        </div>
      )}

      <section className="card overflow-x-auto">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2>Por pessoa</h2>
          <p className="text-xs text-slate-500">Prioridades na ordem do PDI (o gap mais negativo primeiro).</p>
        </div>
        <table className="tabela">
          <thead>
            <tr>
              <th>Pessoa</th>
              <th>Cargo</th>
              <th className="text-right">Gaps negativos</th>
              <th className="text-right">SO</th>
              <th>Primeiras prioridades</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {diags.map(({ p, d }) => (
              <tr key={p.id}>
                <td className="font-medium">{p.nome}</td>
                <td>{p.cargo_nome ?? <span className="text-slate-400">sem cargo</span>}</td>
                <td className="text-right tabular-nums">{d.prioridades.length || "—"}</td>
                <td className="text-right tabular-nums">{d.so.length || "—"}</td>
                <td className="text-sm">
                  {d.prioridades.length ? (
                    d.prioridades.slice(0, 3).map((l) => (
                      <span key={l.atributoId} className="mr-2 inline-flex items-center gap-1">
                        {ATRIBUTO_POR_ID[l.atributoId].nome} <Delta valor={l.gap} />
                      </span>
                    ))
                  ) : d.pendentes === TOTAL_ATRIBUTOS ? (
                    <span className="text-slate-400">Avaliação do gestor não iniciada</span>
                  ) : (
                    <span className="text-slate-400">Nenhum gap negativo</span>
                  )}
                </td>
                <td className="text-right">
                  <Link href={`/consolidado?pessoa=${p.id}&ciclo=${ciclo.id}`} className="link text-sm">
                    PDI →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card overflow-x-auto">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2>Por atributo</h2>
          <p className="text-xs text-slate-500">
            Vários SO no mesmo atributo indicam falta de oportunidade ou limitação da plataforma — não deficiência das
            pessoas.
          </p>
        </div>
        <table className="tabela">
          <thead>
            <tr>
              <th>Atributo</th>
              <th className="text-right">Gap médio</th>
              <th className="text-right">Abaixo do alvo</th>
              <th className="text-right">SO</th>
              <th className="text-right">Sem nota</th>
            </tr>
          </thead>
          {BLOCOS.map((b) => (
            <tbody key={b.id}>
              <tr>
                <td colSpan={5} className="bg-slate-50 font-medium text-slate-700">{b.nome}</td>
              </tr>
              {b.atributos.map((a) => {
                const c = porId[a.id];
                return (
                  <tr key={a.id}>
                    <td className="pl-6">{a.nome}</td>
                    <td className="text-right tabular-nums">
                      <span className={c.mediaGap !== null && c.mediaGap < 0 ? "font-semibold text-red-700" : undefined}>
                        {formatarNumero(c.mediaGap)}
                      </span>
                    </td>
                    <td className="text-right tabular-nums">{c.negativos ? `${c.negativos}/${c.comGap}` : "—"}</td>
                    <td className="text-right">
                      {c.so ? (
                        <Selo tom={c.so >= limiarSO ? "roxo" : "cinza"} title={c.so >= limiarSO ? "Sinal de falta de oportunidade" : undefined}>
                          {c.so}
                        </Selo>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="text-right tabular-nums text-slate-400">{c.pendentes || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </section>
    </>
  );
}

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="card p-4">
      <p className="text-2xl font-semibold tabular-nums text-slate-900">{valor}</p>
      <p className="text-sm text-slate-500">{rotulo}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------

function DetalhePessoa({ p, ciclo, metas }: { p: Pessoa; ciclo: Ciclo; metas: Metas }) {
  const d = diagnosticoDe(p, ciclo, metas);
  const inicio = Boolean(p.inicio_carreira);
  const porId = Object.fromEntries(d.linhas.map((l) => [l.atributoId, l]));
  const concluida = envio(ciclo.id, p.id, "gestor") !== null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/consolidado?ciclo=${ciclo.id}`} className="link text-sm">← Visão do time</Link>
          <h2 className="mt-1 text-xl">{p.nome}</h2>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            {p.cargo_nome ?? "Sem cargo"}
            {inicio && <Selo tom="azul">início de carreira</Selo>}
            {!concluida && <Selo tom="amarelo">avaliação do gestor em andamento</Selo>}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/calibracao?pessoa=${p.id}&ciclo=${ciclo.id}`} className="btn">Calibração</Link>
          {ciclo.ativo ? <Link href={`/equipe/${p.id}?ciclo=${ciclo.id}`} className="btn">Editar avaliação</Link> : null}
        </div>
      </div>

      {(d.semMeta > 0 || !p.cargo_id) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {p.cargo_id
            ? `${d.semMeta} atributo(s) com nota não têm meta cadastrada para o cargo ${p.cargo_nome}.`
            : "Esta pessoa não tem cargo definido, então não há meta para calcular o gap."}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-4 lg:col-span-2">
          <h2>Prioridades do PDI</h2>
          <p className="text-xs text-slate-500">
            Gap negativo = abaixo do alvo do nível → foco de fechamento.
            {inicio && " Início de carreira: entre gaps de mesmo tamanho, atitude/autonomia vêm antes dos técnicos."}
          </p>
          {d.prioridades.length ? (
            <ol className="mt-3 space-y-2">
              {d.prioridades.map((l, i) => {
                const a = ATRIBUTO_POR_ID[l.atributoId];
                return (
                  <li key={l.atributoId} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2">
                    <span className="w-5 text-right text-sm font-semibold text-slate-400">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{a.nome}</p>
                      <p className="text-xs text-slate-500">
                        {a.bloco.nome} · nota {l.nota} · meta {l.meta}
                      </p>
                    </div>
                    <Selo tom={TOM_GRUPO[l.grupo]}>{GRUPO_ROTULO[l.grupo]}</Selo>
                    <Delta valor={l.gap} />
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-slate-500">
              {d.pendentes === TOTAL_ATRIBUTOS ? "A avaliação do gestor ainda não foi iniciada." : "Nenhum gap negativo."}
            </p>
          )}
        </section>

        <div className="space-y-4">
          <section className="card p-4">
            <h2>Exposição / stretch</h2>
            <p className="text-xs text-slate-500">Marcados SO: não viram treinamento, viram oportunidade de exposição.</p>
            {d.so.length ? (
              <ul className="mt-2 space-y-1 text-sm">
                {d.so.map((l) => (
                  <li key={l.atributoId}>{ATRIBUTO_POR_ID[l.atributoId].nome}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-400">Nenhum SO.</p>
            )}
          </section>
          {inicio && (
            <section className="card p-4">
              <h2>Foco de progressão</h2>
              <p className="text-xs text-slate-500">No alvo, mas cedo de carreira.</p>
              {d.progressao.length ? (
                <ul className="mt-2 space-y-1 text-sm">
                  {d.progressao.map((l) => (
                    <li key={l.atributoId}>{ATRIBUTO_POR_ID[l.atributoId].nome}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-400">Nenhum atributo exatamente no alvo.</p>
              )}
            </section>
          )}
        </div>
      </div>

      <section className="card overflow-x-auto">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2>Todos os atributos</h2>
        </div>
        <table className="tabela">
          <thead>
            <tr>
              <th>Atributo</th>
              <th className="w-20 text-center">Nota</th>
              <th className="w-20 text-center">Meta</th>
              <th className="w-20 text-center">Gap</th>
              <th className="w-40">Situação</th>
            </tr>
          </thead>
          {BLOCOS.map((b) => (
            <tbody key={b.id}>
              <tr>
                <td colSpan={5} className="bg-slate-50 font-medium text-slate-700">{b.nome}</td>
              </tr>
              {b.atributos.map((a) => {
                const l = porId[a.id];
                const s = SITUACAO[l.situacao];
                return (
                  <tr key={a.id}>
                    <td className="pl-6">{a.nome}</td>
                    <td className="text-center"><NotaCelula valor={l.nota} /></td>
                    <td className="text-center tabular-nums text-slate-500">{l.meta ?? "—"}</td>
                    <td className="text-center"><Delta valor={l.gap} /></td>
                    <td>
                      <Selo tom={s.tom}>{l.progressao ? "No alvo · progressão" : s.rotulo}</Selo>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </section>
    </>
  );
}
