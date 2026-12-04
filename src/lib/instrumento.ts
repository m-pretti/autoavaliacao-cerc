/**
 * Instrumento de Avaliação de Competências — KYP.
 * Transcrito da planilha KYP_Instrumento_Avaliacao_v7_2026-10 (abas Rubricas, Autoavaliação,
 * Leia-me e Detalhamento). O conteúdo do modelo é versionado aqui, no código; notas, metas,
 * pessoas e ciclos ficam no banco.
 *
 * Os ids dos atributos são gravados no banco: não os renomeie sem migrar os dados.
 */

export const INSTRUMENTO_VERSAO = "v7 · out/2026";

export type Grupo = "tecnico" | "ia" | "comportamental";

/** Descritores dos níveis 1 a 5, nessa ordem. */
export type Rubrica = readonly [string, string, string, string, string];

export interface Atributo {
  id: string;
  nome: string;
  rubrica: Rubrica;
}

export interface Bloco {
  id: string;
  nome: string;
  grupo: Grupo;
  /** Nos blocos técnicos, a rubrica é única para o bloco e vale para todos os seus atributos. */
  rubricaDoBloco: boolean;
  atributos: Atributo[];
}

export const ESCALA: { valor: string; rotulo: string }[] = [
  { valor: "1", rotulo: "inicial/orientado" },
  { valor: "2", rotulo: "básico com apoio" },
  { valor: "3", rotulo: "autônomo no escopo" },
  { valor: "4", rotulo: "referência na área" },
  { valor: "5", rotulo: "referência corporativa" },
  { valor: "SO", rotulo: "sem oportunidade de demonstrar" },
];

export const GRUPO_ROTULO: Record<Grupo, string> = {
  tecnico: "Técnico",
  ia: "IA & Agentes",
  comportamental: "Comportamental",
};

// ---------------------------------------------------------------------------
// Rubricas dos blocos técnicos (uma por bloco)
// ---------------------------------------------------------------------------

const R_FUNDAMENTOS: Rubrica = [
  "Aplica padrões básicos quando orientado; APIs simples; documentação mínima.",
  "Segue guias de estilo e versionamento; decompõe módulos; documenta endpoints; revisa PRs simples (inclusive de IA).",
  "É capaz de desenhar APIs consistentes e módulos bem estruturados; versiona quando o caso pede; mantém docs que servem de contexto (README/ADR); revisa criticamente código humano e de IA.",
  "Sabe definir padrões (ex.: hexagonal) e automações (linters, semantic-release); docs orientadas ao consumidor e ao agente.",
  "Evolui padrões corporativos; design-first (OpenAPI/Protobuf); boilerplates reutilizáveis; documentação-como-contexto padronizada.",
];

const R_QUALIDADE: Rubrica = [
  "Escreve testes apenas sob demanda; tratamento de erros pontual.",
  "Mantém testes unitários nas áreas alteradas; trata exceções comuns.",
  "Sabe aplicar a pirâmide de testes (unit/integração/e2e) quando o projeto permite; cobre fluxos de erro críticos.",
  "É capaz de automatizar regressões no CI e injeção de falhas; padroniza tratamento de erros; cobertura útil.",
  "Define estratégia de qualidade multi-times; contratos de dados/serviço; monitora qualidade em produção.",
];

const R_DADOS: Rubrica = [
  "Consultas/scripts simples; pipelines manuais.",
  "Transformações idempotentes básicas; integra 1–2 fontes estáveis.",
  "Orquestra pipelines (retries, particionamento, schema evolution); modelagem sistemática.",
  "Padroniza ingestão (templates), data contracts, SLAs/SLOs; integra fontes externas (rate limit/cache), inclusive via MCP.",
  "Plataforma de dados self-service; abstrações reutilizáveis; governança técnica by design (linhagem, metadados, IaC).",
];

const R_CIENCIA: Rubrica = [
  "Reproduz notebooks; usa modelos/LLMs com defaults; poucas features.",
  "Treina modelos com validação simples, ou monta um RAG básico com orientação.",
  "Experimentação estruturada; features versionadas; app de GenAI com prompting estruturado e avaliação.",
  "MLOps (rastreamento, registry, CI/CD de modelos); versiona prompts/evals; otimiza custo/latência.",
  "Define frameworks e governança de modelos e de produtos de GenAI; alinha métrica de negócio à de modelo.",
];

