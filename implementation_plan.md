# Token-Reducer (`ctx`) - Architecture, Test-Bed & Benchmark Implementation Plan

This plan establishes the architecture and rigorous testing pipeline for **`token-reducer`** (`ctx`), an AI context-reduction and codebase graph engine designed to drastically cut token consumption while boosting AI comprehension and task accuracy.

---

## User Review Required

> [!IMPORTANT]
> **Key Architecture Decisions**:
> 1. **Parser Engine**: Using `@babel/parser` & `@babel/traverse` with TypeScript plugins for sub-millisecond AST extraction, combined with a dedicated lightweight Prisma schema parser.
> 2. **Token Metric Standards**: Using `js-tiktoken` (cl100k_base / o200k_base) to measure exact token counts (Full repo vs `.ctx` context), calculating true Compression Ratio and Information Density.
> 3. **Execution Order**: Following the user's strict testing order:
>    1. Parser correctness
>    2. Graph correctness (Expected vs Actual topology)
>    3. `.ctx` serialization & compression ratio
>    4. Incremental update & Cache invalidation (Git branch/rename/delete safety)
>    5. Retrieval & Impact analysis (Precision / Recall verification)
>    6. Golden Question Benchmark & Metrics Reporting

---

## System Architecture

```text
token-reducer/
├── src/
│   ├── parser/               # AST parsing for TS/JS, imports/exports, Prisma, API routes
│   │   ├── ts-parser.ts
│   │   ├── prisma-parser.ts
│   │   └── types.ts
│   ├── graph/                # Dependency Graph & Topology Engine
│   │   ├── dependency-graph.ts
│   │   ├── impact-analyzer.ts
│   │   └── layer-detector.ts
│   ├── ctx/                  # .ctx serialization, token metrics, compact signature generator
│   │   ├── serializer.ts
│   │   ├── token-counter.ts
│   │   └── format.ts
│   ├── cache/                # Fast hashing & incremental scan engine
│   │   ├── file-cache.ts
│   │   └── incremental.ts
│   ├── benchmark/            # Golden questions & automated benchmark evaluator
│   │   ├── golden-questions.ts
│   │   ├── metrics.ts
│   │   └── runner.ts
│   └── cli/                  # CLI Commands (ctx init, scan, graph, impact, benchmark)
│       ├── index.ts
│       └── commands/
│           ├── init.ts
│           ├── scan.ts
│           ├── graph.ts
│           ├── impact.ts
│           └── benchmark.ts
├── test-project/             # Controlled medium-complexity TS test project
│   ├── src/
│   │   ├── auth/ (controller, service, repository)
│   │   ├── users/ (controller, service, repository)
│   │   ├── payments/ (controller, service, stripe)
│   │   └── jobs/ (payment-webhook.job)
│   ├── prisma/schema.prisma
│   └── package.json
├── tests/                    # Complete Automated Test Suite
│   ├── parser/
│   ├── graph/
│   ├── ctx/
│   ├── retrieval/
│   ├── incremental/
│   └── integration/
├── package.json
└── tsconfig.json
```

---

## Proposed Changes

### 1. Build System & Core Dependencies
#### [NEW] [package.json](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/package.json)
- Setup TypeScript, `commander` (CLI), `@babel/parser`, `@babel/traverse`, `js-tiktoken`, `chalk`, `vitest` for fast unit & integration tests, `picomatch` for glob handling.
#### [NEW] [tsconfig.json](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/tsconfig.json)

---

### 2. Controlled Test Project (`test-project/`)
Build the medium-complexity TypeScript repository with deterministic relationships:
- `API Layer` -> `Controller` -> `Service` -> `Repository` -> `Prisma Model`
- `Stripe Webhook Job` -> `PaymentService` -> `UserService` -> `UserRepository` -> `User Model`

