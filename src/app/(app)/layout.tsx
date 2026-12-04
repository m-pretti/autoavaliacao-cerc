import Link from "next/link";
import { exigirUsuario, ehGestorOuAdmin } from "@/lib/auth";
import { sair } from "@/app/actions/sessao";
import { Navegacao, type ItemNav } from "@/components/Navegacao";
import { INSTRUMENTO_VERSAO } from "@/lib/instrumento";

const PAPEL_ROTULO = { colaborador: "Colaborador", gestor: "Gestor", admin: "Admin" } as const;

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const u = await exigirUsuario();

  const grupos: { titulo?: string; itens: ItemNav[] }[] = [
    {
      itens: [
        { href: "/guia", rotulo: "Como preencher" },
        { href: "/autoavaliacao", rotulo: "Minha autoavaliação" },
      ],
    },
  ];
  if (ehGestorOuAdmin(u)) {
    grupos.push({
      titulo: "Gestão",
      itens: [
        { href: "/equipe", rotulo: "Equipe" },
        { href: "/calibracao", rotulo: "Calibração" },
        { href: "/consolidado", rotulo: "Consolidado de gaps" },
      ],
    });
  }
  if (u.papel === "admin") {
    grupos.push({
      titulo: "Admin",
      itens: [
        { href: "/admin/pessoas", rotulo: "Pessoas" },
        { href: "/admin/metas", rotulo: "Metas por cargo" },
        { href: "/admin/ciclos", rotulo: "Cargos & ciclos" },
      ],
    });
  }

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-4 md:flex">
        <div>
          <div className="mb-6 px-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-marca-600">KYP</p>
            <p className="font-semibold text-slate-900">Avaliação de Competências</p>
            <p className="text-xs text-slate-400">Instrumento {INSTRUMENTO_VERSAO}</p>
          </div>
          <Navegacao grupos={grupos} />
        </div>
        <div className="border-t border-slate-100 px-3 pt-3">
          <p className="truncate text-sm font-medium text-slate-800">{u.nome}</p>
          <p className="text-xs text-slate-500">{PAPEL_ROTULO[u.papel]}</p>
          <div className="mt-2 flex gap-3 text-xs">
            <Link href="/conta" className="link">Minha conta</Link>
            <form action={sair}>
              <button className="link">Sair</button>
            </form>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Navegação compacta em telas pequenas */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <span className="font-semibold">KYP</span>
          <details className="relative">
            <summary className="btn cursor-pointer list-none">Menu</summary>
            <div className="absolute right-0 z-10 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
              <Navegacao grupos={[...grupos, { itens: [{ href: "/conta", rotulo: "Minha conta" }] }]} />
              <form action={sair} className="mt-3 px-3">
                <button className="link text-sm">Sair</button>
              </form>
            </div>
          </details>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
