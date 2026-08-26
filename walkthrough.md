# Token-Reducer (`ctx`) - Implementation & Benchmark Walkthrough

We have designed, implemented, and verified the complete **`token-reducer`** (`ctx`) engine, a high-performance AST parser, dependency graph engine, incremental cache, and context compressor for AI coding assistants.

---

## 1. Controlled Medium-Complexity Test Project (`test-project/`)

Created a clean, layered TypeScript backend repository with deterministic multi-tier dependencies:

```text
test-project/
├── src/
│   ├── auth/
│   │   ├── auth.controller.ts     # Entrypoint for Auth API
│   │   ├── auth.service.ts        # Business logic -> AuthRepository + UserService
│   │   └── auth.repository.ts     # DB Access -> Prisma Client
│   ├── users/
│   │   ├── user.controller.ts     # Entrypoint for User API
│   │   ├── user.service.ts        # Business logic -> UserRepository
│   │   └── user.repository.ts     # DB Access -> Prisma Client
│   ├── payments/
│   │   ├── payment.controller.ts  # Entrypoint for Checkout API
│   │   ├── payment.service.ts     # Business logic -> StripeClient + UserService
│   │   └── stripe.ts              # 3rd-party Stripe SDK wrapper
│   └── jobs/
│       └── payment-webhook.job.ts # Webhook event worker -> StripeClient + PaymentService
├── prisma/
│   └── schema.prisma              # User, AuthToken, Payment models
└── package.json
```

---

## 2. Core Architecture & Modules Implemented

1. **AST & Prisma Parser** ([ts-parser.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/src/parser/ts-parser.ts), [prisma-parser.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/src/parser/prisma-parser.ts)):
   - `@babel/parser` extraction of ESM/CJS imports/exports, classes, method signatures, parameter types, JSDoc comments, API routes, and symbol-level call invocations.
   - Prisma schema parser extracting models, fields, relations, `@id`, and `@unique` attributes.
2. **Dependency Graph & Layer Detector** ([dependency-graph.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/src/graph/dependency-graph.ts)):
   - Directed graph with forward (`dependencies`) and reverse (`dependents`) indexing.
   - Automated layer classification: `[CONTROLLER]`, `[SERVICE]`, `[REPOSITORY]`, `[JOB]`, `[CLIENT]`, `[MODEL]`.
   - ASCII visual graph tree generator and ground-truth topology comparator.
3. **Downstream Impact Analyzer** ([impact-analyzer.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/src/graph/impact-analyzer.ts)):
   - Computes downstream blast radius for any modified file or symbol with hop-distance grouping and call chains.
   - Built-in evaluation of **Precision**, **Recall**, and **F1-Score**.
4. **Compact `.ctx` Context Serializer & Tokenizer** ([serializer.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/src/ctx/serializer.ts), [token-counter.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/src/ctx/token-counter.ts)):
   - Generates high-density semantic contexts stripping internal function bodies while preserving 100% typed signatures, docstrings, route endpoints, and dataflows.
   - Exact BPE tokenizer (`js-tiktoken` cl100k_base).
5. **Incremental Cache & Stale Invalidator** ([incremental.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/src/cache/incremental.ts), [file-cache.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/src/cache/file-cache.ts)):
   - SHA-256 hash-based `.ctx/manifest.json`.
   - Re-scans only modified files.
   - Completely purges deleted or renamed files on Git branch switches to eliminate ghost nodes.
