import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { api, apiPost } from '../api/client.js';
import { getUserId } from '../utils/config.js';
import { log, printJson } from '../utils/logger.js';
import { printTable } from '../utils/table.js';

export function makeRepliesCommand() {
  const replies = new Command('replies').description('Manage replies to posts');

  // replies list
  replies
    .command('list <post-id>')
    .description('List replies to a post')
    .option('-l, --limit <n>', 'Number of replies', '20')
    .option('--table', 'Display as table')
    .option('--json', 'Output as JSON')
    .action(async (postId, opts) => {
      const spinner = ora('Fetching replies…').start();
      try {
        const data = await api(`/${postId}/replies`, {
          params: {
            fields: 'id,text,timestamp,username,hide_status',
            limit: opts.limit,
          },
        });
        spinner.stop();

        if (opts.json) return printJson(data);

        const items = data.data || [];
        if (items.length === 0) {
          log.info('No replies found.');
          return;
        }

        if (opts.table) {
          printTable(items, [
            { key: 'id', label: 'ID', maxWidth: 20 },
            { key: 'username', label: 'User', maxWidth: 20 },
            { key: 'timestamp', label: 'Date', maxWidth: 24 },
            { key: 'hide_status', label: 'Hidden', maxWidth: 8 },
            { key: 'text', label: 'Text', maxWidth: 50 },
          ]);
        } else {
          log.title(`Replies (${items.length})`);
          for (const r of items) {
            console.log(`\n  ${chalk.cyan(r.id)} by ${chalk.bold('@' + (r.username || 'unknown'))}`);
            console.log(`  ${chalk.dim(new Date(r.timestamp).toLocaleString())}`);
            if (r.hide_status === 'HIDE') console.log(`  ${chalk.yellow('[HIDDEN]')}`);
            if (r.text) console.log(`  ${r.text.slice(0, 100)}${r.text.length > 100 ? '…' : ''}`);
          }
        }
      } catch (err) {
        spinner.fail('Failed to fetch replies');
        log.error(err.message);
        process.exit(1);
      }
    });

  // replies reply
  replies
    .command('reply <post-id>')
    .description('Reply to a post')
    .requiredOption('-t, --text <text>', 'Reply text')
    .option('--json', 'Output as JSON')
    .action(async (postId, opts) => {
      const userId = getUserId();
      if (!userId) {
        log.error('User ID not found. Run: threads auth login');
        process.exit(1);
      }

      const spinner = ora('Creating reply…').start();
      try {
        // Create reply container
        const container = await apiPost(`/${userId}/threads`, {
          media_type: 'TEXT',
          text: opts.text,
          reply_to_id: postId,
        });

        spinner.text = 'Publishing reply…';

        // Publish reply
        const result = await apiPost(`/${userId}/threads_publish`, {
          creation_id: container.id,
        });

        spinner.succeed(chalk.green('Reply posted!'));
        if (opts.json) return printJson(result);
        console.log(`  Reply ID: ${chalk.cyan(result.id)}`);
      } catch (err) {
        spinner.fail('Failed to post reply');
        log.error(err.message);
        process.exit(1);
      }
    });

  // replies hide
  replies
    .command('hide <reply-id>')
    .description('Hide a reply')
    .action(async (replyId) => {
      const spinner = ora('Hiding reply…').start();
      try {
        await api(`/${replyId}`, {
          method: 'POST',
          params: { hide: 'true' },
        });
        spinner.succeed(`Reply ${chalk.cyan(replyId)} hidden`);
      } catch (err) {
        spinner.fail('Failed to hide reply');
        log.error(err.message);
        process.exit(1);
      }
    });

  // replies unhide
  replies
    .command('unhide <reply-id>')
    .description('Unhide a reply')
    .action(async (replyId) => {
      const spinner = ora('Unhiding reply…').start();
      try {
        await api(`/${replyId}`, {
          method: 'POST',
          params: { hide: 'false' },
        });
        spinner.succeed(`Reply ${chalk.cyan(replyId)} unhidden`);
      } catch (err) {
        spinner.fail('Failed to unhide reply');
        log.error(err.message);
        process.exit(1);
      }
    });

  return replies;
}
