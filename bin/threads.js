#!/usr/bin/env node
import { Command } from 'commander';
import { makeAuthCommand } from '../src/commands/auth.js';
import { makePostCommand } from '../src/commands/post.js';
import { makeRepliesCommand } from '../src/commands/replies.js';
import { makeInsightsCommand } from '../src/commands/insights.js';
import { makeProfileCommand } from '../src/commands/profile.js';
import { makeDoctorCommand } from '../src/commands/doctor.js';

const program = new Command();

program
  .name('threads')
  .description('CLI for Meta Threads API — post, query, and manage your Threads from the terminal')
  .version('0.1.0');

program.addCommand(makeAuthCommand());
program.addCommand(makePostCommand());
program.addCommand(makeRepliesCommand());
program.addCommand(makeInsightsCommand());
program.addCommand(makeProfileCommand());
program.addCommand(makeDoctorCommand());

program.parseAsync(process.argv).catch((err) => {
  console.error('\n✗', err.message);
  process.exit(1);
});
