# Autoavaliação KYP — plataforma

Plataforma web para o **Instrumento de Avaliação de Competências KYP (v7 · out/2026)**: autoavaliação, avaliação do gestor, calibração (auto × gestor) e consolidado de gaps com prioridade de PDI.

## Como rodar

Requisitos: Node.js 20.9 ou mais recente.

```bash
npm install
npm run seed        # cria o banco, os cargos com metas de exemplo, o primeiro ciclo e o admin
npm run dev         # http://localhost:3000
```

O `seed` mostra a senha do admin (`admin@kyp.local`) uma única vez. Para definir a senha você mesmo, use `ADMIN_PASSWORD=... npm run seed` (veja `.env.example`).

Para explorar com dados fictícios, use `npm run seed:demo`. Ele cria um gestor e três colaboradores com avaliações preenchidas, todos com a senha `demo1234`: `gestor@kyp.local`, `ana@kyp.local`, `bruno@kyp.local` e `carla@kyp.local`.

Em produção: `npm run build && npm start`. O banco é um arquivo SQLite em `./data/kyp.db` (configurável por `DATABASE_PATH`). Faça backup desse arquivo.

## Papéis

| Papel | O que faz |
|---|---|
| Colaborador | Preenche a própria autoavaliação. Não vê metas nem a avaliação do gestor. |
| Gestor | Também faz a própria autoavaliação; avalia as pessoas que têm ele como gestor e vê a Calibração e o Consolidado delas. |
| Admin | Tudo o que o gestor faz, para todas as pessoas, e ainda cadastra pessoas, cargos, metas e ciclos. |

## Telas

- **Como preencher**: os textos das abas Leia-me e Detalhamento, a escala e o histórico de versões.
- **Minha autoavaliação**: notas de 1 a 5 ou SO por atributo, com o descritor da rubrica de cada nível. Salva a cada clique. Aceita importar o CSV da planilha (aba Autoavaliação, `Bloco;Atributo;Nota`, em UTF-8 ou Windows-1252). Ao concluir, a avaliação fica travada até ser reaberta.
- **Equipe → Avaliar**: a avaliação do gestor. Não mostra a autoavaliação nem a meta, para não ancorar a nota.
- **Calibração**: auto − gestor por atributo. A leitura sai da diferença média: acima de +0,5 pede conversa de calibração; abaixo de −0,5 indica foco em confiança e autonomia; entre os dois, visões próximas. Divergência forte = 2 níveis ou mais.
- **Consolidado de gaps**: gap = nota do gestor − meta do cargo.
  - Por pessoa, as prioridades seguem a ordem do PDI: o gap mais negativo primeiro; em início de carreira, gaps comportamentais vêm antes dos técnicos de mesmo tamanho.
  - SO não vira gap: entra em “exposição/stretch” e é contado por atributo.
  - Gap zero em início de carreira vira “foco de progressão”.
- **Admin**: pessoas (cargo e gestor de cada uma), metas por cargo (grade atributo × cargo), cargos (com a marcação “início de carreira”) e ciclos (só o ciclo ativo aceita respostas; os encerrados ficam para consulta).

> As metas que o `seed` cria são **exemplos** genéricos. Ajuste-as em *Admin → Metas por cargo* antes de usar o diagnóstico.

## Estrutura

```
src/lib/instrumento.ts   conteúdo do instrumento: blocos, atributos, rubricas e textos
src/lib/analise.ts       cálculos puros: calibração, gaps, ordem do PDI, consolidado
src/lib/importacao.ts    leitura do CSV da planilha
src/lib/db.ts            SQLite (better-sqlite3) e esquema
src/lib/auth.ts          sessão em cookie httpOnly; senhas com scrypt
src/app/actions/         server actions (todas conferem sessão e permissão)
src/app/(app)/           páginas autenticadas
scripts/seed.ts          carga inicial
```

O conteúdo do instrumento fica versionado no código. Ao lançar uma nova versão, edite `src/lib/instrumento.ts`. Os **ids** dos atributos ficam gravados no banco: não os renomeie sem migrar os dados.

## Testes

```bash
npm test     # cálculos e importação de CSV
npm run lint # checagem de tipos
```
