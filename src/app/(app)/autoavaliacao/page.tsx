import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { cicloAtivo, envio, respostas } from "@/lib/dados";
import { REGRA_DE_OURO } from "@/lib/instrumento";
import { AvaliacaoForm } from "@/components/AvaliacaoForm";
import { Cabecalho, SemCiclo } from "@/components/ui";

export default async function Autoavaliacao() {
  const u = await exigirUsuario();
  const ciclo = cicloAtivo();

  return (
    <div>
      <Cabecalho
        titulo="Minha autoavaliação"
        subtitulo={ciclo ? `Ciclo: ${ciclo.nome}` : undefined}
        acoes={<Link href="/guia" className="btn">Como preencher</Link>}
      />
      {!ciclo ? (
        <SemCiclo />
      ) : (
        <>
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <strong>Regra de ouro:</strong> {REGRA_DE_OURO} Suas respostas são salvas automaticamente.
          </div>
          <AvaliacaoForm
            alvo={{ cicloId: ciclo.id, avaliadoId: u.id, tipo: "auto" }}
            iniciais={respostas(ciclo.id, u.id, "auto")}
            concluidaInicial={envio(ciclo.id, u.id, "auto") !== null}
          />
        </>
      )}
    </div>
  );
}
