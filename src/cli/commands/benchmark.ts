import chalk from 'chalk';
import { runBenchmark } from '../../benchmark/runner.js';
import { formatBenchmarkReport } from '../../benchmark/metrics.js';

export async function benchmarkCommand(targetDir: string = '.') {
  console.log(chalk.cyan(`Running comprehensive .ctx benchmark on ${chalk.bold(targetDir)}...\n`));
  try {
    const report = await runBenchmark(targetDir);
    console.log(formatBenchmarkReport(report));
  } catch (err: any) {
    console.error(chalk.red(`Benchmark failed: ${err.message}`));
    console.error(err.stack);
  }
}
