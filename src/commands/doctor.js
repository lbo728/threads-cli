import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import fetch from 'node-fetch';
import { api } from '../api/client.js';
import { getConfig } from '../utils/config.js';
import { log } from '../utils/logger.js';

function check(label, ok, detail = '') {
  const icon = ok ? chalk.green('✓') : chalk.red('✗');
  const text = ok ? chalk.green(label) : chalk.red(label);
  console.log(`  ${icon}  ${text}${detail ? chalk.dim(' — ' + detail) : ''}`);
}

export function makeDoctorCommand() {
  const doctor = new Command('doctor')
    .description('Run diagnostics and check your setup')
    .action(async () => {
      log.title('Threads CLI Diagnostics');

      const config = getConfig();

      // 1. Config checks
      console.log('\n' + chalk.bold('Config'));
      check('App ID',     !!config.app_id,     config.app_id ? '✓ set' : 'not set — needed for login');
      check('App Secret', !!config.app_secret,  config.app_secret ? '✓ set' : 'not set — needed for login');
      check('Access Token', !!config.access_token, config.access_token
        ? config.access_token.slice(0, 12) + '…'
        : 'not set — run: threads auth login');
      check('User ID',   !!config.user_id,      config.user_id || 'not set');

      if (config.token_expiry) {
        const expiry = new Date(config.token_expiry);
        const daysLeft = Math.floor((expiry - Date.now()) / 86400000);
        const expired = daysLeft < 0;
        check(
          'Token Expiry',
          !expired,
          expired
            ? `Expired ${Math.abs(daysLeft)} days ago — run: threads auth refresh`
            : `${daysLeft} days remaining`
        );
      }

      // 2. Network check
      console.log('\n' + chalk.bold('Network'));
      const netSpinner = ora('Checking API connectivity…').start();
      try {
        const res = await fetch('https://graph.threads.net/', { method: 'HEAD' });
        netSpinner.stop();
        check('API Reachable', true, `graph.threads.net (${res.status})`);
      } catch {
        netSpinner.stop();
        check('API Reachable', false, 'Cannot reach graph.threads.net');
      }

      // 3. Token validation
      if (config.access_token) {
        console.log('\n' + chalk.bold('Authentication'));
        const authSpinner = ora('Validating token…').start();
        try {
          const me = await api('/me', { params: { fields: 'id,username,name' } });
          authSpinner.stop();
          check('Token Valid', true, `@${me.username} (${me.name || me.id})`);

          // Check publishing limit
          try {
            const limit = await api('/me/threads_publishing_limit', {
              params: { fields: 'config,quota_usage' },
            });
            const usage = limit.data?.[0];
            if (usage) {
              const quota = usage.config?.quota_total ?? '?';
              const used  = usage.quota_usage ?? '?';
              check('Publish Quota', true, `${used}/${quota} used today`);
            }
          } catch {
            // non-fatal
          }
        } catch (err) {
          authSpinner.stop();
          check('Token Valid', false, err.message);
        }
      }

      // Summary
      console.log('');
      if (!config.access_token) {
        log.warn('Not logged in. Run: threads auth login');
      } else {
        log.success('Setup looks good!');
      }
    });

  return doctor;
}