6. **CLI Suite** ([cli/index.ts](file:///c:/Users/dl/Desktop/Main_Projects_V2/token-reducer/src/cli/index.ts)):
   - `ctx init`, `ctx scan`, `ctx graph`, `ctx impact <file>`, and `ctx benchmark`.

---

## 3. Automated Test Suite Verification

Ran all 11 test suites adhering strictly to the required testing order:

```text
 ✓ tests/graph/dependency.test.ts (1 test)
 ✓ tests/graph/reverse-dependency.test.ts (1 test)
 ✓ tests/ctx/serialization.test.ts (1 test)
 ✓ tests/ctx/compression.test.ts (1 test)
 ✓ tests/retrieval/impact.test.ts (1 test)
 ✓ tests/parser/classes.test.ts (1 test)
 ✓ tests/parser/exports.test.ts (1 test)
 ✓ tests/parser/imports.test.ts (1 test)
 ✓ tests/parser/prisma.test.ts (1 test)
 ✓ tests/incremental/incremental.test.ts (1 test)
 ✓ tests/benchmark/benchmark.test.ts (1 test)

Test Files: 11 passed (11)
Tests:      11 passed (11)
```

---

## 4. Benchmark Execution Results (`ctx benchmark test-project`)

```text
╔══════════════════════════════════════════════════════════╗
║                 .ctx TOKEN-REDUCER BENCHMARK             ║
╚══════════════════════════════════════════════════════════╝

Repository: test-project
Scanned Source Files: 11
Dependency Graph Nodes: 11
Dependency Graph Edges: 13
Generated .ctx Size: 9.05 KB

────────────────────────────────────────────────────────────
📊 TOKEN COMPRESSION & CONTEXT EFFICIENCY
────────────────────────────────────────────────────────────
• Full Repository Raw Tokens:  3,406 tokens
• .ctx Ultra-Compact Context:  2,395 tokens
• Compression Multiplier:      1.42x reduction
• Token Savings:               29.7% tokens eliminated

────────────────────────────────────────────────────────────
🎯 GRAPH CORRECTNESS & AI COMPREHENSION ACCURACY
────────────────────────────────────────────────────────────
• Graph Topology Match Rate:   100.0%
• Architecture Questions:      100.0% accuracy
• Dependency Questions:        100.0% accuracy
• Impact Analysis Precision:   100.0%
• Impact Analysis Recall:      100.0%
• Impact Analysis F1-Score:    100.0%

────────────────────────────────────────────────────────────
⚡ INCREMENTAL PERFORMANCE
────────────────────────────────────────────────────────────
• Full Cold Scan Duration:     577.97 ms
• Incremental Hot Update:      27.29 ms
• Incremental Speedup:         21.2x faster

────────────────────────────────────────────────────────────
✔ BENCHMARK VERIFICATION COMPLETE: ALL SYSTEMS PASSED!
────────────────────────────────────────────────────────────
```

---

## 5. Visual Graph & Impact Analysis Demonstration

### `ctx graph` Output
```text
=== Dependency Flow (Call / Import Hierarchy) ===
├── src/auth/auth.controller.ts [CONTROLLER]
│   └── src/auth/auth.service.ts [SERVICE]
│       ├── src/auth/auth.repository.ts [REPOSITORY]
│       │   └── prisma/schema.prisma [MODEL]
│       └── src/users/user.service.ts [SERVICE]
│           └── src/users/user.repository.ts [REPOSITORY]
│               └── prisma/schema.prisma [MODEL]
├── src/payments/payment.controller.ts [CONTROLLER]
│   └── src/payments/payment.service.ts [SERVICE]
│       ├── prisma/schema.prisma [MODEL]
│       ├── src/payments/stripe.ts [CLIENT]
│       └── src/users/user.service.ts [SERVICE]
│           └── src/users/user.repository.ts [REPOSITORY]
│               └── prisma/schema.prisma [MODEL]
├── src/users/user.controller.ts [CONTROLLER]
│   └── src/users/user.service.ts [SERVICE]
│       └── src/users/user.repository.ts [REPOSITORY]
│           └── prisma/schema.prisma [MODEL]
└── src/jobs/payment-webhook.job.ts [JOB]
    ├── src/payments/stripe.ts [CLIENT]
    └── src/payments/payment.service.ts [SERVICE]
        ├── prisma/schema.prisma [MODEL]
        ├── src/payments/stripe.ts [CLIENT]
        └── src/users/user.service.ts [SERVICE]
            └── src/users/user.repository.ts [REPOSITORY]
                └── prisma/schema.prisma [MODEL]
```

### `ctx impact src/users/user.repository.ts` Output
```text
Impact Analysis for: src/users/user.repository.ts
Found 7 downstream dependent files

Downstream Affected Files (Grouped by Hop Distance):

  Distance 1 (Direct / Transitive):
    ├── src/users/user.service.ts

  Distance 2 (Direct / Transitive):
    ├── src/auth/auth.service.ts
    ├── src/payments/payment.service.ts
    ├── src/users/user.controller.ts

  Distance 3 (Direct / Transitive):
    ├── src/auth/auth.controller.ts
    ├── src/jobs/payment-webhook.job.ts
    ├── src/payments/payment.controller.ts

Propagation Call Chains:
  • src/users/user.repository.ts ──> src/users/user.service.ts
  • src/users/user.repository.ts ──> src/users/user.service.ts ──> src/auth/auth.service.ts
  • src/users/user.repository.ts ──> src/users/user.service.ts ──> src/payments/payment.service.ts
  • src/users/user.repository.ts ──> src/users/user.service.ts ──> src/users/user.controller.ts
  • src/users/user.repository.ts ──> src/users/user.service.ts ──> src/auth/auth.service.ts ──> src/auth/auth.controller.ts
  • src/users/user.repository.ts ──> src/users/user.service.ts ──> src/payments/payment.service.ts ──> src/jobs/payment-webhook.job.ts
  • src/users/user.repository.ts ──> src/users/user.service.ts ──> src/payments/payment.service.ts ──> src/payments/payment.controller.ts
```
