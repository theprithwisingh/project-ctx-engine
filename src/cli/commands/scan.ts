import path from 'path';
import chalk from 'chalk';
import { IncrementalScanner } from '../../cache/incremental.js';

export async function scanCommand(targetDir: string = '.', options: { full?: boolean } = {}) {
  const projectRoot = path.resolve(targetDir);
  const scanner = new IncrementalScanner(projectRoot);

  console.log(chalk.cyan(`Indexing codebase at ${chalk.bold(projectRoot)}...`));
  const result = scanner.scan(options.full || false);

  console.log(chalk.green(`✔ Scan complete in ${result.durationMs.toFixed(2)} ms`));
  console.log(`  • Files Scanned: ${chalk.bold(result.scannedFilesCount)}`);
  console.log(`  • Graph Nodes:   ${chalk.bold(result.graph.nodes.size)}`);
  console.log(`  • Graph Edges:   ${chalk.bold(result.graph.edges.length)}`);
  console.log(`  • Raw Tokens:    ${chalk.red(result.context.rawTokens.toLocaleString())}`);
  console.log(`  • .ctx Tokens:   ${chalk.green(result.context.ctxTokens.toLocaleString())}`);
  console.log(`  • Compression:   ${chalk.bold.green(result.context.compressionRatio + 'x')} (${result.context.percentageSaved}% saved)`);
  console.log(chalk.gray(`  Saved context to: ${path.join(projectRoot, 'project.ctx')}`));
}
