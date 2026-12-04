import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";

export default async function Inicio() {
  const u = await usuarioAtual();
  redirect(u ? "/autoavaliacao" : "/login");
}
