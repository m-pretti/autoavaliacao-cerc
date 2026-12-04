"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BLOCOS, ESCALA, TOTAL_ATRIBUTOS, type Atributo } from "@/lib/instrumento";
import { parseValor } from "@/lib/analise";
import { decodificarArquivo, importarCsv, type ResultadoImportacao } from "@/lib/importacao";
import {
  salvarResposta,
  concluirAvaliacao,
  reabrirAvaliacao,
  importarRespostas,
  type Resultado,
} from "@/app/actions/avaliacao";

interface Alvo {
  cicloId: number;
  avaliadoId: number;
  tipo: "auto" | "gestor";
}

const NIVEIS = ESCALA.map((e) => e.valor);

export function AvaliacaoForm({
  alvo,
  iniciais,
  concluidaInicial,
  bloqueio,
}: {
  alvo: Alvo;
  iniciais: Record<string, string | undefined>;
  concluidaInicial: boolean;
  /** Motivo pelo qual a avaliação é só leitura (ex.: ciclo encerrado). */
  bloqueio?: string;
}) {
  const router = useRouter();
  const [valores, setValores] = useState<Record<string, string | undefined>>(iniciais);
  const [concluida, setConcluida] = useState(concluidaInicial);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [soPendentes, setSoPendentes] = useState(false);
  const [pendente, iniciar] = useTransition();
  const [importacao, setImportacao] = useState<ResultadoImportacao | null>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);

  const somenteLeitura = Boolean(bloqueio) || concluida;
  const respondidas = Object.values(valores).filter((v) => parseValor(v) !== null).length;
  const completa = respondidas === TOTAL_ATRIBUTOS;

  function tratar(r: Resultado, depois?: () => void) {
    if (r.ok) {
      setErro(null);
      depois?.();
    } else setErro(r.erro);
  }

  function escolher(atributoId: string, nivel: string) {
    if (somenteLeitura) return;
    const anterior = valores[atributoId];
    const novo = anterior === nivel ? undefined : nivel; // clicar de novo limpa
    setValores((v) => ({ ...v, [atributoId]: novo }));
    salvarResposta(alvo, atributoId, novo ?? null)
      .then((r) => {
        if (!r.ok) {
          setValores((v) => ({ ...v, [atributoId]: anterior }));
          setErro(r.erro);
        }
      })
      .catch(() => {
        setValores((v) => ({ ...v, [atributoId]: anterior }));
        setErro("Não foi possível salvar. Verifique a conexão e tente de novo.");
      });
  }

  function concluir() {
    iniciar(async () =>
      tratar(await concluirAvaliacao(alvo), () => {
        setConcluida(true);
        setAviso("Avaliação concluída.");
        router.refresh();
      }),
    );
  }

  function reabrir() {
    iniciar(async () =>
      tratar(await reabrirAvaliacao(alvo), () => {
        setConcluida(false);
        setAviso(null);
        router.refresh();
      }),
    );
  }

  async function lerArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    const r = importarCsv(decodificarArquivo(await arquivo.arrayBuffer()));
    if (!Object.keys(r.valores).length) {
      setErro("Nenhum atributo reconhecido no arquivo. O formato esperado é: Bloco;Atributo;Nota (1–5 ou SO).");
      return;
    }
    setErro(null);
    setImportacao(r);
  }

  function confirmarImportacao() {
    if (!importacao) return;
    const novos = importacao.valores;
    iniciar(async () =>
      tratar(await importarRespostas(alvo, novos), () => {
        setValores((v) => ({ ...v, ...novos }));
        setAviso(`${Object.keys(novos).length} respostas importadas.`);
        setImportacao(null);
      }),
    );
  }

  return (
    <div className="space-y-6">
      {/* Barra de status */}
      <div className="card sticky top-2 z-10 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <p className="text-sm font-medium">
              {respondidas} de {TOTAL_ATRIBUTOS} atributos
            </p>
            <div className="mt-1 h-1.5 w-48 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-marca-500 transition-all"
                style={{ width: `${(respondidas / TOTAL_ATRIBUTOS) * 100}%` }}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={soPendentes} onChange={(e) => setSoPendentes(e.target.checked)} />
            Mostrar só pendentes
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {bloqueio ? (
            <span className="text-sm text-slate-500">{bloqueio}</span>
          ) : concluida ? (
            <>
              <span className="text-sm font-medium text-emerald-700">✓ Concluída</span>
              <button className="btn" onClick={reabrir} disabled={pendente}>
                Reabrir para editar
              </button>
            </>
          ) : (
            <>
              <input
                ref={arquivoRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={lerArquivo}
              />
              <button className="btn" onClick={() => arquivoRef.current?.click()} disabled={pendente}>
                Importar CSV
              </button>
              <button
                className="btn-primario"
                onClick={concluir}
                disabled={!completa || pendente}
                title={completa ? undefined : "Responda todos os atributos (use SO quando não houve oportunidade)"}
              >
                Concluir avaliação
              </button>
            </>
          )}
        </div>
        {(erro || aviso) && (
          <p className={`w-full text-sm ${erro ? "text-red-700" : "text-emerald-700"}`}>{erro ?? aviso}</p>
        )}
      </div>

      {importacao && (
        <div className="card border-marca-500 p-4">
          <h2>Importar respostas do CSV</h2>
          <p className="mt-1 text-sm text-slate-600">
            {Object.keys(importacao.valores).length} respostas reconhecidas. Elas substituem as respostas atuais desses
            atributos.
          </p>
          {importacao.invalidas.length > 0 && (
            <p className="mt-2 text-sm text-amber-700">
              Ignoradas por valor vazio ou inválido:{" "}
              {importacao.invalidas.map((i) => `${i.atributo} (“${i.valor}”)`).join(", ")}
            </p>
          )}
          {importacao.desconhecidas.length > 0 && (
            <p className="mt-2 text-sm text-amber-700">
              Atributos que não existem no instrumento: {importacao.desconhecidas.join(", ")}
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <button className="btn-primario" onClick={confirmarImportacao} disabled={pendente}>
              Importar
            </button>
            <button className="btn" onClick={() => setImportacao(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Atalhos por bloco */}
      <div className="flex flex-wrap gap-2">
        {BLOCOS.map((b) => {
          const feitos = b.atributos.filter((a) => parseValor(valores[a.id]) !== null).length;
          const ok = feitos === b.atributos.length;
          return (
            <a
              key={b.id}
              href={`#bloco-${b.id}`}
              className={`rounded-full border px-3 py-1 text-xs ${ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
            >
              {b.nome} · {feitos}/{b.atributos.length}
            </a>
          );
        })}
      </div>

      {BLOCOS.map((bloco) => {
        const atributos = soPendentes ? bloco.atributos.filter((a) => parseValor(valores[a.id]) === null) : bloco.atributos;
        if (!atributos.length) return null;
        return (
          <section key={bloco.id} id={`bloco-${bloco.id}`} className="card scroll-mt-28 overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
              <h2>{bloco.nome}</h2>
              {bloco.rubricaDoBloco && (
                <p className="mt-0.5 text-xs text-slate-500">A rubrica é única para o bloco e vale para todos os atributos abaixo.</p>
              )}
            </div>
            <ul className="divide-y divide-slate-100">
              {atributos.map((a) => (
                <LinhaAtributo
                  key={a.id}
                  atributo={a}
                  valor={valores[a.id]}
                  somenteLeitura={somenteLeitura}
                  onEscolher={(n) => escolher(a.id, n)}
                />
              ))}
            </ul>
          </section>
        );
      })}

      {soPendentes && completa && (
        <p className="text-center text-sm text-slate-500">Todos os atributos foram respondidos.</p>
      )}
    </div>
  );
}

function LinhaAtributo({
  atributo,
  valor,
  somenteLeitura,
  onEscolher,
}: {
  atributo: Atributo;
  valor: string | undefined;
  somenteLeitura: boolean;
  onEscolher: (nivel: string) => void;
}) {
  const [foco, setFoco] = useState<string | null>(null);
  const [aberta, setAberta] = useState(false);
  const exibido = foco ?? valor ?? null;
  const descricao = (n: string | null) =>
    n === null ? null : n === "SO" ? "Sem oportunidade de demonstrar — não conta como gap." : atributo.rubrica[Number(n) - 1];

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium text-slate-900">{atributo.nome}</p>
          <p className={`mt-0.5 min-h-5 text-sm ${foco ? "text-marca-700" : "text-slate-500"}`}>
            {exibido ? (
              <>
                <strong className="font-semibold">{exibido === "SO" ? "SO" : `Nível ${exibido}`}:</strong> {descricao(exibido)}
              </>
            ) : (
              <span className="italic text-slate-400">Passe o mouse sobre um nível para ver o descritor.</span>
            )}
          </p>
          <button className="mt-1 text-xs text-marca-600 hover:underline" onClick={() => setAberta((v) => !v)}>
            {aberta ? "Ocultar rubrica" : "Ver rubrica completa"}
          </button>
        </div>
        <div role="group" aria-label={`Nota para ${atributo.nome}`} className="flex shrink-0 gap-1">
          {NIVEIS.map((n) => {
            const sel = valor === n;
            return (
              <button
                key={n}
                type="button"
                aria-pressed={sel}
                disabled={somenteLeitura}
                onMouseEnter={() => setFoco(n)}
                onMouseLeave={() => setFoco(null)}
                onFocus={() => setFoco(n)}
                onBlur={() => setFoco(null)}
                onClick={() => onEscolher(n)}
                title={ESCALA.find((e) => e.valor === n)?.rotulo}
                className={`h-9 rounded-lg border text-sm font-semibold transition-colors ${n === "SO" ? "w-11" : "w-9"} ${
                  sel
                    ? n === "SO"
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-marca-600 bg-marca-600 text-white"
                    : "border-slate-300 bg-white text-slate-700 enabled:hover:border-marca-500 enabled:hover:bg-marca-50"
                } disabled:cursor-default ${somenteLeitura && !sel ? "opacity-40" : ""}`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
      {aberta && (
        <ol className="mt-3 space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
          {atributo.rubrica.map((d, i) => {
            const n = String(i + 1);
            return (
              <li key={n} className={`flex gap-2 ${valor === n ? "font-medium text-marca-700" : "text-slate-600"}`}>
                <span className="w-16 shrink-0 tabular-nums">Nível {n}</span>
                <span>{d}</span>
              </li>
            );
          })}
        </ol>
      )}
    </li>
  );
}
