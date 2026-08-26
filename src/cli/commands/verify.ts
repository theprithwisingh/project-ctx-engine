import path from 'path';
import fs from 'fs';
import chalk from 'chalk';
import { IncrementalScanner } from '../../cache/incremental.js';

export interface VerificationReport {
  projectDir: string;
  expectedFilesCount?: number;
  detectedFilesCount: number;
  expectedEdgesCount?: number;
  detectedEdgesCount: number;
  missingEdges: { from: string; to: string }[];
  unexpectedEdges: { from: string; to: string }[];
  brokenReferences: string[];
  staleNodesCount: number;
  schemaStatus: 'VALID' | 'MISSING' | 'INVALID';
  isPassing: boolean;
}

export function runVerification(targetDir: string = '.'): VerificationReport {
  const projectRoot = path.resolve(targetDir);
  const scanner = new IncrementalScanner(projectRoot);
  const scanResult = scanner.scan(true);
  const graph = scanResult.graph;

  let expectedFilesCount: number | undefined;
  let expectedEdgesCount: number | undefined;
  let missingEdges: { from: string; to: string }[] = [];
  let unexpectedEdges: { from: string; to: string }[] = [];

  // Check for ground-truth.json
  const gtPath = path.join(projectRoot, 'ground-truth.json');
  if (fs.existsSync(gtPath)) {
    try {
      const gt = JSON.parse(fs.readFileSync(gtPath, 'utf8'));
      if (Array.isArray(gt.nodes)) {
        expectedFilesCount = gt.nodes.length;
      }
      if (Array.isArray(gt.edges)) {
        expectedEdgesCount = gt.edges.length;
        const comp = graph.compareWithExpected(gt.edges);
        missingEdges = comp.missingEdges;
        unexpectedEdges = comp.extraEdges;
      }
    } catch {}
  }

  // Check for broken references (nodes imported that don't exist in project)
  const brokenReferences: string[] = [];
  for (const node of graph.nodes.values()) {
    if (node.parsedFile) {
      for (const imp of node.parsedFile.imports) {
        if (imp.source.startsWith('.')) {
          const resolved = imp.resolvedPath;
          if (resolved && !graph.nodes.has(resolved)) {
            brokenReferences.push(`${node.id} -> ${imp.source} (unresolved)`);
          }
        }
      }
    }
  }

  let schemaStatus: 'VALID' | 'MISSING' | 'INVALID' = 'MISSING';
  if (graph.prismaSchema) {
    schemaStatus = graph.prismaSchema.models.length > 0 ? 'VALID' : 'INVALID';
  }

  const isPassing =
    missingEdges.length === 0 &&
    unexpectedEdges.length === 0 &&
    brokenReferences.length === 0 &&
    (expectedFilesCount === undefined || expectedFilesCount === scanResult.scannedFilesCount);

  return {
    projectDir: projectRoot,
    expectedFilesCount,
    detectedFilesCount: scanResult.scannedFilesCount,
    expectedEdgesCount,
    detectedEdgesCount: graph.edges.length,
    missingEdges,
    unexpectedEdges,
    brokenReferences,
    staleNodesCount: 0,
    schemaStatus,
    isPassing,
  };
}

export async function verifyCommand(targetDir: string = '.') {
  const c = chalk;
  const report = runVerification(targetDir);

  console.log(c.bold.cyan('\n=== .ctx Verification Report ===\n'));
  console.log(`${c.bold('Target Directory:')} ${c.yellow(report.projectDir)}`);

  console.log(`\n${c.bold('Files:')}`);
  if (report.expectedFilesCount !== undefined) {
    console.log(`  expected: ${report.expectedFilesCount}`);
  }
  console.log(`  detected: ${report.detectedFilesCount}`);
  console.log(`  status:   ${report.isPassing ? c.green('PASS') : c.red('FAIL')}`);

  console.log(`\n${c.bold('Edges:')}`);
  if (report.expectedEdgesCount !== undefined) {
    console.log(`  expected: ${report.expectedEdgesCount}`);
  }
  console.log(`  detected: ${report.detectedEdgesCount}`);

  if (report.missingEdges.length > 0) {
    console.log(c.red(`  Missing edges (${report.missingEdges.length}):`));
    for (const e of report.missingEdges) {
      console.log(`    - ${e.from} -> ${e.to}`);
    }
  } else {
    console.log(c.green('  Missing edges: 0'));
  }

  if (report.unexpectedEdges.length > 0) {
    console.log(c.yellow(`  Unexpected edges (${report.unexpectedEdges.length}):`));
    for (const e of report.unexpectedEdges) {
      console.log(`    - ${e.from} -> ${e.to}`);
    }
  } else {
    console.log(c.green('  Unexpected edges: 0'));
  }

  console.log(`\n${c.bold('Broken References:')} ${report.brokenReferences.length === 0 ? c.green('0') : c.red(report.brokenReferences.length)}`);
  for (const br of report.brokenReferences) {
    console.log(c.red(`  • ${br}`));
  }

  console.log(`${c.bold('Schema:')} ${report.schemaStatus === 'VALID' ? c.green('VALID') : c.yellow(report.schemaStatus)}`);

  console.log(`\n${c.bold('OVERALL STATUS:')} ${report.isPassing ? c.bold.green('✔ PASS') : c.bold.red('✘ FAIL')}\n`);
}
