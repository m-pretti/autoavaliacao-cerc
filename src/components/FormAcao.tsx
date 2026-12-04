"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { EstadoForm } from "@/app/actions/sessao";

type Acao = (estado: EstadoForm, form: FormData) => Promise<EstadoForm>;

/** Formulário ligado a uma server action que devolve { erro } ou { ok }, exibindo a mensagem. */
export function FormAcao({
  action,
  children,
  className,
  confirmar,
}: {
  action: Acao;
  children: React.ReactNode;
  className?: string;
  /** Pede confirmação antes de enviar. */
  confirmar?: string;
}) {
  const [estado, executar] = useActionState(action, undefined);
  return (
    <form
      action={executar}
      className={className}
      onSubmit={(e) => {
        if (confirmar && !window.confirm(confirmar)) e.preventDefault();
      }}
    >
      {children}
      {estado?.erro && <p className="mt-2 text-sm text-red-700">{estado.erro}</p>}
      {estado?.ok && <p className="mt-2 text-sm text-emerald-700">{estado.ok}</p>}
    </form>
  );
}

export function BotaoEnviar({
  children,
  className = "btn-primario",
  name,
  value,
}: {
  children: React.ReactNode;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value}>
      {pending ? "Salvando…" : children}
    </button>
  );
}
