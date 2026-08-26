import fs from 'fs';
import path from 'path';
import chalk from 'chalk';

export async function initCommand(targetDir: string = '.') {
  const projectRoot = path.resolve(targetDir);
  const ctxDir = path.join(projectRoot, '.ctx');

  if (!fs.existsSync(ctxDir)) {
    fs.mkdirSync(ctxDir, { recursive: true });
  }

  const configPath = path.join(ctxDir, 'config.json');
  const defaultConfig = {
    version: '1.0.0',
    include: ['src/**/*.ts', 'src/**/*.tsx', 'prisma/*.prisma'],
    exclude: ['node_modules', 'dist', 'build', '.git', '.ctx'],
    output: 'project.ctx',
  };

  fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2), 'utf8');

  console.log(chalk.green(`✔ Initialized .ctx configuration in ${chalk.bold(projectRoot)}`));
  console.log(chalk.gray(`  Created ${configPath}`));
  console.log(chalk.cyan(`  Run 'ctx scan' to index the codebase and generate project.ctx`));
}
