# ctx — Codebase Map & Context Compressor for AI Coding Agents

**Turns a TypeScript / JavaScript codebase into a compact dependency map, so AI assistants and developers can understand an unfamiliar project in a few hundred tokens instead of tens of thousands, and see what a change will break before making it.**

[![npm version](https://img.shields.io/npm/v/@theprithwisingh/ctx)](https://www.npmjs.com/package/@theprithwisingh/ctx) [![license: MIT](https://img.shields.io/badge/license-MIT-blue)](#license)

<!-- 🎥 Demo: add a GIF of `ctx scan` and `ctx impact` at docs/demo.gif, then remove the comment markers:
![ctx impact demo](./docs/demo.gif) -->

## Why it's useful

- **Smaller, sharper AI context.** Instead of pasting whole files, `ctx` gives an AI assistant the typed signatures, API routes, data models and module connections, without function bodies.
- **Know the blast radius before you change code.** `ctx impact <file>` lists every file that depends on it, grouped by distance, so a bug fix doesn't quietly break something three layers away.
- **Fast on big projects.** Re-scans only parse files that changed, and switching git branches doesn't leave stale entries behind.
- **Safe by default.** `.env` files, keys and certificates are never read into the output.

Built for jumping into unfamiliar codebases: map the architecture first, then fix or extend it with confidence.

## Install from npm

```bash
npm install -g @theprithwisingh/ctx

cd your-project
ctx init                              # create .ctx config
ctx scan                              # build the graph and project.ctx
ctx impact src/auth/auth.service.ts   # what depends on this file?
ctx read payments                     # compact context for one feature
```

Or run it once without installing: `npx @theprithwisingh/ctx scan`

---

## Technical overview

> **High-Performance AST-Driven Semantic Dependency Graph & Context Compressor for AI Coding Assistants**

`project-ctx-engine` (`.ctx`) scans software repositories, extracts rich AST structures (TypeScript/JavaScript/Prisma), builds multi-layered directed dependency graphs, performs blast-radius impact analysis, and serializes the codebase into an ultra-compact semantic representation.

---

## Key Features

- **High-Density Context Compression**: Strips procedural function bodies while preserving 100% typed signatures, interfaces, docstrings, API routes, and dataflows (saving **30%–90%** of prompt tokens).
- **Multi-Tier Dependency Graph**: Automatically classifies architectural layers (`[CONTROLLER]`, `[SERVICE]`, `[REPOSITORY]`, `[JOB]`, `[CLIENT]`, `[MODEL]`).
- **Downstream Blast-Radius Impact Analysis (`ctx impact <file>`)**: Computes exact affected files grouped by hop distance and propagation call chains with Precision & Recall validation.
- **Fast Incremental Caching (`ctx scan`)**: SHA-256 manifest caching re-scans only modified files (**15x–20x faster** on hot updates) with Git branch switch protection (0 stale ghost nodes).
- **Subsystem Retrieval (`ctx read <module>`)**: Provides targeted context slices for specific features (e.g. `ctx read payments` returns ~300 tokens instead of 30k+ raw tokens).
- **Semantic Code Explanation (`ctx explain <file>`)**: Deep-dive breakdown of a file's role, dependencies, dependents, and routes.
- **Graph Verification & Benchmark Suite (`ctx verify`, `ctx benchmark`)**: Automated ground-truth integrity checks and precision/recall evaluation.

---

## Installation & Setup

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run Automated Test Suite (44 tests across 24 test suites)
npm test

# Run Benchmark
npm run benchmark
```

---

## CLI Usage

```bash
# Initialize .ctx in project
ctx init

# Scan codebase and generate project.ctx
ctx scan

# Visualize dependency graph hierarchy
ctx graph

# Downstream impact analysis
ctx impact src/auth/auth.service.ts

# Verify graph against ground truth
ctx verify

# Targeted subsystem context retrieval for AI
ctx read payments

# Semantic file explanation
ctx explain src/auth/auth.service.ts

# Run automated compression and correctness benchmark
ctx benchmark
```

---

## Architecture & Benchmark Evidence

```text
============================================================
                .ctx VALIDATION SCORECARD
============================================================
Parser Integrity:           ✔ PASS (100% on TS, ESM, CJS, Re-exports, Aliases)
Graph Construction:         ✔ PASS (100% Topology Match, 0 False Positives)
Round-Trip Serialization:   ✔ PASS (100% Lossless Graph Reconstruction)
Determinism:                ✔ PASS (Byte-for-byte identical SHA-256 hashes)
Incremental Updates:        ✔ PASS (14.3x – 21.2x Speedup on Hot Updates)
Git Safety & Stale Purging: ✔ PASS (0 Ghost Nodes on branch switch / moves)
Security & Secrets Filter:  ✔ PASS (.env, *.key, credentials never leaked)
CLI Suite & Verification:   ✔ PASS (init, scan, graph, impact, verify, read, explain)
Retrieval Quality:          ✔ PASS (100% Recall on targeted subsystem slices)
AI Context Reduction:       ✔ PASS (65% – 90% token reduction on task context)
============================================================
```

---

## License

MIT


## About the developer

Built by **Prithwi Singh**, a full-stack developer working with TypeScript, Node.js, Next.js and AI tooling.
I build MVPs, AI-powered SaaS features and API integrations, and I'm comfortable taking over existing codebases.

✉️ theprithwisingh@gmail.com <!-- · 💼 Hire me on Upwork: [your Upwork profile link] -->
