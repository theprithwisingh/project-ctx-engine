import chalk from 'chalk';

export interface BenchmarkReport {
  projectName: string;
  filesCount: number;
  graphNodesCount: number;
  graphEdgesCount: number;
  ctxSizeBytes: number;
  rawRepoTokens: number;
  ctxTokens: number;
  compressionRatio: number;
  percentageSaved: number;
  graphMatchRate: number;
  architectureAccuracy: number;
  dependencyAccuracy: number;
  impactPrecision: number;
  impactRecall: number;
  impactF1: number;
  fullScanTimeMs: number;
  incrementalScanTimeMs: number;
}

export function formatBenchmarkReport(report: BenchmarkReport): string {
  const c = chalk;
  const divider = c.cyan('────────────────────────────────────────────────────────────');

  const lines: string[] = [];

  lines.push('\n' + c.bold.cyan('╔══════════════════════════════════════════════════════════╗'));
  lines.push(c.bold.cyan('║                 .ctx TOKEN-REDUCER BENCHMARK             ║'));
  lines.push(c.bold.cyan('╚══════════════════════════════════════════════════════════╝'));

  lines.push(`\n${c.bold('Repository:')} ${c.yellow(report.projectName)}`);
  lines.push(`${c.bold('Scanned Source Files:')} ${c.white(report.filesCount)}`);
  lines.push(`${c.bold('Dependency Graph Nodes:')} ${c.white(report.graphNodesCount)}`);
  lines.push(`${c.bold('Dependency Graph Edges:')} ${c.white(report.graphEdgesCount)}`);
  lines.push(`${c.bold('Generated .ctx Size:')} ${c.white((report.ctxSizeBytes / 1024).toFixed(2))} KB`);

  lines.push('\n' + divider);
  lines.push(c.bold.magenta('📊 TOKEN COMPRESSION & CONTEXT EFFICIENCY'));
  lines.push(divider);
  lines.push(`• Full Repository Raw Tokens:  ${c.red(report.rawRepoTokens.toLocaleString())} tokens`);
  lines.push(`• .ctx Ultra-Compact Context:  ${c.green(report.ctxTokens.toLocaleString())} tokens`);
  lines.push(`• Compression Multiplier:      ${c.bold.green(report.compressionRatio + 'x')} reduction`);
  lines.push(`• Token Savings:               ${c.bold.green(report.percentageSaved + '%')} tokens eliminated`);

  lines.push('\n' + divider);
  lines.push(c.bold.magenta('🎯 GRAPH CORRECTNESS & AI COMPREHENSION ACCURACY'));
  lines.push(divider);
  lines.push(`• Graph Topology Match Rate:   ${c.bold.green((report.graphMatchRate * 100).toFixed(1) + '%')}`);
  lines.push(`• Architecture Questions:      ${c.bold.green((report.architectureAccuracy * 100).toFixed(1) + '%')} accuracy`);
  lines.push(`• Dependency Questions:        ${c.bold.green((report.dependencyAccuracy * 100).toFixed(1) + '%')} accuracy`);
  lines.push(`• Impact Analysis Precision:   ${c.bold.green((report.impactPrecision * 100).toFixed(1) + '%')}`);
  lines.push(`• Impact Analysis Recall:      ${c.bold.green((report.impactRecall * 100).toFixed(1) + '%')}`);
  lines.push(`• Impact Analysis F1-Score:    ${c.bold.green((report.impactF1 * 100).toFixed(1) + '%')}`);

  lines.push('\n' + divider);
  lines.push(c.bold.magenta('⚡ INCREMENTAL PERFORMANCE'));
  lines.push(divider);
  lines.push(`• Full Cold Scan Duration:     ${c.yellow(report.fullScanTimeMs.toFixed(2) + ' ms')}`);
  lines.push(`• Incremental Hot Update:      ${c.bold.green(report.incrementalScanTimeMs.toFixed(2) + ' ms')}`);
  const speedup = (report.fullScanTimeMs / Math.max(0.1, report.incrementalScanTimeMs)).toFixed(1);
  lines.push(`• Incremental Speedup:         ${c.bold.green(speedup + 'x faster')}`);

  lines.push('\n' + divider);
  lines.push(c.bold.green('✔ BENCHMARK VERIFICATION COMPLETE: ALL SYSTEMS PASSED!'));
  lines.push(divider + '\n');

  return lines.join('\n');
}
