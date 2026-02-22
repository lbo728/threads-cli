import { Command } from 'commander';
import ora from 'ora';
import chalk from 'chalk';
import { oauthLogin, refreshToken } from '../api/auth.js';
import { api } from '../api/client.js';
import { getConfig, setConfig, clearConfig } from '../utils/config.js';
import { log, printJson } from '../utils/logger.js';

export function makeAuthCommand() {
  const auth = new Command('auth').description('Manage authentication');

  // auth login
  auth
    .command('login')
    .description('Login with Meta Threads OAuth')
    .option('--app-id <id>', 'Meta App ID (or set THREADS_APP_ID env var)')
    .option('--app-secret <secret>', 'Meta App Secret (or set THREADS_APP_SECRET env var)')
    .action(async (opts) => {
      const appId = opts.appId || process.env.THREADS_APP_ID || getConfig().app_id;
      const appSecret = opts.appSecret || process.env.THREADS_APP_SECRET || getConfig().app_secret;

      if (!appId || !appSecret) {
        log.error('App ID and App Secret required.');
        console.log(chalk.dim('\nSet them via:'));
        console.log('  threads auth login --app-id <ID> --app-secret <SECRET>');
        console.log('  or: export THREADS_APP_ID=xxx THREADS_APP_SECRET=yyy');
        console.log('\nGet credentials at: https://developers.facebook.com/apps');
        process.exit(1);
      }

      // Save app credentials
      setConfig({ app_id: appId, app_secret: appSecret });

      const spinner = ora('Waiting for browser authentication…').start();
      try {
        const tokenData = await oauthLogin(appId, appSecret);
        spinner.stop();

        const expiry = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();
        setConfig({
          access_token: tokenData.access_token,
          user_id: String(tokenData.user_id),
          token_expiry: expiry,
        });

        // Fetch username
        try {
          const me = await api('/me', { params: { fields: 'id,username,name' } });
          setConfig({ username: me.username, name: me.name });
          log.success(`Logged in as ${chalk.bold('@' + me.username)} (${me.name})`);
        } catch {
          log.success('Logged in successfully!');
        }

        log.dim(`Token expires: ${new Date(expiry).toLocaleDateString()}`);
      } catch (err) {
        spinner.fail('Authentication failed');
        log.error(err.message);
        process.exit(1);
      }
    });

  // auth logout
  auth
    .command('logout')
    .description('Remove saved credentials')
    .action(() => {
      clearConfig();
      log.success('Logged out and credentials cleared.');
    });

  // auth status
  auth
    .command('status')
    .description('Show current auth status')
    .option('--json', 'Output as JSON')
    .action(async (opts) => {
      const config = getConfig();
      if (!config.access_token) {
        log.warn('Not logged in. Run: threads auth login');
        return;
      }

      if (opts.json) {
        printJson({
          user_id: config.user_id,
          username: config.username,
          token_expiry: config.token_expiry,
          has_token: !!config.access_token,
        });
        return;
      }

      log.title('Auth Status');
      console.log(`  User ID:  ${chalk.cyan(config.user_id || '(unknown)')}`);
      console.log(`  Username: ${chalk.cyan('@' + (config.username || '(unknown)'))}`);
      console.log(`  Expiry:   ${config.token_expiry ? new Date(config.token_expiry).toLocaleDateString() : '(unknown)'}`);

      const spinner = ora('Verifying token…').start();
      try {
        const me = await api('/me', { params: { fields: 'id,username' } });
        spinner.succeed(chalk.green('Token is valid'));
        if (me.username !== config.username) {
          setConfig({ username: me.username });
        }
      } catch (err) {
        spinner.fail(chalk.red('Token invalid or expired'));
        log.dim(err.message);
      }
    });

  // auth refresh
  auth
    .command('refresh')
    .description('Refresh long-lived access token')
    .action(async () => {
      const { app_secret } = getConfig();
      if (!app_secret) {
        log.error('App secret not found. Re-run: threads auth login');
        process.exit(1);
      }
      const spinner = ora('Refreshing token…').start();
      try {
        await refreshToken(app_secret);
        spinner.succeed('Token refreshed successfully');
      } catch (err) {
        spinner.fail('Token refresh failed');
        log.error(err.message);
        process.exit(1);
      }
    });

  return auth;
}
