import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import { envio, listarCiclos, pessoasSobGestao, resolverCiclo, respostas, type Ciclo, type Pessoa } from "@/lib/dados";
import { calibrar, formatarNumero, LEITURA_TEXTO, LIMIAR_CALIBRACAO, type Leitura } from "@/lib/analise";
import { BLOCOS } from "@/lib/instrumento";
import { Cabecalho, NotaCelula, SeletorCiclo, SemCiclo, Selo, Vazio, type Tom } from "@/components/ui";

const TOM_LEITURA: Record<Leitura, Tom> = {
  "auto-acima": "amarelo",
  "auto-abaixo": "azul",
  alinhadas: "verde",
  insuficiente: "cinza",
};

export default async function Calibracao({
  searchParams,
}: {
  searchParams: Promise<{ ciclo?: string; pessoa?: string; so?: string }>;
}) {
  const u = await exigirPapel("gestor", "admin");
  const sp = await searchParams;
  const ciclo = resolverCiclo(sp.ciclo);
  if (!ciclo) return <SemCiclo />;
  const pessoas = pessoasSobGestao(u);
  const selecionada = sp.pessoa ? pessoas.find((p) => p.id === Number(sp.pessoa)) : undefined;
  if (sp.pessoa && !selecionada) notFound();

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Calibração"
        subtitulo="Autoavaliação × avaliação do gestor. A diferença entre as duas visões orienta a conversa antes do plano."
        acoes={<SeletorCiclo ciclos={listarCiclos()} atual={ciclo} base="/calibracao" extras={{ pessoa: sp.pessoa }} />}
      />
      {pessoas.length === 0 ? (
        <Vazio>Não há pessoas sob sua gestão.</Vazio>
      ) : selecionada ? (
        <Detalhe p={selecionada} ciclo={ciclo} soDivergencias={sp.so === "divergencias"} />
      ) : (
        <Visao pessoas={pessoas} ciclo={ciclo} />
      )}
    </div>
  );
}

/** auto − gestor: acima em âmbar, abaixo em azul (mesmas cores da leitura). */
function Diferenca({ valor }: { valor: number | null }) {
  if (valor === null) return <span className="text-slate-300">—</span>;
  const tom: Tom = valor > 0 ? "amarelo" : valor < 0 ? "azul" : "cinza";
  return (
    <Selo tom={tom} title={valor > 0 ? "Auto acima do gestor" : valor < 0 ? "Auto abaixo do gestor" : "Iguais"}>
      <span className={Math.abs(valor) >= 2 ? "font-bold" : undefined}>{valor > 0 ? `+${valor}` : valor}</span>
    </Selo>
  );
}

