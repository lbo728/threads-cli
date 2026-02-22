import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { api, apiPost } from '../api/client.js';
import { getUserId } from '../utils/config.js';
import { log, printJson } from '../utils/logger.js';
import { printTable } from '../utils/table.js';

function requireUserId() {
  const uid = getUserId();
  if (!uid) {
    log.error('User ID not found. Run: threads auth login');
    process.exit(1);
  }
  return uid;
}

export function makePostCommand() {
  const post = new Command('post').description('Create and manage Threads posts');

  // post create
  post
    .command('create')
    .description('Create a new post')
    .option('-t, --text <text>', 'Post text content')
    .option('--image-url <url>', 'Image URL (for IMAGE post)')
    .option('--video-url <url>', 'Video URL (for VIDEO post)')
    .option('--json', 'Output as JSON')
    .action(async (opts) => {
      const userId = requireUserId();

      if (!opts.text && !opts.imageUrl && !opts.videoUrl) {
        log.error('Provide at least --text, --image-url, or --video-url');
        process.exit(1);
      }

      let mediaType = 'TEXT';
      if (opts.imageUrl) mediaType = 'IMAGE';
      if (opts.videoUrl) mediaType = 'VIDEO';

      const spinner = ora('Creating post container…').start();
      try {
        // Step 1: Create container
        const containerParams = {
          media_type: mediaType,
          ...(opts.text ? { text: opts.text } : {}),
          ...(opts.imageUrl ? { image_url: opts.imageUrl } : {}),
          ...(opts.videoUrl ? { video_url: opts.videoUrl } : {}),
        };

        const container = await apiPost(`/${userId}/threads`, containerParams);
        spinner.text = 'Publishing post…';

        // Step 2: Publish
        const result = await apiPost(`/${userId}/threads_publish`, {
          creation_id: container.id,
        });

        spinner.succeed(chalk.green('Post published!'));

        if (opts.json) {
          printJson(result);
        } else {
          console.log(`  Post ID: ${chalk.cyan(result.id)}`);
        }
      } catch (err) {
        spinner.fail('Failed to create post');
        log.error(err.message);
        process.exit(1);
      }
    });

  // post list
  post
    .command('list')
    .description('List recent posts')
    .option('-l, --limit <n>', 'Number of posts', '10')
    .option('--table', 'Display as table')
    .option('--json', 'Output as JSON')
    .action(async (opts) => {
      const userId = requireUserId();
      const spinner = ora('Fetching posts…').start();
      try {
        const data = await api(`/${userId}/threads`, {
          params: {
            fields: 'id,text,timestamp,media_type,permalink',
            limit: opts.limit,
          },
        });
        spinner.stop();

        if (opts.json) return printJson(data);

        const posts = data.data || [];
        if (posts.length === 0) {
          log.info('No posts found.');
          return;
        }

        if (opts.table) {
          printTable(posts, [
            { key: 'id', label: 'ID', maxWidth: 20 },
            { key: 'media_type', label: 'Type', maxWidth: 10 },
            { key: 'timestamp', label: 'Date', maxWidth: 24 },
            { key: 'text', label: 'Text', maxWidth: 50 },
          ]);
        } else {
          log.title(`Posts (${posts.length})`);
          for (const p of posts) {
            console.log(`\n  ${chalk.cyan(p.id)} ${chalk.dim('[' + p.media_type + ']')}`);
            console.log(`  ${chalk.dim(new Date(p.timestamp).toLocaleString())}`);
            if (p.text) console.log(`  ${p.text.slice(0, 100)}${p.text.length > 100 ? '…' : ''}`);
            if (p.permalink) console.log(`  ${chalk.dim(p.permalink)}`);
          }
        }
      } catch (err) {
        spinner.fail('Failed to fetch posts');
        log.error(err.message);
        process.exit(1);
      }
    });

  // post get
  post
    .command('get <id>')
    .description('Get a single post by ID')
    .option('--json', 'Output as JSON')
    .action(async (id, opts) => {
      const spinner = ora('Fetching post…').start();
      try {
        const data = await api(`/${id}`, {
          params: { fields: 'id,text,timestamp,media_type,permalink,like_count,reply_count' },
        });
        spinner.stop();
        if (opts.json) return printJson(data);

        log.title('Post Details');
        console.log(`  ID:         ${chalk.cyan(data.id)}`);
        console.log(`  Type:       ${data.media_type}`);
        console.log(`  Date:       ${new Date(data.timestamp).toLocaleString()}`);
        if (data.text) console.log(`  Text:       ${data.text}`);
        if (data.like_count !== undefined) console.log(`  Likes:      ${data.like_count}`);
        if (data.reply_count !== undefined) console.log(`  Replies:    ${data.reply_count}`);
        if (data.permalink) console.log(`  Link:       ${chalk.dim(data.permalink)}`);
      } catch (err) {
        spinner.fail('Failed to fetch post');
        log.error(err.message);
        process.exit(1);
      }
    });

  // post delete
  post
    .command('delete <id>')
    .description('Delete a post')
    .action(async (id) => {
      const spinner = ora('Deleting post…').start();
      try {
        await api(`/${id}`, { method: 'DELETE' });
        spinner.succeed(`Post ${chalk.cyan(id)} deleted`);
      } catch (err) {
        spinner.fail('Failed to delete post');
        log.error(err.message);
        process.exit(1);
      }
    });

  return post;
}
