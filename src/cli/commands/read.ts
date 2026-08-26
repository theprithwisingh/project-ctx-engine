import path from 'path';
import chalk from 'chalk';
import { IncrementalScanner } from '../../cache/incremental.js';
import { countTokens } from '../../ctx/token-counter.js';

export interface ModuleRetrievalResult {
  keyword: string;
  matchedFiles: string[];
  contextSnippet: string;
  tokenCount: number;
}

export function retrieveModuleContext(keyword: string, projectDir: string = '.'): ModuleRetrievalResult {
  const projectRoot = path.resolve(projectDir);
  const scanner = new IncrementalScanner(projectRoot);
  const scanResult = scanner.scan(false);
  const graph = scanResult.graph;

  const kwLower = keyword.toLowerCase();
  const matchedNodes = Array.from(graph.nodes.values()).filter(n => {
    return (
      n.id.toLowerCase().includes(kwLower) ||
      (n.parsedFile &&
        (n.parsedFile.classes.some(c => c.name.toLowerCase().includes(kwLower)) ||
          n.parsedFile.functions.some(f => f.name.toLowerCase().includes(kwLower))))
    );
  });

  const matchedFilePaths = new Set(matchedNodes.map(n => n.id));

  // Include direct dependencies and dependents
  for (const node of matchedNodes) {
    for (const dep of node.dependencies) matchedFilePaths.add(dep);
    for (const d of node.dependents) matchedFilePaths.add(d);
  }

  const sections: string[] = [];
  sections.push(`# Subsystem Context: ${keyword.toUpperCase()}`);
  sections.push(`Matched Files: ${Array.from(matchedFilePaths).map(f => `\`${f}\``).join(', ')}\n`);

  for (const filePath of matchedFilePaths) {
    const node = graph.nodes.get(filePath);
    if (!node?.parsedFile) continue;
    const pf = node.parsedFile;

    sections.push(`### File: \`${pf.filePath}\` [${pf.layer.toUpperCase()}]`);
    sections.push('```typescript');
    for (const cls of pf.classes) {
      sections.push(`class ${cls.name} {`);
      for (const m of cls.methods) {
        const pStr = m.params.map(p => `${p.name}: ${p.type || 'any'}`).join(', ');
        sections.push(`  ${m.name}(${pStr}): ${m.returnType || 'void'};`);
      }
      sections.push('}');
    }
    sections.push('```\n');
  }

  const contextSnippet = sections.join('\n');
  const tokenCount = countTokens(contextSnippet);

  return {
    keyword,
    matchedFiles: Array.from(matchedFilePaths),
    contextSnippet,
    tokenCount,
  };
}

export async function readCommand(keyword: string, targetDir: string = '.') {
  const result = retrieveModuleContext(keyword, targetDir);
  console.log(chalk.bold.cyan(`\n=== Retrieved Context for: "${result.keyword}" (${result.matchedFiles.length} files, ${result.tokenCount} tokens) ===\n`));
  console.log(result.contextSnippet);
}
