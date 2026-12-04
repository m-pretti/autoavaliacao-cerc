/**
 * Prepara o banco: cargos com metas de EXEMPLO, o primeiro ciclo e o admin.
 *   npm run seed        → base mínima
 *   npm run seed:demo   → base + um time fictício com avaliações, para explorar as telas
 * Pode rodar mais de uma vez: não duplica nem sobrescreve o que já existe.
 */
import { db } from "../src/lib/db";
import { hashSenha, gerarSenhaProvisoria } from "../src/lib/senha";
import { ATRIBUTOS, type AtributoComBloco } from "../src/lib/instrumento";

const demo = process.argv.includes("--demo");
const d = db();

// --- Cargos e metas de exemplo -------------------------------------------

const CARGOS = [
  { nome: "Júnior I", inicio: 1 },
  { nome: "Júnior II", inicio: 1 },
  { nome: "Pleno", inicio: 0 },
  { nome: "Sênior", inicio: 0 },
  { nome: "Especialista", inicio: 0 },
];

/** Escada genérica, só para começar: ajuste em Admin → Metas por cargo. */
function metaExemplo(nivelCargo: number, a: AtributoComBloco): number {
  const escada = {
    tecnico: [2, 2, 3, 4, 4],
    ia: [2, 3, 3, 4, 5],
    comportamental: [2, 2, 3, 4, 4],
  }[a.bloco.grupo][nivelCargo];
  // Atributos de escopo amplo (liderança, influência…) crescem mais tarde na carreira.
  const tardio = ["lideranca", "influencia-decisoes", "agente-mudanca", "solucoes-complexas"].includes(a.id);
  return Math.max(1, escada - (tardio ? 1 : 0));
}

const insCargo = d.prepare("INSERT OR IGNORE INTO cargos (nome, ordem, inicio_carreira) VALUES (?, ?, ?)");
const insMeta = d.prepare("INSERT OR IGNORE INTO metas (cargo_id, atributo_id, valor) VALUES (?, ?, ?)");
const cargoId = (nome: string) => (d.prepare("SELECT id FROM cargos WHERE nome = ?").get(nome) as { id: number }).id;

d.transaction(() => {
  CARGOS.forEach((c, i) => {
    const novo = insCargo.run(c.nome, i + 1, c.inicio).changes > 0;
    if (novo) for (const a of ATRIBUTOS) insMeta.run(cargoId(c.nome), a.id, metaExemplo(i, a));
  });
})();

// --- Ciclo ----------------------------------------------------------------

const { n: nCiclos } = d.prepare("SELECT COUNT(*) AS n FROM ciclos").get() as { n: number };
if (nCiclos === 0) d.prepare("INSERT INTO ciclos (nome, ativo) VALUES (?, 1)").run("Fase 0 — baseline (out/2026)");
const ciclo = d.prepare("SELECT id FROM ciclos WHERE ativo = 1").get() as { id: number } | undefined;

// --- Admin ----------------------------------------------------------------

const credenciais: string[] = [];

function garantirUsuario(nome: string, email: string, papel: string, senha: string, extra: { cargo?: string; gestorEmail?: string } = {}) {
  const existe = d.prepare("SELECT id FROM usuarios WHERE email = ?").get(email) as { id: number } | undefined;
  if (existe) return { id: existe.id, criado: false };
  const gestor = extra.gestorEmail
    ? (d.prepare("SELECT id FROM usuarios WHERE email = ?").get(extra.gestorEmail) as { id: number })
    : undefined;
  const r = d
    .prepare("INSERT INTO usuarios (nome, email, senha_hash, papel, cargo_id, gestor_id) VALUES (?, ?, ?, ?, ?, ?)")
    .run(nome, email, hashSenha(senha), papel, extra.cargo ? cargoId(extra.cargo) : null, gestor?.id ?? null);
  credenciais.push(`  ${papel.padEnd(12)} ${email.padEnd(24)} ${senha}`);
  return { id: Number(r.lastInsertRowid), criado: true };
}

const adminEmail = process.env.ADMIN_EMAIL || "admin@kyp.local";
const admin = garantirUsuario("Administrador", adminEmail, "admin", process.env.ADMIN_PASSWORD || gerarSenhaProvisoria());

// --- Time de demonstração -------------------------------------------------

if (demo && ciclo) {
  // Gerador pseudoaleatório determinístico, para a demo sair sempre igual.
  let s = 42;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(n)));

  const SENHA_DEMO = "demo1234";
  garantirUsuario("Gestor Demo", "gestor@kyp.local", "gestor", SENHA_DEMO, { cargo: "Sênior" });

  // vies = quanto a autoavaliação tende a ficar acima (+) ou abaixo (−) da visão do gestor
  const pessoas = [
    { nome: "Ana Demo", email: "ana@kyp.local", cargo: "Júnior I", vies: 1.2, concluir: true },
    { nome: "Bruno Demo", email: "bruno@kyp.local", cargo: "Júnior I", vies: -1, concluir: true },
    { nome: "Carla Demo", email: "carla@kyp.local", cargo: "Júnior II", vies: 0, concluir: false },
  ];

  const insResp = d.prepare(
    "INSERT OR IGNORE INTO respostas (ciclo_id, avaliado_id, tipo, atributo_id, valor, avaliador_id) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const insEnvio = d.prepare("INSERT OR IGNORE INTO envios (ciclo_id, avaliado_id, tipo, enviado_por) VALUES (?, ?, ?, ?)");
  const gestorId = (d.prepare("SELECT id FROM usuarios WHERE email = 'gestor@kyp.local'").get() as { id: number }).id;

  for (const p of pessoas) {
    const { id, criado } = garantirUsuario(p.nome, p.email, "colaborador", SENHA_DEMO, {
      cargo: p.cargo,
      gestorEmail: "gestor@kyp.local",
    });
    if (!criado) continue;
    const nivel = CARGOS.findIndex((c) => c.nome === p.cargo);
    d.transaction(() => {
      ATRIBUTOS.forEach((a, i) => {
        const so = a.bloco.id === "ciencia-dados" || a.bloco.id === "dados" ? rnd() < 0.6 : rnd() < 0.08;
        const real = metaExemplo(nivel, a) - 0.6 + rnd() * 1.4;
        const gestor = so ? "SO" : String(clamp(real));
        const auto = so ? "SO" : String(clamp(real + p.vies + (rnd() - 0.5)));
        insResp.run(ciclo.id, id, "auto", a.id, auto, id);
        // Na pessoa não concluída, o gestor só avaliou parte dos atributos.
        if (p.concluir || i < 20) insResp.run(ciclo.id, id, "gestor", a.id, gestor, gestorId);
      });
      insEnvio.run(ciclo.id, id, "auto", id);
      if (p.concluir) insEnvio.run(ciclo.id, id, "gestor", gestorId);
    })();
  }
}

// --- Resumo ---------------------------------------------------------------

console.log("Banco pronto.");
console.log(`  ${CARGOS.length} cargos com metas de exemplo · ciclo ativo: ${ciclo ? "sim" : "não"}`);
if (credenciais.length) {
  console.log("\nUsuários criados (guarde estas senhas; elas não serão exibidas de novo):");
  console.log(credenciais.join("\n"));
} else {
  console.log("\nNenhum usuário novo: todos já existiam.");
}
if (!admin.criado) console.log(`\nO admin ${adminEmail} já existia; a senha dele não foi alterada.`);
