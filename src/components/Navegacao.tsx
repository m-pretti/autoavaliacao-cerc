"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface ItemNav {
  href: string;
  rotulo: string;
}

export function Navegacao({ grupos }: { grupos: { titulo?: string; itens: ItemNav[] }[] }) {
  const atual = usePathname();
  return (
    <nav className="flex flex-col gap-5">
      {grupos.map((g, i) => (
        <div key={i}>
          {g.titulo && (
            <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{g.titulo}</p>
          )}
          <ul className="flex flex-col gap-0.5">
            {g.itens.map((item) => {
              const ativo = atual === item.href || atual.startsWith(item.href + "/");
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`block rounded-lg px-3 py-1.5 text-sm ${
                      ativo ? "bg-marca-50 font-medium text-marca-700" : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {item.rotulo}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
