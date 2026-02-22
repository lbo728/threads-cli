import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { api } from '../api/client.js';
import { getUserId } from '../utils/config.js';
import { log, printJson } from '../utils/logger.js';

export function makeInsightsCommand() {
  const insights = new Command('insights').description('View Threads analytics and insights');

  // insights user
  insights
    .command('user')
    .description('Show user-level insights')
    .option('--period <period>', 'Period: day, week, days_28, month, lifetime', 'day')
    .option('--json', 'Output as JSON')
    .action(async (opts) => {
      const userId = getUserId();
      if (!userId) {
        log.error('User ID not found. Run: threads auth login');
        process.exit(1);
      }

      const spinner = ora('Fetching user insights…').start();
      try {
        const data = await api(`/${userId}/threads_insights`, {
          params: {
            metric: 'views,likes,replies,reposts,quotes,followers_count',
            period: opts.period,
          },
        });
        spinner.stop();

        if (opts.json) return printJson(data);

        const metrics = data.data || [];
        log.title(`User Insights (${opts.period})`);

        for (const m of metrics) {
          const value = m.total_value?.value ?? m.values?.[0]?.value ?? 'N/A';
          console.log(`  ${chalk.bold(m.name.padEnd(18))} ${chalk.cyan(String(value))}`);
        }
      } catch (err) {
        spinner.fail('Failed to fetch user insights');
        log.error(err.message);
        process.exit(1);
      }
    });

  // insights post
  insights
    .command('post <id>')
    .description('Show insights for a specific post')
    .option('--json', 'Output as JSON')
    .action(async (id, opts) => {
      const spinner = ora('Fetching post insights…').start();
      try {
        const data = await api(`/${id}/insights`, {
          params: {
            metric: 'views,likes,replies,reposts,quotes',
          },
        });
        spinner.stop();

        if (opts.json) return printJson(data);

        const metrics = data.data || [];
        log.title(`Post Insights: ${id}`);

        for (const m of metrics) {
          const value = m.values?.[0]?.value ?? m.total_value?.value ?? 'N/A';
          console.log(`  ${chalk.bold(m.name.padEnd(12))} ${chalk.cyan(String(value))}`);
        }
      } catch (err) {
        spinner.fail('Failed to fetch post insights');
        log.error(err.message);
        process.exit(1);
      }
    });

  return insights;
}
