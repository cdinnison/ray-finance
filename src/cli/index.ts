#!/usr/bin/env node
import { resolve } from "path";
import { homedir } from "os";

// --demo flag: use dedicated demo database (must run before config import)
const isDemoMode = process.argv.includes("--demo");
if (isDemoMode) {
  process.argv = process.argv.filter(a => a !== "--demo");
}

import { Command } from "commander";
import chalk from "chalk";
import { createRequire } from "module";
import { canLinkAnyProvider, config, isConfigured, isLegacyManagedConfig } from "../config.js";
import { helpScreen } from "./format.js";

// Override config for demo mode (demo DB is unencrypted)
if (isDemoMode) {
  config.dbPath = resolve(homedir(), ".ray", "data", "demo.db");
  config.dbEncryptionKey = "";
}

const require = createRequire(import.meta.url);
const { version } = require("../../package.json");

const program = new Command();

program
  .name("ray")
  .description("Personal finance AI assistant")
  .version(version)
  .addHelpCommand(false)
  .action(async () => {
    if (!isConfigured()) {
      if (!isLegacyManagedConfig()) console.log("Ray is not configured yet. Running setup...\n");
      const { runSetup } = await import("./setup.js");
      await runSetup();
      return;
    }
    const { startChat } = await import("./chat.js");
    await startChat();
  });

// Anyone still configured for the retired hosted service gets pointed at `ray setup`.
// Commands that need an AI model or bank access are blocked; local-only commands keep working.
const SKIP_RETIRED_NOTICE = new Set(["update", "demo", "billing"]);
const NETWORK_COMMANDS = new Set(["sync", "link"]);
const FULL_NOTICE_COMMANDS = new Set(["ray", "setup", "doctor", ...NETWORK_COMMANDS]);

program.hook("preAction", async (_thisCommand, actionCommand) => {
  const name = actionCommand.name();
  if (isDemoMode || !isLegacyManagedConfig() || SKIP_RETIRED_NOTICE.has(name)) return;
  if (!FULL_NOTICE_COMMANDS.has(name)) {
    console.log(chalk.yellow("Note: hosted Ray was retired. Run `ray setup` to switch to your own keys.\n"));
    return;
  }
  const { managedRetiredNotice } = await import("./managed-retired.js");
  console.log(managedRetiredNotice());
  if (NETWORK_COMMANDS.has(name)) process.exit(1);
});

program
  .command("setup")
  .description("Configure Ray (API keys, preferences)")
  .action(async () => {
    const { runSetup } = await import("./setup.js");
    await runSetup();
  });

program
  .command("sync")
  .description("Sync transactions from linked banks")
  .action(async () => {
    ensureConfigured();
    const { runSync } = await import("./commands.js");
    await runSync();
  });

program
  .command("link")
  .description("Link a new financial account")
  .action(async () => {
    ensureConfigured();
    if (!canLinkAnyProvider()) {
      console.error("No banking provider is configured. Run 'ray setup' to add your Plaid and/or Bridge credentials.");
      process.exit(1);
    }
    const { runLink } = await import("./commands.js");
    await runLink();
  });

program
  .command("add")
  .description("Add a manual account (home, car, crypto, etc.)")
  .action(async () => {
    ensureConfigured();
    const { runAdd } = await import("./commands.js");
    await runAdd();
  });

program
  .command("remove")
  .description("Remove a linked bank or manual account")
  .action(async () => {
    ensureConfigured();
    const { runRemove } = await import("./commands.js");
    await runRemove();
  });

program
  .command("accounts")
  .description("Show accounts and balances")
  .action(async () => {
    ensureConfigured();
    const { showAccounts } = await import("./commands.js");
    await showAccounts();
  });

program
  .command("status")
  .description("Show financial overview")
  .action(async () => {
    ensureConfigured();
    const { showStatus } = await import("./commands.js");
    showStatus();
  });

program
  .command("transactions")
  .description("Show recent transactions")
  .option("-n, --limit <number>", "Number of transactions", "20")
  .option("-c, --category <category>", "Filter by category")
  .option("-m, --merchant <name>", "Filter by merchant")
  .action(async (opts) => {
    ensureConfigured();
    const { showTransactions } = await import("./commands.js");
    showTransactions({ limit: Number(opts.limit), category: opts.category, merchant: opts.merchant });
  });

program
  .command("spending")
  .description("Show spending breakdown")
  .argument("[period]", "Period: this_month, last_month, last_30, last_90", "this_month")
  .action(async (period) => {
    ensureConfigured();
    const { showSpending } = await import("./commands.js");
    await showSpending(period);
  });

program
  .command("budgets")
  .description("Show budget statuses")
  .action(async () => {
    ensureConfigured();
    const { showBudgets } = await import("./commands.js");
    showBudgets();
  });

program
  .command("goals")
  .description("Show financial goals")
  .action(async () => {
    ensureConfigured();
    const { showGoals } = await import("./commands.js");
    showGoals();
  });

