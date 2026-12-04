import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KYP · Avaliação de Competências",
  description: "Autoavaliação, avaliação do gestor, calibração e diagnóstico de gaps",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
