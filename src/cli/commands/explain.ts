import path from 'path';
import chalk from 'chalk';
import { IncrementalScanner } from '../../cache/incremental.js';

export function explainFile(targetFilePath: string, projectDir: string = '.') {
  const projectRoot = path.resolve(projectDir);
  const scanner = new IncrementalScanner(projectRoot);
  const scanResult = scanner.scan(false);
  const graph = scanResult.graph;

  const normPath = targetFilePath.replace(/\\/g, '/');
  const node = graph.nodes.get(normPath);

  if (!node) {
    throw new Error(`File "${targetFilePath}" not found in project graph`);
  }

  const c = chalk;
  const lines: string[] = [];

  lines.push(c.bold.cyan(`\n=== Semantic Explanation: ${c.yellow(node.id)} ===\n`));
  lines.push(`${c.bold('Architectural Layer:')} ${c.magenta(node.layer.toUpperCase())}`);

  if (node.parsedFile) {
    const pf = node.parsedFile;
    if (pf.classes.length > 0) {
      lines.push(`${c.bold('Classes:')} ${pf.classes.map(cls => cls.name).join(', ')}`);
    }
    if (pf.interfaces.length > 0) {
      lines.push(`${c.bold('Interfaces:')} ${pf.interfaces.map(i => i.name).join(', ')}`);
    }
    if (pf.functions.length > 0) {
      lines.push(`${c.bold('Functions:')} ${pf.functions.map(fn => fn.name).join(', ')}`);
    }
    if (pf.apiRoutes.length > 0) {
      lines.push(c.bold('\nAPI Routes Handled:'));
      for (const r of pf.apiRoutes) {
        lines.push(`  • ${c.green(r.method)} ${c.white(r.path)} -> ${c.cyan(r.handlerName)}`);
      }
    }
  }

  lines.push(c.bold('\nUpstream Dependencies (Modules this file uses):'));
  if (node.dependencies.size === 0) {
    lines.push('  • None (Leaf module)');
  } else {
    for (const dep of node.dependencies) {
      lines.push(`  ├── ${c.white(dep)}`);
    }
  }

  lines.push(c.bold('\nDownstream Dependents (Modules that use this file):'));
  if (node.dependents.size === 0) {
    lines.push('  • None (Top-level entrypoint or unreferenced)');
  } else {
    for (const dep of node.dependents) {
      lines.push(`  ├── ${c.white(dep)}`);
    }
  }
  lines.push('');

  return lines.join('\n');
}

export async function explainCommand(targetFilePath: string, projectDir: string = '.') {
  try {
    const output = explainFile(targetFilePath, projectDir);
    console.log(output);
  } catch (err: any) {
    console.error(chalk.red(`Explain error: ${err.message}`));
  }
}
