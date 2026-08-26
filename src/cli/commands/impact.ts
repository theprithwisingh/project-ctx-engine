import path from 'path';
import chalk from 'chalk';
import { IncrementalScanner } from '../../cache/incremental.js';
import { ImpactAnalyzer } from '../../graph/impact-analyzer.js';

export async function impactCommand(targetFile: string, options: { depth?: number } = {}) {
  const projectRoot = process.cwd();
  const scanner = new IncrementalScanner(projectRoot);
  const result = scanner.scan(false);

  const impactAnalyzer = new ImpactAnalyzer(result.graph);
  const impact = impactAnalyzer.analyzeImpact(targetFile, options.depth || 10);

  console.log(chalk.bold.yellow(`\nImpact Analysis for: ${chalk.white(impact.targetFile)}`));
  console.log(chalk.gray(`Found ${impact.affectedFiles.length} downstream dependent files\n`));

  if (impact.affectedFiles.length === 0) {
    console.log(chalk.green('  ✔ No downstream dependents. Safe to modify or refactor.\n'));
    return;
  }

  console.log(chalk.bold.cyan('Downstream Affected Files (Grouped by Hop Distance):'));
  const grouped: Record<number, string[]> = {};
  for (const [file, depth] of Object.entries(impact.depthMap)) {
    if (!grouped[depth]) grouped[depth] = [];
    grouped[depth].push(file);
  }

  for (const [depth, files] of Object.entries(grouped)) {
    console.log(chalk.magenta(`\n  Distance ${depth} (Direct / Transitive):`));
    for (const f of files) {
      console.log(`    ├── ${chalk.white(f)}`);
    }
  }

  if (impact.impactChains.length > 0) {
    console.log(chalk.bold.cyan('\nPropagation Call Chains:'));
    for (const chain of impact.impactChains) {
      console.log(`  • ${chain.join(chalk.gray(' ──> '))}`);
    }
  }
  console.log('');
}
