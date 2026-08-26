#!/usr/bin/env node

import { Command } from 'commander';
import { initCommand } from './commands/init.js';
import { scanCommand } from './commands/scan.js';
import { graphCommand } from './commands/graph.js';
import { impactCommand } from './commands/impact.js';
import { benchmarkCommand } from './commands/benchmark.js';
import { verifyCommand } from './commands/verify.js';
import { readCommand } from './commands/read.js';
import { explainCommand } from './commands/explain.js';

const program = new Command();

program
  .name('ctx')
  .description('Ultra-compact codebase context generator and dependency graph engine for AI')
  .version('1.0.0');

program
  .command('init [dir]')
  .description('Initialize .ctx configuration in the project')
  .action((dir) => initCommand(dir));

program
  .command('scan [dir]')
  .description('Scan project, build dependency graph, and generate project.ctx')
  .option('-f, --full', 'Force full re-scan bypassing cache', false)
  .action((dir, options) => scanCommand(dir, options));

program
  .command('graph [dir]')
  .description('Visualize project dependency graph and architecture hierarchy')
  .action((dir) => graphCommand(dir));

program
  .command('impact <file>')
  .description('Calculate blast-radius and downstream affected files for a given module')
  .option('-d, --depth <number>', 'Maximum traversal depth', '10')
  .action((file, options) => impactCommand(file, { depth: parseInt(options.depth, 10) }));

program
  .command('verify [dir]')
  .description('Verify graph integrity, detect missing edges and broken references against ground truth')
  .action((dir) => verifyCommand(dir));

program
  .command('read <keyword> [dir]')
  .description('Retrieve targeted contextual slice and signatures for a specific module or subsystem')
  .action((keyword, dir) => readCommand(keyword, dir));

program
  .command('explain <file> [dir]')
  .description('Provide semantic explanation of a file, its layers, interfaces, dependencies, and dependents')
  .action((file, dir) => explainCommand(file, dir));

program
  .command('benchmark [dir]')
  .description('Run automated benchmark measuring token compression, accuracy, precision & recall')
  .action((dir) => benchmarkCommand(dir));

program.parse(process.argv);