function Visao({ pessoas, ciclo }: { pessoas: Pessoa[]; ciclo: Ciclo }) {
  return (
    <>
      <div className="card overflow-x-auto">
        <table className="tabela">
          <thead>
            <tr>
              <th>Pessoa</th>
              <th>Leitura</th>
              <th className="text-right">Diferença média</th>
              <th className="text-right">Divergências fortes</th>
              <th className="text-right">Comparáveis</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {pessoas.map((p) => {
              const c = calibrar(respostas(ciclo.id, p.id, "auto"), respostas(ciclo.id, p.id, "gestor"));
              const pendencias = [
                !envio(ciclo.id, p.id, "auto") && "auto",
                !envio(ciclo.id, p.id, "gestor") && "gestor",
              ].filter(Boolean);
              return (
                <tr key={p.id}>
                  <td>
                    <p className="font-medium">{p.nome}</p>
                    {pendencias.length > 0 && (
                      <p className="text-xs text-slate-500">Em andamento: {pendencias.join(" e ")}</p>
                    )}
                  </td>
                  <td>
                    <Selo tom={TOM_LEITURA[c.leitura]}>{LEITURA_TEXTO[c.leitura].titulo}</Selo>
                  </td>
                  <td className="text-right tabular-nums">{formatarNumero(c.mediaDiferenca)}</td>
                  <td className="text-right tabular-nums">{c.divergenciasFortes || "—"}</td>
                  <td className="text-right tabular-nums">{c.comparaveis}</td>
                  <td className="text-right">
                    <Link href={`/calibracao?pessoa=${p.id}&ciclo=${ciclo.id}`} className="link text-sm">
                      Detalhar →
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        Diferença = auto − gestor, só nos atributos com nota (1–5) nas duas visões; SO e respostas vazias ficam de fora.
        A leitura muda quando a média passa de ±{formatarNumero(LIMIAR_CALIBRACAO).replace("+", "")}. Divergência forte = 2
        níveis ou mais.
      </p>
    </>
  );
}

function Detalhe({ p, ciclo, soDivergencias }: { p: Pessoa; ciclo: Ciclo; soDivergencias: boolean }) {
  const c = calibrar(respostas(ciclo.id, p.id, "auto"), respostas(ciclo.id, p.id, "gestor"));
  const porId = Object.fromEntries(c.linhas.map((l) => [l.atributoId, l]));
  const base = `/calibracao?pessoa=${p.id}&ciclo=${ciclo.id}`;
  const leitura = LEITURA_TEXTO[c.leitura];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/calibracao?ciclo=${ciclo.id}`} className="link text-sm">← Todas as pessoas</Link>
          <h2 className="mt-1 text-xl">{p.nome}</h2>
          <p className="text-sm text-slate-500">{p.cargo_nome ?? "Sem cargo"}</p>
        </div>
        <div className="flex gap-2">
          <Link href={soDivergencias ? base : `${base}&so=divergencias`} className="btn">
            {soDivergencias ? "Mostrar todos" : "Só divergências"}
          </Link>
          <Link href={`/consolidado?pessoa=${p.id}&ciclo=${ciclo.id}`} className="btn">Ver gaps</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4 sm:col-span-2">
          <Selo tom={TOM_LEITURA[c.leitura]}>{leitura.titulo}</Selo>
          <p className="mt-2 text-slate-700">{leitura.texto}</p>
        </div>
        <div className="card grid grid-cols-2 gap-2 p-4 text-center">
          <div>
            <p className="text-2xl font-semibold tabular-nums">{formatarNumero(c.mediaDiferenca)}</p>
            <p className="text-xs text-slate-500">diferença média</p>
          </div>
          <div>
            <p className="text-2xl font-semibold tabular-nums">{c.divergenciasFortes}</p>
            <p className="text-xs text-slate-500">divergências fortes</p>
          </div>
        </div>
      </div>

      {BLOCOS.map((b) => {
        const linhas = b.atributos
          .map((a) => ({ a, l: porId[a.id] }))
          .filter(({ l }) => !soDivergencias || l.divergencia === "forte" || l.divergencia === "leve");
        if (!linhas.length) return null;
        return (
          <section key={b.id} className="card overflow-x-auto">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 font-medium">{b.nome}</div>
            <table className="tabela">
              <thead>
                <tr>
                  <th>Atributo</th>
                  <th className="w-24 text-center">Auto</th>
                  <th className="w-24 text-center">Gestor</th>
                  <th className="w-28 text-center">Diferença</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map(({ a, l }) => (
                  <tr key={a.id} className={l.divergencia === "forte" ? "bg-amber-50/60" : undefined}>
                    <td>{a.nome}</td>
                    <td className="text-center"><NotaCelula valor={l.auto} /></td>
                    <td className="text-center"><NotaCelula valor={l.gestor} /></td>
                    <td className="text-center">
                      <Diferenca valor={l.diferenca} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}
      {soDivergencias && c.linhas.every((l) => l.divergencia !== "forte" && l.divergencia !== "leve") && (
        <Vazio>Nenhuma divergência entre as duas visões.</Vazio>
      )}
    </>
  );
}
