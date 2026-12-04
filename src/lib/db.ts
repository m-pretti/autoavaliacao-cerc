import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cargos (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  ordem INTEGER NOT NULL DEFAULT 0,
  inicio_carreira INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  senha_hash TEXT NOT NULL,
  papel TEXT NOT NULL DEFAULT 'colaborador' CHECK (papel IN ('colaborador', 'gestor', 'admin')),
  cargo_id INTEGER REFERENCES cargos(id) ON DELETE SET NULL,
  gestor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_em INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ciclos (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  ativo INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS metas (
  cargo_id INTEGER NOT NULL REFERENCES cargos(id) ON DELETE CASCADE,
  atributo_id TEXT NOT NULL,
  valor INTEGER NOT NULL CHECK (valor BETWEEN 1 AND 5),
  PRIMARY KEY (cargo_id, atributo_id)
);

CREATE TABLE IF NOT EXISTS respostas (
  ciclo_id INTEGER NOT NULL REFERENCES ciclos(id) ON DELETE CASCADE,
  avaliado_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('auto', 'gestor')),
  atributo_id TEXT NOT NULL,
  valor TEXT NOT NULL CHECK (valor IN ('1', '2', '3', '4', '5', 'SO')),
  avaliador_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (ciclo_id, avaliado_id, tipo, atributo_id)
);

CREATE TABLE IF NOT EXISTS envios (
  ciclo_id INTEGER NOT NULL REFERENCES ciclos(id) ON DELETE CASCADE,
  avaliado_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('auto', 'gestor')),
  enviado_em TEXT NOT NULL DEFAULT (datetime('now')),
  enviado_por INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  PRIMARY KEY (ciclo_id, avaliado_id, tipo)
);

CREATE INDEX IF NOT EXISTS idx_usuarios_gestor ON usuarios(gestor_id);
CREATE INDEX IF NOT EXISTS idx_sessoes_usuario ON sessoes(usuario_id);
`;

function abrir(): Database.Database {
  const arquivo = path.resolve(/*turbopackIgnore: true*/ process.env.DATABASE_PATH ?? "./data/kyp.db");
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  const db = new Database(arquivo);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(SCHEMA);
  return db;
}

// Mantém uma única conexão entre recarregamentos do servidor de desenvolvimento.
const g = globalThis as unknown as { __kypDb?: Database.Database };

export function db(): Database.Database {
  if (!g.__kypDb) g.__kypDb = abrir();
  return g.__kypDb;
}