#### [NEW] [test-project/src/auth/auth.repository.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/auth/auth.repository.ts)
#### [NEW] [test-project/src/auth/auth.service.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/auth/auth.service.ts)
#### [NEW] [test-project/src/auth/auth.controller.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/auth/auth.controller.ts)
#### [NEW] [test-project/src/users/user.repository.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/users/user.repository.ts)
#### [NEW] [test-project/src/users/user.service.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/users/user.service.ts)
#### [NEW] [test-project/src/users/user.controller.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/users/user.controller.ts)
#### [NEW] [test-project/src/payments/stripe.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/payments/stripe.ts)
#### [NEW] [test-project/src/payments/payment.service.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/payments/payment.service.ts)
#### [NEW] [test-project/src/payments/payment.controller.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/payments/payment.controller.ts)
#### [NEW] [test-project/src/jobs/payment-webhook.job.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/src/jobs/payment-webhook.job.ts)
#### [NEW] [test-project/prisma/schema.prisma](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/prisma/schema.prisma)
#### [NEW] [test-project/package.json](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/test-project/package.json)

---

### 3. Parser & Graph Engine (`src/parser/` & `src/graph/`)
- Extract file-level and symbol-level nodes.
- Resolve relative and alias imports (`./user.service`, `@/auth/...`).
- Detect method calls, constructor injections, layer semantics (Controller -> Service -> Repo -> DB).
- Prisma schema parsing: Model definitions, fields, relations.
- `DependencyGraph` with forward edges (dependencies) and reverse edges (dependents/impact).
- `ImpactAnalyzer` calculating exact downstream blast radius with Precision & Recall evaluation against ground truth.

---

### 4. `.ctx` Context Serializer & Tokenizer (`src/ctx/`)
- Creates structured, hyper-dense context:
  1. **Architecture Topology Map**: Layered graph with direction arrows.
  2. **API & Event Catalog**: Routes, methods, handlers, data models affected.
  3. **Symbol Signatures & Public Interfaces**: Strips method bodies, keeps typed signatures and doc comments.
  4. **Dataflow Traces**: E.g. `PaymentWebhookJob -> PaymentService.handleWebhook -> UserService.updateSubscription -> Prisma.User`.
- Token Counter using BPE tokenizer to accurately calculate:
  - Raw Repo Tokens
  - `.ctx` Compact Tokens
  - Compression Ratio (e.g. 15x–25x)
  - Information Density Score

---

### 5. Incremental Scan & Git Safety (`src/cache/`)
- Hash manifest (`.ctx/manifest.json`).
- Fast diff detection on `ctx update` / `ctx scan`.
- Handles file renaming, removal, and git branch switching (no stale ghost nodes).

---

### 6. CLI & Benchmark Engine (`src/cli/` & `src/benchmark/`)
- Commands: `ctx init`, `ctx scan`, `ctx graph`, `ctx impact <file>`, `ctx benchmark`.
- `ctx benchmark`:
  - Scans repository
  - Computes Graph Nodes/Edges count
  - Calculates Full Repo Tokens vs `.ctx` Tokens and Compression Ratio
  - Runs Ground-Truth Precision & Recall test on Impact Analysis
  - Evaluates Golden Questions suite with exact source verification
  - Measures Full Scan time vs Incremental Update time

---

### 7. Automated Test Suite (`tests/`)
- `tests/parser/parser.test.ts`: Verifies imports, exports, functions, classes, Prisma models.
- `tests/graph/graph.test.ts`: Graph topology verification (Expected graph vs Actual graph equality).
- `tests/ctx/serializer.test.ts`: Compactness, format validity, token reduction ratio test.
- `tests/retrieval/impact.test.ts`: Precision & Recall testing on `auth.service.ts`, `user.repository.ts`, etc.
- `tests/incremental/incremental.test.ts`: Cache invalidation, file rename, file delete, stale node elimination.
- `tests/benchmark/benchmark.test.ts`: End-to-end benchmark execution.

---

## Verification Plan

### Automated Tests
- Run `npm test` (vitest) to execute all unit, graph, serializer, and impact tests.
- Run `npm run benchmark` to verify `ctx benchmark` on `test-project/`.

### Manual / Integration Verification
- Execute `ctx init`, `ctx scan`, `ctx graph`, `ctx impact src/auth/auth.service.ts` directly on `test-project/` and inspect CLI output formatting and visual graph.
