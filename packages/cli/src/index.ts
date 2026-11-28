#!/usr/bin/env node
import { Command } from 'commander';
import { readFileSync, writeFileSync } from 'fs';
import { Client, vaultValueSchema } from '@crypt.fyi/core';
import chalk from 'chalk';
import ora from 'ora';
import { config } from './config.js';
import { parseWhEvents, trimmedWhName } from './webhook.js';
import { buildCreateInput, formatSecretUrl } from './encrypt.js';

const program = new Command();

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf-8'));

const xClient = `@crypt.fyi/cli:${pkg.version}`;

const client = new Client({
  apiUrl: config.apiUrl,
  xClient,
});

program
  .name('cfyi')
  .description('CLI to encrypt and share secrets securely via the https://crypt.fyi API')
  .version(pkg.version);

program
  .command('encrypt')
  .description('Encrypt and share a secret')
  .argument('[content]', 'Content to encrypt')
  .option('-f, --file <file>', 'Path to file to encrypt')
  .option('-p, --password <password>', 'Password to encrypt with')
  .option('-t, --ttl <duration>', 'Time to live (e.g., 1h, 1d)', '1h')
  .option('-b, --burn', 'Burn after reading (default, unless --reads is set)', true)
  .option('--no-burn', 'Keep the secret until it expires instead of burning it after reading')
  .option('--ip <ip>', 'Restrict access to specific IP address')
  .option('-r, --reads <count>', 'Number of times the secret can be read', undefined)
  .option('--wh-url <url>', 'Webhook URL for notifications')
  .option('--wh-events <list>', 'Comma-separated events: read, burn, failed-key, failed-ip', 'read')
  .option('--wh-name <name>', 'Optional label for this secret in webhook payloads (max 50 chars)')
  .action(async (content, options, command: Command) => {
    if (options.file && content) {
      console.error(chalk.red('Cannot provide both content and file'));
      process.exit(1);
    }

    const whUrl = options.whUrl?.trim();

    // Webhook options only apply with a non-empty `--wh-url`; reject dangling options
    if (!whUrl) {
      if (options.whName) {
        console.error(chalk.red('--wh-name requires --wh-url'));
        process.exit(1);
      }
      if (options.whEvents !== 'read') {
        console.error(chalk.red('--wh-events requires --wh-url'));
        process.exit(1);
      }
    }

    if (options.file) {
      try {
        content = readFileSync(options.file, 'utf-8');
      } catch (error) {
        console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
        process.exit(1);
      }
    }

    let whConfig;
    try {
      if (whUrl) {
        const eventFlags = parseWhEvents(options.whEvents);
        whConfig = vaultValueSchema.shape.wh.unwrap().parse({
          u: whUrl,
          n: trimmedWhName(options.whName),
          ...eventFlags,
        });
      }
    } catch (e) {
      console.error(chalk.red(e instanceof Error ? e.message : 'Unknown error'));
      process.exit(1);
    }

    let input;
    try {
      input = buildCreateInput(content, {
        password: options.password,
        ttl: parseDuration(options.ttl),
        burn: options.burn,
        burnExplicit: command.getOptionValueSource('burn') === 'cli',
        ip: options.ip,
        reads: options.reads,
        wh: whConfig,
      });
    } catch (e) {
      console.error(chalk.red(e instanceof Error ? e.message : 'Unknown error'));
      process.exit(1);
    }

    const spinner = ora('Encrypting content...').start();
    try {
      spinner.text = 'Creating vault...';

      const result = await client.create(input);

      spinner.succeed('Secret encrypted and stored successfully!');

      console.log('\nShare these details with the recipient:');
      console.log(chalk.blue('\nSecret URL:'));
      console.log(formatSecretUrl(config.webUrl, result.id, result.key, Boolean(options.password)));

      if (options.password) {
        console.log(chalk.yellow('\nPassword:'));
        console.log(options.password);
      }

      console.log(chalk.red('\nDelete Token:'));
      console.log(result.dt);
    } catch (error) {
      spinner.fail('Failed to encrypt and store content');
      console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
      process.exit(1);
    }
  });

program
  .command('decrypt')
  .description('Decrypt a secret from the URL')
  .argument('<url>', 'Secret URL')
  .option('-o --output <file>', 'Output file to save the decrypted content')
  .option('-p, --password <password>', 'Password (if secret is password protected)')
  .action(async (urlString, options) => {
    const spinner = ora('Fetching secret...').start();

    try {
      const url = new URL(urlString);
      const id = url.pathname.split('/').pop();
      const key = url.hash.slice(1); // Remove the # symbol
      if (!id || !key) {
        throw new Error('Invalid URL');
      }

      spinner.text = 'Decrypting content...';

      const password = options.password || '';

      const result = await client.read(id, key, password);

      spinner.succeed('Secret decrypted successfully!');

      // Check if content is a file
      try {
        const parsed = JSON.parse(result.c);
        if (parsed.type === 'file') {
          console.log('\nFile detected:');
          console.log(chalk.blue('File name:'), parsed.name);
          console.log(chalk.yellow('File content (base64):'), parsed.content);
        } else {
          if (options.output) {
            writeIntoFile(result.c, options.output);
          } else {
            console.log('\nDecrypted content:');
            console.log(result.c);
          }
        }
      } catch {
        // Not JSON, print as regular text
        if (options.output) {
          writeIntoFile(result.c, options.output);
        } else {
          console.log('\nDecrypted content:');
          console.log(result.c);
        }
      }

      if (result.burned) {
        console.log(
          chalk.yellow('\nNote: This secret has been burned and is no longer available.'),
        );
      }
    } catch (error) {
      spinner.fail('Failed to decrypt content');
      console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
      process.exit(1);
    }
  });

program.parse();

function parseDuration(duration: string): number {
  const units: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new Error('Invalid duration format. Use <number><unit> where unit is s, m, h, or d');
  }

  const [, value, unit] = match;
  return parseInt(value, 10) * units[unit];
}

function writeIntoFile(content: string, path: string) {
  try {
    writeFileSync(path, content);
    console.log(chalk.green(`\nContent saved to ${path}`));
  } catch (error) {
    console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    process.exit(1);
  }
}