const R_INFRA: Rubrica = [
  "Usa IaC para recursos simples, com apoio; builds e logs básicos.",
  "IaC para componentes padrão; entrega contínua básica; dashboards prontos.",
  "CI/CD com gates (linters, testes, SAST); SLIs/SLOs; escala horizontal simples; runbooks.",
  "GitOps, rollbacks automáticos, testes de carga; observabilidade inclui uso e custo de IA.",
  "Padrões corporativos de plataforma; resiliência multi-zona/DR; estratégia de custo/performance (inclui custo de IA).",
];

const R_SEGURANCA: Rubrica = [
  "Segue checklists (HTTPS, credenciais); corrige issues apontados.",
  "Aplica OWASP Top 10; classifica dados simples; não cola dado sensível em prompt.",
  "Segurança by design: secrets, least privilege, scanning no CI; aplica classificação de dado no loop de IA.",
  "Workflows de governança (owners/stewards), aprovação de acesso, linhagem; auditoria de uso de IA pronta.",
  "Programa de segurança e compliance inter-áreas (BCB-ready); automação no gate de produção, incluindo IA.",
];

function tecnico(id: string, nome: string, rubrica: Rubrica, atributos: [string, string][]): Bloco {
  return {
    id,
    nome,
    grupo: "tecnico",
    rubricaDoBloco: true,
    atributos: atributos.map(([aid, anome]) => ({ id: aid, nome: anome, rubrica })),
  };
}

