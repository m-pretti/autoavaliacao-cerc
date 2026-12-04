import Link from "next/link";
import type { Valor } from "@/lib/analise";
import type { Ciclo } from "@/lib/dados";

export function Cabecalho({
  titulo,
  subtitulo,
  acoes,
}: {
  titulo: string;
  subtitulo?: React.ReactNode;
  acoes?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1>{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-slate-500">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
    </div>
  );
}

const TONS = {
  cinza: "bg-slate-100 text-slate-700",
  azul: "bg-marca-100 text-marca-700",
  verde: "bg-emerald-100 text-emerald-800",
  amarelo: "bg-amber-100 text-amber-800",
  vermelho: "bg-red-100 text-red-800",
  roxo: "bg-violet-100 text-violet-800",
} as const;

export type Tom = keyof typeof TONS;

export function Selo({ tom = "cinza", children, title }: { tom?: Tom; children: React.ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONS[tom]}`}
    >
      {children}
    </span>
  );
}

export function NotaCelula({ valor }: { valor: Valor | null }) {
  if (valor === null) return <span className="text-slate-300">—</span>;
  if (valor === "SO") return <Selo tom="roxo" title="Sem oportunidade de demonstrar">SO</Selo>;
  return <span className="font-semibold tabular-nums">{valor}</span>;
}

/** Selo colorido para diferenças e gaps (negativo = vermelho, positivo = verde). */
export function Delta({ valor, tomPositivo = "verde" }: { valor: number | null; tomPositivo?: Tom }) {
  if (valor === null) return <span className="text-slate-300">—</span>;
  const tom: Tom = valor <= -2 ? "vermelho" : valor < 0 ? "amarelo" : valor === 0 ? "cinza" : tomPositivo;
  return <Selo tom={tom}>{valor > 0 ? `+${valor}` : valor}</Selo>;
}

export function Vazio({ children }: { children: React.ReactNode }) {
  return <div className="card p-8 text-center text-sm text-slate-500">{children}</div>;
}

export function SemCiclo() {
  return (
    <Vazio>
      Nenhum ciclo de avaliação foi criado ainda. Um admin precisa criar um em <strong>Cargos &amp; ciclos</strong>.
    </Vazio>
  );
}

/** Seletor de ciclo por link (?ciclo=). Mantém os outros parâmetros informados. */
export function SeletorCiclo({
  ciclos,
  atual,
  base,
  extras = {},
}: {
  ciclos: Ciclo[];
  atual: Ciclo;
  base: string;
  extras?: Record<string, string | undefined>;
}) {
  if (ciclos.length < 2) return <Selo tom={atual.ativo ? "verde" : "cinza"}>{atual.nome}</Selo>;
  return (
    <div className="flex flex-wrap items-center gap-1 text-sm">
      <span className="text-slate-500">Ciclo:</span>
      {ciclos.map((c) => {
        const qs = new URLSearchParams({ ...clean(extras), ciclo: String(c.id) });
        return (
          <Link
            key={c.id}
            href={`${base}?${qs}`}
            className={`rounded-full px-2.5 py-0.5 ${c.id === atual.id ? "bg-marca-600 text-white" : "bg-white border border-slate-200 hover:bg-slate-50"}`}
          >
            {c.nome}
            {c.ativo ? " ●" : ""}
          </Link>
        );
      })}
    </div>
  );
}

function clean(o: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Record<string, string>;
}

export function Progresso({ feito, total }: { feito: number; total: number }) {
  const pct = total ? Math.round((feito / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-marca-500" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs tabular-nums text-slate-500">
        {feito}/{total}
      </span>
    </div>
  );
}
