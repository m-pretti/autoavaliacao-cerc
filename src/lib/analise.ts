/**
 * Cálculos do diagnóstico: calibração (auto × gestor), gaps (gestor × meta do cargo),
 * prioridade do PDI e consolidado por atributo. Funções puras, sem acesso ao banco.
 */
import { ATRIBUTOS, type Grupo } from "./instrumento";

export type Nota = 1 | 2 | 3 | 4 | 5;
export type Valor = Nota | "SO";

/** Respostas de uma avaliação: atributoId → "1".."5" | "SO". */
export type Respostas = Record<string, string | undefined>;
/** Metas de um cargo: atributoId → 1..5. */
export type Metas = Record<string, number | undefined>;

export const VALORES_VALIDOS = ["1", "2", "3", "4", "5", "SO"] as const;

export function parseValor(v: string | null | undefined): Valor | null {
  if (v == null) return null;
  const t = String(v).trim().toUpperCase();
  if (t === "SO") return "SO";
  if (/^[1-5]$/.test(t)) return Number(t) as Nota;
  return null;
}

// ---------------------------------------------------------------------------
// Calibração
// ---------------------------------------------------------------------------

/** Diferença média (auto − gestor) a partir da qual a leitura deixa de ser "alinhadas". */
export const LIMIAR_CALIBRACAO = 0.5;
/** Mínimo de atributos comparáveis (com nota nas duas visões) para haver leitura. */
export const MIN_COMPARAVEIS = 3;

export type Divergencia = "forte" | "leve" | "nenhuma";
export type Leitura = "auto-acima" | "auto-abaixo" | "alinhadas" | "insuficiente";

export interface LinhaCalibracao {
  atributoId: string;
  auto: Valor | null;
  gestor: Valor | null;
  /** auto − gestor; null quando alguma das visões é SO ou está sem resposta. */
  diferenca: number | null;
  divergencia: Divergencia | null;
}

export interface Calibracao {
  linhas: LinhaCalibracao[];
  comparaveis: number;
  mediaDiferenca: number | null;
  leitura: Leitura;
  divergenciasFortes: number;
}

export function calibrar(auto: Respostas, gestor: Respostas): Calibracao {
  const linhas: LinhaCalibracao[] = ATRIBUTOS.map((a) => {
    const va = parseValor(auto[a.id]);
    const vg = parseValor(gestor[a.id]);
    const diferenca = typeof va === "number" && typeof vg === "number" ? va - vg : null;
    const divergencia: Divergencia | null =
      diferenca === null
        ? null
        : Math.abs(diferenca) >= 2
          ? "forte"
          : Math.abs(diferenca) === 1
            ? "leve"
            : "nenhuma";
    return { atributoId: a.id, auto: va, gestor: vg, diferenca, divergencia };
  });

  const difs = linhas.map((l) => l.diferenca).filter((d): d is number => d !== null);
  const mediaDiferenca = difs.length ? difs.reduce((s, d) => s + d, 0) / difs.length : null;

  let leitura: Leitura = "insuficiente";
  if (mediaDiferenca !== null && difs.length >= MIN_COMPARAVEIS) {
    leitura =
      mediaDiferenca >= LIMIAR_CALIBRACAO
        ? "auto-acima"
        : mediaDiferenca <= -LIMIAR_CALIBRACAO
          ? "auto-abaixo"
          : "alinhadas";
  }

  return {
    linhas,
    comparaveis: difs.length,
    mediaDiferenca,
    leitura,
    divergenciasFortes: linhas.filter((l) => l.divergencia === "forte").length,
  };
}

export const LEITURA_TEXTO: Record<Leitura, { titulo: string; texto: string }> = {
  "auto-acima": {
    titulo: "Autoavaliação acima da do gestor",
    texto: "Vale uma conversa de calibração antes de montar o plano.",
  },
  "auto-abaixo": {
    titulo: "Autoavaliação abaixo da do gestor",
    texto: "O foco provavelmente é confiança e autonomia, não treinamento.",
  },
  alinhadas: {
    titulo: "Visões próximas",
    texto: "O plano tende a ser bem aceito.",
  },
  insuficiente: {
    titulo: "Dados insuficientes",
    texto: `É preciso pelo menos ${MIN_COMPARAVEIS} atributos com nota nas duas avaliações.`,
  },
};

// ---------------------------------------------------------------------------
// Gaps e prioridade do PDI
// ---------------------------------------------------------------------------

