import chalk from "chalk";
import { heading } from "./format.js";

export const MANAGED_RETIRED_DATE = "November 17, 2026";

/** Printed to anyone whose config still points at the retired hosted service. */
export function managedRetiredNotice(): string {
  return [
    `\n${heading("Ray Pro has been retired")}\n`,
    `The hosted version of Ray shut down on ${MANAGED_RETIRED_DATE}. Ray is now free and open source, and runs on your own keys.`,
    `Your data in ~/.ray is untouched, but Ray can't reach an AI model or your bank until you switch.\n`,
    `To switch:`,
    `  1. Run ${chalk.bold("ray setup")} and enter your own AI key (Anthropic, OpenAI, Ollama, or any`,
    `     OpenAI-compatible provider) plus Plaid (US/Canada) or Bridge (Europe) credentials.`,
    `  2. Run ${chalk.bold("ray link")} to reconnect your banks. Accounts linked through the hosted`,
    `     service need to be linked again with your own credentials.\n`,
    chalk.dim(`Guides: https://rayfinance.app/guides  |  Docs: https://github.com/cdinnison/ray-finance#quick-start\n`),
  ].join("\n");
}