export const BLOCOS: Bloco[] = [
  tecnico("fundamentos", "Fundamentos de Engenharia de Software", R_FUNDAMENTOS, [
    ["clean-code", "Clean Code"],
    ["padroes-arquitetura", "Padrões de arquitetura"],
    ["design-apis", "Design de APIs"],
    ["versionamento-git", "Versionamento e Git"],
    ["revisao-codigo", "Revisão de código (humano + gerado por IA)"],
    ["documentacao-contexto", "Documentação como contexto"],
  ]),
  tecnico("qualidade", "Qualidade & Testes", R_QUALIDADE, [
    ["testes-automatizados", "Testes automatizados"],
    ["testes-integracao-regressao", "Testes de integração e regressão"],
    ["tratamento-erros", "Tratamento de erros e exceções"],
  ]),
  tecnico("dados", "Plataforma de Dados & Pipelines", R_DADOS, [
    ["sql-python-spark", "SQL / Python / Spark"],
    ["modelagem-dados", "Modelagem de dados"],
    ["ferramentas-etl", "Uso de ferramentas de ETL/ELT"],
    ["integracao-fontes-mcp", "Integração de fontes externas (MCP)"],
  ]),
  tecnico("ciencia-dados", "Ciência de Dados, ML & GenAI", R_CIENCIA, [
    ["modelagem-preditiva", "Modelagem preditiva"],
    ["genai-aplicada", "GenAI aplicada"],
  ]),
  tecnico("infra", "Infraestrutura, DevOps & Operações", R_INFRA, [
    ["iac", "Infraestrutura como código (IaC)"],
    ["devops-cicd", "DevOps e CI/CD"],
    ["observabilidade", "Observabilidade e logging"],
    ["escalabilidade", "Escalabilidade e performance"],
  ]),
  tecnico("seguranca", "Segurança & Conformidade", R_SEGURANCA, [
    ["seguranca-dados", "Segurança de dados"],
    ["seguranca-web", "Segurança em aplicações web"],
    ["seguranca-ia", "Segurança e conformidade de IA"],
  ]),
  {
    id: "ia-agentes",
    nome: "Engenharia Assistida por IA & Agentes",
    grupo: "ia",
    rubricaDoBloco: false,
    atributos: [
      {
        id: "spec-context",
        nome: "Spec & Context Engineering",
        rubrica: [
          "Prompts pontuais; depende de tentativa e erro.",
          "Instruções simples; dá contexto quando lembrado.",
          "Decompõe a tarefa em specs claras; usa o CLAUDE.md do repositório de forma consistente.",
          "Cria specs reutilizáveis; padroniza contexto do time; reduz retrabalho de sessão.",
          "Define convenções de contexto que escalam para a área.",
        ],
      },
      {
        id: "agentes-sdlc",
        nome: "Colaboração com agentes no SDLC",
        rubrica: [
          "Uso individual e esporádico, sem método.",
          "Agente em tarefas simples; PR ainda majoritariamente manual.",
          "Integra o agente no fluxo ticket → PR mantendo qualidade e ownership.",
          "Otimiza o fluxo (refinamento, checks) e ajuda pares a adotar.",
          "Redesenha o ciclo do time em torno de agentes com métricas.",
        ],
      },
      {
        id: "curadoria-output",
        nome: "Curadoria crítica & ownership do output",
        rubrica: [
          "Aceita output de IA sem revisão relevante.",
          "Revisa superficialmente; corrige erros óbvios.",
          "Revisa criticamente, detecta alucinação e assume a entrega como sua.",
          "Estabelece critérios de aceite de output no time; ensina o senso crítico.",
          "Referência de human accountability na área.",
        ],
      },
      {
        id: "eval-modelos",
        nome: "Eval de modelos e agentes",
        rubrica: [
          "Não avalia a saída de modelo/agente de forma estruturada.",
          "Faz checagens manuais pontuais da qualidade da saída.",
          "Monta dataset e critérios de avaliação; mede a qualidade de um fluxo com IA.",
          "Automatiza evals no CI; detecta regressão de prompt/modelo; acompanha métricas.",
          "Define a estratégia de avaliação de IA entre times (benchmarks, guardrails, governança de qualidade).",
        ],
      },
      {
        id: "skills-mcps",
        nome: "Skills, MCPs & codificação de contexto",
        rubrica: [
          "Consome skills/MCPs existentes.",
          "Ajusta skills simples; documenta parte do próprio contexto.",
          "Cria skills/MCPs úteis; escreve ADRs e golden paths da própria frente.",
          "Padroniza skills/MCPs para múltiplas frentes; mantém higiene (skill index).",
          "Define a arquitetura de contexto da plataforma.",
        ],
      },
      {
        id: "governanca-ia",
        nome: "Governança & uso responsável de IA",
        rubrica: [
          "Não considera custo, segurança ou política ao usar IA.",
          "Segue políticas quando orientado.",
          "Aplica roteamento/custo e segurança de dado no próprio escopo.",
          "Define diretrizes de uso responsável para a frente.",
          "Desenha política de IA inter-áreas alinhada ao regulatório.",
        ],
      },
    ],
  },
  {
    id: "autonomia",
    nome: "Autonomia",
    grupo: "comportamental",
    rubricaDoBloco: false,
    atributos: [
      {
        id: "autonomia-execucao",
        nome: "Autonomia na execução do trabalho",
        rubrica: [
          "Precisa de orientação frequente para definir próximos passos.",
          "Independência parcial; busca apoio em decisões críticas.",
          "Autonomia plena dentro do escopo técnico.",
          "Autonomia mesmo diante de situações novas ou complexas.",
          "Autonomia estratégica, articulando decisões com outras frentes.",
        ],
      },
      {
        id: "autonomia-prioridades",
        nome: "Autonomia na definição de prioridades",
        rubrica: [
          "Executa tarefas no cronograma definido por terceiros.",
          "Sugere prioridades com base em metas da liderança.",
          "Define prioridades alinhadas ao time com visão crítica.",
          "Estrutura a agenda a partir de objetivos amplos da área.",
          "Define prioridades estratégicas que influenciam múltiplas frentes.",
        ],
      },
      {
        id: "auto-desbloqueio",
        nome: "Capacidade de se auto-desbloquear",
        rubrica: [
          "Trava com frequência e espera orientação para seguir.",
          "Tenta o básico sozinho (reler o erro, buscar na doc/internet) antes de pedir ajuda.",
          "Usa múltiplas fontes (doc, internet, par, copilot/genie) e se desbloqueia na maioria dos casos; quando escala, traz contexto claro.",
          "Raramente fica bloqueado; destrava problemas ambíguos e ajuda pares a destravar.",
          "Cria mecanismos que reduzem bloqueios do time (docs, exemplos, automações).",
        ],
      },
    ],
  },
  {
    id: "complexidade",
    nome: "Complexidade / Resolução de Problemas",
    grupo: "comportamental",
    rubricaDoBloco: false,
    atributos: [
      {
        id: "resolucao-problemas",
        nome: "Capacidade de resolução de problemas",
        rubrica: [
          "Atua em problemas operacionais simples; sabe que nem todo problema é para IA.",
          "Resolve problemas do próprio escopo.",
          "Colabora na resolução de problemas interdisciplinares.",
          "Lidera frentes de resolução com impacto em mais de uma área.",
          "Constrói abordagens estruturantes para desafios estratégicos.",
        ],
      },
      {
        id: "solucoes-complexas",
        nome: "Criação de soluções para desafios complexos",
        rubrica: [
          "Participa do desenho de soluções com apoio; escopo restrito.",
          "Propõe soluções para o time com impacto mensurável.",
          "Cria soluções com impacto visível em processos da área.",
          "Desenvolve frameworks/padrões que escalam na organização.",
          "Redesenha estruturas/processos com impacto duradouro.",
        ],
      },
    ],
  },
  {
    id: "responsabilidade",
    nome: "Responsabilidade",
    grupo: "comportamental",
    rubricaDoBloco: false,
    atributos: [
      {
        id: "ownership-entrega",
        nome: "Ownership de entrega e produto",
        rubrica: [
          "Sem responsabilidade formal; dono de parte pequena da entrega.",
          "Toca entregas com supervisão parcial; entende o 'porquê' da tarefa.",
          "Dono da entrega de ponta a ponta (do problema à produção) com autonomia.",
          "Assume o resultado de produto/feature relevante, não só o código.",
          "Responsável direto pelo sucesso de unidades críticas de negócio.",
        ],
      },
      {
        id: "lideranca",
        nome: "Liderança de projetos e pessoas",
        rubrica: [
          "Não lidera; atua como apoio técnico em projetos de outros.",
          "Coordena pequenas frentes ou squads com escopo limitado.",
          "Garante execução em projetos relevantes da área.",
          "Lidera iniciativas com impacto transversal/interequipes.",
          "Lidera frentes críticas e multifuncionais com escopo organizacional.",
        ],
      },
    ],
  },
  {
    id: "influencia",
    nome: "Influência",
    grupo: "comportamental",
    rubricaDoBloco: false,
    atributos: [
      {
        id: "influencia-decisoes",
        nome: "Influência em decisões estratégicas",
        rubrica: [
          "Impacto restrito à própria tarefa.",
          "Contribui para decisões do time/squad.",
          "Influência recorrente em decisões da área.",
          "Influência técnica/estratégica em múltiplas áreas.",
          "Define diretrizes e influencia decisões estratégicas da empresa.",
        ],
      },
      {
        id: "agente-mudanca",
        nome: "Agente de mudança",
        rubrica: [
          "Pede que outros façam mudanças; melhorias pontuais sob orientação.",
          "Propõe melhorias mediante alinhamento prévio.",
          "Conduz mudanças relevantes na área com certa autonomia.",
          "Inicia mudanças com impacto em mais de uma área.",
          "Conduz mudanças estratégicas com autonomia total.",
        ],
      },
    ],
  },
];

