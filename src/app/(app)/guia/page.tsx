import Link from "next/link";
import {
  BLOCOS,
  COMO_PREENCHER,
  ESCALA,
  GRUPO_ROTULO,
  HISTORICO_VERSOES,
  INSTRUMENTO_VERSAO,
  LEITURA_DO_GAP,
  PRINCIPIOS,
  PRIORIDADE_PDI,
  REGRA_DE_OURO,
} from "@/lib/instrumento";
import { Cabecalho, Selo } from "@/components/ui";

export default function Guia() {
  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Como preencher"
        subtitulo={`Instrumento de Avaliação de Competências — KYP (${INSTRUMENTO_VERSAO} · IA & Agentes). Leia antes de dar as notas.`}
        acoes={<Link href="/autoavaliacao" className="btn-primario">Ir para a autoavaliação</Link>}
      />

      <section className="card border-l-4 border-l-marca-500 p-5">
        <h2>Regra de ouro ao pontuar</h2>
        <p className="mt-2 text-slate-700">{REGRA_DE_OURO}</p>
      </section>

      <section className="card p-5">
        <h2>Escala</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ESCALA.map((e) => (
            <li key={e.valor} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2">
              <span
                className={`flex h-8 w-10 items-center justify-center rounded-md text-sm font-semibold text-white ${e.valor === "SO" ? "bg-violet-600" : "bg-marca-600"}`}
              >
                {e.valor}
              </span>
              <span className="text-sm">{e.rotulo}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2>Como funciona</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            {COMO_PREENCHER.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </section>
        <section className="card p-5">
          <h2>Como o gap é lido</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
            {LEITURA_DO_GAP.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <h3 className="mt-4 font-semibold text-slate-900">Prioridade do PDI por fase</h3>
          <p className="mt-1 text-sm text-slate-700">{PRIORIDADE_PDI}</p>
        </section>
      </div>

      <section className="card p-5">
        <h2>Detalhamento do modelo</h2>
        <p className="mt-1 text-sm text-slate-500">
          As decisões de desenho do instrumento, para que qualquer pessoa consiga preencher corretamente sem precisar de
          contexto prévio.
        </p>
        <div className="mt-4 divide-y divide-slate-100">
          {PRINCIPIOS.map((p) => (
            <details key={p.titulo} className="group py-3">
              <summary className="cursor-pointer list-none font-medium text-slate-900">
                <span className="mr-2 inline-block text-slate-400 transition-transform group-open:rotate-90">›</span>
                {p.titulo}
              </summary>
              <p className="mt-2 pl-5 text-sm text-slate-700">{p.texto}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2>Blocos e atributos avaliados</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {BLOCOS.map((b) => (
            <div key={b.id} className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-slate-900">{b.nome}</p>
                <Selo tom={b.grupo === "comportamental" ? "amarelo" : b.grupo === "ia" ? "roxo" : "azul"}>
                  {GRUPO_ROTULO[b.grupo]}
                </Selo>
              </div>
              <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                {b.atributos.map((a) => (
                  <li key={a.id}>{a.nome}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2>Histórico de versões</h2>
        <dl className="mt-3 space-y-2 text-sm">
          {HISTORICO_VERSOES.map((v) => (
            <div key={v.versao} className="flex gap-3">
              <dt className="w-28 shrink-0 font-medium text-slate-900">{v.versao}</dt>
              <dd className="text-slate-700">{v.notas}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