export type Situacao = "abaixo" | "no-alvo" | "acima" | "so" | "pendente" | "sem-meta";

export interface LinhaGap {
  atributoId: string;
  grupo: Grupo;
  ordem: number;
  nota: Valor | null;
  meta: number | null;
  /** nota − meta; null para SO, pendente ou sem meta. */
  gap: number | null;
  situacao: Situacao;
  /** No alvo, mas cedo de carreira → foco de progressão. */
  progressao: boolean;
}

export interface Diagnostico {
  linhas: LinhaGap[];
  /** Gaps negativos na ordem do PDI. */
  prioridades: LinhaGap[];
  so: LinhaGap[];
  progressao: LinhaGap[];
  pendentes: number;
  semMeta: number;
}

export function diagnosticar(gestor: Respostas, metas: Metas, inicioCarreira: boolean): Diagnostico {
  const linhas: LinhaGap[] = ATRIBUTOS.map((a) => {
    const nota = parseValor(gestor[a.id]);
    const metaBruta = metas[a.id];
    const meta = typeof metaBruta === "number" && metaBruta >= 1 && metaBruta <= 5 ? metaBruta : null;
    let situacao: Situacao;
    let gap: number | null = null;
    if (nota === null) situacao = "pendente";
    else if (nota === "SO") situacao = "so";
    else if (meta === null) situacao = "sem-meta";
    else {
      gap = nota - meta;
      situacao = gap < 0 ? "abaixo" : gap === 0 ? "no-alvo" : "acima";
    }
    return {
      atributoId: a.id,
      grupo: a.bloco.grupo,
      ordem: a.ordem,
      nota,
      meta,
      gap,
      situacao,
      progressao: inicioCarreira && gap === 0,
    };
  });

  const prioridades = linhas
    .filter((l) => l.situacao === "abaixo")
    .sort(compararPrioridade(inicioCarreira));

  return {
    linhas,
    prioridades,
    so: linhas.filter((l) => l.situacao === "so"),
    progressao: linhas.filter((l) => l.progressao),
    pendentes: linhas.filter((l) => l.situacao === "pendente").length,
    semMeta: linhas.filter((l) => l.situacao === "sem-meta").length,
  };
}

/**
 * Ordem do PDI: o gap mais negativo primeiro. Em início de carreira, entre gaps de mesmo
 * tamanho, os comportamentais (atitude/autonomia) vêm antes dos técnicos.
 */
export function compararPrioridade(inicioCarreira: boolean) {
  return (a: LinhaGap, b: LinhaGap): number => {
    const porGap = (a.gap ?? 0) - (b.gap ?? 0);
    if (porGap !== 0) return porGap;
    if (inicioCarreira) {
      const peso = (l: LinhaGap) => (l.grupo === "comportamental" ? 0 : 1);
      const porGrupo = peso(a) - peso(b);
      if (porGrupo !== 0) return porGrupo;
    }
    return a.ordem - b.ordem;
  };
}

// ---------------------------------------------------------------------------
// Consolidado por atributo (visão de time)
// ---------------------------------------------------------------------------

export interface ConsolidadoAtributo {
  atributoId: string;
  /** Pessoas com gap calculado (nota numérica e meta). */
  comGap: number;
  mediaGap: number | null;
  negativos: number;
  so: number;
  pendentes: number;
}

export function consolidarAtributos(diagnosticos: Diagnostico[]): ConsolidadoAtributo[] {
  return ATRIBUTOS.map((a, i) => {
    const linhas = diagnosticos.map((d) => d.linhas[i]);
    const gaps = linhas.map((l) => l.gap).filter((g): g is number => g !== null);
    return {
      atributoId: a.id,
      comGap: gaps.length,
      mediaGap: gaps.length ? gaps.reduce((s, g) => s + g, 0) / gaps.length : null,
      negativos: gaps.filter((g) => g < 0).length,
      so: linhas.filter((l) => l.situacao === "so").length,
      pendentes: linhas.filter((l) => l.situacao === "pendente").length,
    };
  });
}

export function contarRespondidas(respostas: Respostas): number {
  return ATRIBUTOS.filter((a) => parseValor(respostas[a.id]) !== null).length;
}

export function formatarNumero(n: number | null, casas = 1): string {
  if (n === null) return "—";
  const s = n.toFixed(casas).replace(".", ",");
  return n > 0 ? `+${s}` : s;
}