export interface AtributoComBloco extends Atributo {
  bloco: Bloco;
  /** Posição do atributo no instrumento (para ordenação estável). */
  ordem: number;
}

export const ATRIBUTOS: AtributoComBloco[] = BLOCOS.flatMap((bloco) => bloco.atributos).map(
  (a, ordem) => ({ ...a, bloco: BLOCOS.find((b) => b.atributos.includes(a))!, ordem }),
);

export const ATRIBUTO_POR_ID: Record<string, AtributoComBloco> = Object.fromEntries(
  ATRIBUTOS.map((a) => [a.id, a]),
);

export const TOTAL_ATRIBUTOS = ATRIBUTOS.length;

// ---------------------------------------------------------------------------
// Textos de orientação (abas Leia-me e Detalhamento)
// ---------------------------------------------------------------------------

export const REGRA_DE_OURO =
  "Pontue pela CAPACIDADE (você sabe/consegue fazer), não pela frequência com que aplica. Se o padrão já vem pronto, se é decisão de outro, ou se você ainda não teve chance de demonstrar: isso NÃO é nota baixa — marque SO (sem oportunidade).";

export const COMO_PREENCHER = [
  "Autoavaliação: cada pessoa pontua a si mesma (1–5 ou SO), com honestidade.",
  "Avaliação do gestor: o gestor pontua cada pessoa (1–5 ou SO). É ela que alimenta o diagnóstico de gaps.",
  "Consolidado (gaps) e Calibração (auto × gestor) se calculam sozinhos. Não precisa editar.",
  "As metas por senioridade existem e alimentam o diagnóstico, mas ficam fora da sua visão ao preencher — assim sua nota reflete a realidade, não o que “se espera”.",
];

export const LEITURA_DO_GAP = [
  "Negativo = abaixo do alvo do nível → foco de fechamento (prioridade).",
  "Perto de zero num júnior = no alvo, mas cedo de carreira → foco de progressão.",
  "SO (sem oportunidade) NÃO vira gap de treinamento → vira sinal de exposição/stretch. O Consolidado conta quantos SO cada atributo recebeu.",
];

