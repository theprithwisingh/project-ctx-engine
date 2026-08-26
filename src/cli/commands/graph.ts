import path from 'path';
import chalk from 'chalk';
import { IncrementalScanner } from '../../cache/incremental.js';

export async function graphCommand(targetDir: string = '.') {
  const projectRoot = path.resolve(targetDir);
  const scanner = new IncrementalScanner(projectRoot);
  const result = scanner.scan(false);

  console.log(chalk.bold.cyan(`\n=== Codebase Dependency Graph (${result.graph.nodes.size} nodes, ${result.graph.edges.length} edges) ===\n`));
  console.log(result.graph.toAsciiTree());
  console.log('');
}
