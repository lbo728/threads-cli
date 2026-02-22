import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { api } from '../api/client.js';
import { log, printJson } from '../utils/logger.js';

export function makeProfileCommand() {
  const profile = new Command('profile').description('View Threads profile information');

  // profile me
  profile
    .command('me')
    .description('Show your profile')
    .option('--json', 'Output as JSON')
    .action(async (opts) => {
      const spinner = ora('Fetching profile…').start();
      try {
        const data = await api('/me', {
          params: {
            fields: 'id,username,name,threads_biography,threads_profile_picture_url,followers_count,is_verified',
          },
        });
        spinner.stop();

        if (opts.json) return printJson(data);

        log.title('Your Profile');
        console.log(`  Username:   ${chalk.bold('@' + data.username)}`);
        console.log(`  Name:       ${data.name || chalk.dim('(none)')}`);
        console.log(`  ID:         ${chalk.dim(data.id)}`);
        if (data.followers_count !== undefined) {
          console.log(`  Followers:  ${chalk.cyan(data.followers_count.toLocaleString())}`);
        }
        if (data.threads_biography) {
          console.log(`  Bio:        ${data.threads_biography}`);
        }
        if (data.is_verified) {
          console.log(`  Verified:   ${chalk.blue('✓ Yes')}`);
        }
        if (data.threads_profile_picture_url) {
          console.log(`  Avatar:     ${chalk.dim(data.threads_profile_picture_url)}`);
        }
      } catch (err) {
        spinner.fail('Failed to fetch profile');
        log.error(err.message);
        process.exit(1);
      }
    });

  return profile;
}