program
  .command("score")
  .description("Show daily financial score and streaks")
  .action(async () => {
    ensureConfigured();
    const { showScore } = await import("./commands.js");
    showScore();
  });

program
  .command("alerts")
  .description("Show financial alerts")
  .action(async () => {
    ensureConfigured();
    const { showAlerts } = await import("./commands.js");
    showAlerts();
  });

program
  .command("bills")
  .description("Show upcoming bills")
  .option("-d, --days <number>", "Number of days ahead", "7")
  .action(async (opts) => {
    ensureConfigured();
    const { showBills } = await import("./commands.js");
    showBills(Number(opts.days));
  });

program
  .command("recap")
  .description("Monthly spending recap")
  .argument("[period]", "Period: this_month, last_month", "last_month")
  .action(async (period) => {
    ensureConfigured();
    const { showRecap } = await import("./commands.js");
    showRecap(period);
  });

program
  .command("export")
  .description("Export user data (goals, budgets, memories, context) to a backup file")
  .argument("[path]", "Output file path", undefined)
  .action(async (path) => {
    ensureConfigured();
    const { runExport } = await import("./backup.js");
    runExport(path);
  });

program
  .command("import")
  .description("Restore user data from a backup file")
  .argument("<path>", "Backup file path")
  .action(async (path) => {
    ensureConfigured();
    const { runImport } = await import("./backup.js");
    runImport(path);
  });

program
  .command("import-apple")
  .description("Import Apple Card transactions from an Apple CSV export")
  .argument("<path>", "Path to Apple Card CSV")
  .option("-b, --balance <amount>", "Current balance on the card (what you owe)")
  .option("-l, --limit <amount>", "Credit limit")
  .option("--apr <percent>", "Annual percentage rate (e.g. 22.24). Persisted across re-imports — a re-run without --apr keeps the prior value.")
  .option("--replace-range", "Delete existing Apple Card rows in the CSV's date range before inserting")
  .option("--yes", "Skip --replace-range confirmation prompt (required in non-TTY mode)")
  .option("--dry-run", "Parse and summarize without writing to the database")
  .action(async (path, opts) => {
    ensureConfigured();
    const { runImportApple } = await import("./commands.js");
    await runImportApple(path, opts);
  });

program
  .command("billing", { hidden: true })
  .description("Retired: the hosted Ray subscription no longer exists")
  .action(() => {
    console.log("The hosted version of Ray was retired. There is no subscription to manage; Ray runs on your own keys.");
  });

program
  .command("update")
  .description("Update Ray to the latest version")
  .action(async () => {
    const { runUpdate } = await import("./updater.js");
    await runUpdate(version);
  });

program
  .command("doctor")
  .description("Check system health")
  .action(async () => {
    const { runDoctor } = await import("./doctor.js");
    await runDoctor();
  });

program
  .command("demo")
  .description("Seed a demo database with realistic fake data")
  .action(async () => {
    const demoPath = resolve(homedir(), ".ray", "data", "demo.db");
    const { seedDemoDb } = await import("../demo/seed.js");
    seedDemoDb(demoPath);
  });


function ensureConfigured(): void {
  if (isDemoMode) return;
  if (!isConfigured() && !isLegacyManagedConfig()) {
    console.error("Ray is not configured. Run 'ray setup' first.");
    process.exit(1);
  }
}

// Custom help screen
program.configureHelp({
  formatHelp: () => helpScreen([
    { name: "setup", desc: "Configure Ray (API keys, preferences)" },
    { name: "link", desc: "Link a new financial account" },
    { name: "add", desc: "Add a manual account (home, car, crypto, etc.)" },
    { name: "remove", desc: "Remove a linked bank or manual account" },
    { name: "sync", desc: "Sync transactions from linked banks" },
    { name: "accounts", desc: "Show accounts and balances" },
    { name: "status", desc: "Show financial overview" },
    { name: "transactions", desc: "Show recent transactions" },
    { name: "spending", desc: "Show spending breakdown" },
    { name: "budgets", desc: "Show budget statuses" },
    { name: "goals", desc: "Show financial goals" },
    { name: "score", desc: "Show daily financial score and streaks" },
    { name: "alerts", desc: "Show financial alerts" },
    { name: "bills", desc: "Show upcoming bills" },
    { name: "recap", desc: "Monthly spending recap" },
    { name: "export", desc: "Export data to a backup file" },
    { name: "import", desc: "Restore data from a backup file" },
    { name: "import-apple", desc: "Import Apple Card transactions from a CSV export" },
    { name: "update", desc: "Update Ray to the latest version" },
    { name: "doctor", desc: "Check system health" },
    { name: "demo", desc: "Seed a demo database with fake data" },
  ]),
});

import("./updater.js").then(m => m.checkForUpdate(version)).catch(() => {});

program.parse();
