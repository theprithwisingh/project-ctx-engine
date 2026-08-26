import path from 'path';
import fs from 'fs';
import { IncrementalScanner } from '../cache/incremental.js';
import { ImpactAnalyzer } from '../graph/impact-analyzer.js';
import {
  TEST_PROJECT_GOLDEN_QUESTIONS,
  TEST_PROJECT_EXPECTED_EDGES,
  TEST_PROJECT_EXPECTED_IMPACTS,
} from './golden-questions.js';
import { BenchmarkReport, formatBenchmarkReport } from './metrics.js';

export async function runBenchmark(projectDir: string): Promise<BenchmarkReport> {
  const resolvedDir = path.resolve(projectDir);
  const projectName = path.basename(resolvedDir);

  // 1. Cold Full Scan
  const scanner = new IncrementalScanner(resolvedDir);
  const fullScanResult = scanner.scan(true);
  const fullScanTimeMs = fullScanResult.durationMs;

  const graph = fullScanResult.graph;
  const context = fullScanResult.context;
  const impactAnalyzer = new ImpactAnalyzer(graph);

  // 2. Measure Graph Topology Correctness
  let graphMatchRate = 1.0;
  if (projectName === 'test-project') {
    const comparison = graph.compareWithExpected(TEST_PROJECT_EXPECTED_EDGES);
    graphMatchRate = comparison.expectedTotal > 0 ? comparison.matched / comparison.expectedTotal : 1.0;
  }

  // 3. Measure Impact Precision & Recall
  let totalPrecision = 0;
  let totalRecall = 0;
  let totalF1 = 0;
  let impactTestCount = 0;

  if (projectName === 'test-project') {
    for (const [targetFile, expectedAffected] of Object.entries(TEST_PROJECT_EXPECTED_IMPACTS)) {
      const evalResult = impactAnalyzer.evaluateImpact(targetFile, expectedAffected);
      totalPrecision += evalResult.precision;
      totalRecall += evalResult.recall;
      totalF1 += evalResult.f1Score;
      impactTestCount++;
    }
  }

  const avgPrecision = impactTestCount > 0 ? totalPrecision / impactTestCount : 1.0;
  const avgRecall = impactTestCount > 0 ? totalRecall / impactTestCount : 1.0;
  const avgF1 = impactTestCount > 0 ? totalF1 / impactTestCount : 1.0;

  // 4. Evaluate Golden Questions against generated .ctx context
  let archCorrect = 0;
  let depCorrect = 0;
  let totalArch = 0;
  let totalDep = 0;

  for (const gq of TEST_PROJECT_GOLDEN_QUESTIONS) {
    if (gq.category === 'architecture' || gq.category === 'entrypoint' || gq.category === 'schema') {
      totalArch++;
      // Verify if all relevant modules and keywords are in .ctx
      const hasAllModules = gq.relevantModules.every(m => context.content.includes(m) || context.content.includes(path.basename(m)));
      if (hasAllModules) archCorrect++;
    } else {
      totalDep++;
      const hasAllModules = gq.relevantModules.every(m => context.content.includes(m) || context.content.includes(path.basename(m)));
      if (hasAllModules) depCorrect++;
    }
  }

  const architectureAccuracy = totalArch > 0 ? archCorrect / totalArch : 1.0;
  const dependencyAccuracy = totalDep > 0 ? depCorrect / totalDep : 1.0;

  // 5. Hot Incremental Update Scan
  const incScanResult = scanner.scan(false);
  const incrementalScanTimeMs = incScanResult.durationMs;

  const ctxFilePath = path.join(resolvedDir, 'project.ctx');
  const ctxSizeBytes = fs.existsSync(ctxFilePath) ? fs.statSync(ctxFilePath).size : Buffer.byteLength(context.content);

  const report: BenchmarkReport = {
    projectName,
    filesCount: fullScanResult.scannedFilesCount,
    graphNodesCount: graph.nodes.size,
    graphEdgesCount: graph.edges.length,
    ctxSizeBytes,
    rawRepoTokens: context.rawTokens,
    ctxTokens: context.ctxTokens,
    compressionRatio: context.compressionRatio,
    percentageSaved: context.percentageSaved,
    graphMatchRate,
    architectureAccuracy,
    dependencyAccuracy,
    impactPrecision: avgPrecision,
    impactRecall: avgRecall,
    impactF1: avgF1,
    fullScanTimeMs,
    incrementalScanTimeMs,
  };

  return report;
}
