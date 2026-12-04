import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import { envio, pessoa, podeGerir, resolverCiclo, respostas } from "@/lib/dados";
import { AvaliacaoForm } from "@/components/AvaliacaoForm";
import { Cabecalho, SemCiclo } from "@/components/ui";

export default async function AvaliarPessoa({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ciclo?: string }>;
}) {
  const u = await exigirPapel("gestor", "admin");
  const p = pessoa(Number((await params).id));
  if (!p || !podeGerir(u, p)) notFound();
  const ciclo = resolverCiclo((await searchParams).ciclo);
  if (!ciclo) return <SemCiclo />;

  return (
    <div>
      <Cabecalho
        titulo={`Avaliação do gestor — ${p.nome}`}
        subtitulo={`${p.cargo_nome ?? "Sem cargo"} · Ciclo: ${ciclo.nome}`}
        acoes={
          <>
            <Link href={`/equipe?ciclo=${ciclo.id}`} className="btn">← Equipe</Link>
            <Link href={`/calibracao?pessoa=${p.id}&ciclo=${ciclo.id}`} className="btn">Calibração</Link>
          </>
        }
      />
      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Pontue pela <strong>capacidade</strong>, não pela frequência. Se não houve oportunidade, marque <strong>SO</strong>.
        A autoavaliação da pessoa e a meta do cargo ficam fora desta tela de propósito, para não ancorar sua nota — compare
        as visões depois, na Calibração. É esta avaliação que alimenta o diagnóstico de gaps.
      </div>
      <AvaliacaoForm
        alvo={{ cicloId: ciclo.id, avaliadoId: p.id, tipo: "gestor" }}
        iniciais={respostas(ciclo.id, p.id, "gestor")}
        concluidaInicial={envio(ciclo.id, p.id, "gestor") !== null}
        bloqueio={ciclo.ativo ? undefined : "Ciclo encerrado — somente leitura."}
      />
    </div>
  );
}
