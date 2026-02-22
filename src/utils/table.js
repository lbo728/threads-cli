import chalk from 'chalk';

export function printTable(data, columns) {
  if (!data || data.length === 0) {
    console.log(chalk.dim('  (no results)'));
    return;
  }

  // compute column widths
  const widths = columns.map(col => {
    const headerLen = col.label.length;
    const maxVal = data.reduce((max, row) => {
      const val = String(row[col.key] ?? '');
      return Math.max(max, val.length);
    }, 0);
    return Math.min(Math.max(headerLen, maxVal), col.maxWidth ?? 60);
  });

  const separator = widths.map(w => '─'.repeat(w + 2)).join('┼');
  const header = columns.map((col, i) =>
    ` ${chalk.bold(col.label.padEnd(widths[i]))} `
  ).join('│');

  console.log('┌' + widths.map(w => '─'.repeat(w + 2)).join('┬') + '┐');
  console.log('│' + header + '│');
  console.log('├' + separator + '┤');

  for (const row of data) {
    const line = columns.map((col, i) => {
      let val = String(row[col.key] ?? '');
      if (val.length > widths[i]) val = val.slice(0, widths[i] - 1) + '…';
      return ` ${val.padEnd(widths[i])} `;
    }).join('│');
    console.log('│' + line + '│');
  }

  console.log('└' + widths.map(w => '─'.repeat(w + 2)).join('┴') + '┘');
}
