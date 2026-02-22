import chalk from 'chalk';

export const log = {
  info:    (msg) => console.log(chalk.blue('ℹ'), msg),
  success: (msg) => console.log(chalk.green('✓'), msg),
  warn:    (msg) => console.log(chalk.yellow('⚠'), msg),
  error:   (msg) => console.error(chalk.red('✗'), msg),
  dim:     (msg) => console.log(chalk.dim(msg)),
  bold:    (msg) => console.log(chalk.bold(msg)),
  title:   (msg) => console.log(chalk.bold.cyan('\n' + msg)),
};

export function printJson(data) {
  console.log(JSON.stringify(data, null, 2));
}