export const PRIORIDADE_PDI =
  "A fase da pessoa não muda a nota — muda a ordem do plano. No início de carreira, gaps de atitude/autonomia entram antes de gaps técnicos de mesmo tamanho. Atitude é base em qualquer senioridade.";

export const PRINCIPIOS: { titulo: string; texto: string }[] = [
  {
    titulo: "Pontue por capacidade, não por aplicação",
    texto:
      "Muitas competências não aparecem no dia a dia porque o padrão já vem definido, porque a decisão é de outra pessoa, ou porque simplesmente não houve oportunidade. Nada disso significa falta de competência. Avalie o que a pessoa é CAPAZ de fazer, não a frequência com que aplica. Se não houve oportunidade de demonstrar, marque SO em vez de uma nota baixa.",
  },
  {
    titulo: "O que é SO (sem oportunidade)",
    texto:
      "SO é uma marcação, não uma nota. Não conta como gap e não gera treinamento. Ela indica que a competência ainda não teve espaço para ser demonstrada. Quando vários SO aparecem no mesmo atributo, o sinal é de falta de oportunidade ou de limitação da plataforma — não de deficiência das pessoas. O diagnóstico conta quantos SO cada atributo recebeu.",
  },
  {
    titulo: "Por que a autoavaliação importa",
    texto:
      "A pessoa se avalia e o gestor também. A diferença entre as duas visões (Calibração) é informação valiosa: quando a autoavaliação está muito acima da do gestor, vale uma conversa de calibração antes de montar o plano; quando está muito abaixo, o foco provavelmente é confiança e autonomia, não treinamento; quando as duas estão próximas, o plano tende a ser bem aceito. Por isso a autoavaliação deve ser honesta — ela não é formalidade.",
  },
  {
    titulo: "Capacidade de se auto-desbloquear é uma competência avaliada",
    texto:
      "Mede a persistência e o saber onde buscar (documentação, busca na internet, um par, ferramentas de IA) antes de escalar um bloqueio. Está no grupo comportamental, junto de Autonomia, porque é uma disposição que existe independentemente de IA — as ferramentas são apenas um dos caminhos para se desbloquear.",
  },
  {
    titulo: "Eval de modelos e agentes",
    texto:
      "É a avaliação sistemática da saída de um modelo ou agente de IA: montar um conjunto de casos e critérios, medir a qualidade e detectar quando um ajuste de prompt ou de modelo piora o resultado. É diferente de teste de software tradicional (determinístico), por isso fica no bloco de IA & Agentes e não em Qualidade & Testes.",
  },
  {
    titulo: "Não há nota negativa nem punição por prática inadequada",
    texto:
      "A escala de 1 a 5 mede evolução de capacidade. O nível 1 é o começo legítimo do aprendizado, não um erro — ninguém começa fazendo tudo do jeito ideal. Práticas inegociáveis (por exemplo: usar infraestrutura como código, nunca deixar segredo no código, revisar saída de IA antes de produção) não são controladas por esta avaliação; elas são garantidas por mecanismos de engenharia (verificações automáticas no CI e no critério de pronto) fora deste instrumento.",
  },
  {
    titulo: "A fase de carreira influencia o plano, não a nota",
    texto:
      "Todos são avaliados pela mesma régua. O que muda com a senioridade é a ordem de prioridade do plano de desenvolvimento: no início de carreira, lacunas de atitude e autonomia são endereçadas antes de lacunas técnicas de igual tamanho. Atitude é base em qualquer nível.",
  },
  {
    titulo: "As metas por senioridade ficam fora da visão de quem preenche",
    texto:
      "Existe uma meta esperada por cargo para cada competência, usada apenas para calcular o gap no diagnóstico. Ela é mantida fora da tela de preenchimento de propósito: ver a meta antes de se avaliar ancoraria a resposta (a tendência seria marcar o valor “esperado” em vez do real).",
  },
];

export const HISTORICO_VERSOES: { versao: string; notas: string }[] = [
  {
    versao: "v6 · out/2026",
    notas:
      "Documentação reescrita para ser autoexplicativa; metas por senioridade retiradas da visão de quem preenche para não ancorar a resposta.",
  },
  {
    versao: "v5",
    notas:
      "Bloco de IA & Agentes; atributo “Capacidade de se auto-desbloquear”; “Eval” como atributo próprio; aba de Calibração; marcador SO; descritores reescritos no tom de capacidade; nível 1 de Infra ajustado.",
  },
  { versao: "v4", notas: "Base inicial do modelo de competências." },
];
