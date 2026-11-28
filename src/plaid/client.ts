import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";
import { config } from "../config.js";

function buildPlaidConfig(): Configuration {
  return new Configuration({
    basePath: PlaidEnvironments[config.plaidEnv],
    baseOptions: {
      headers: {
        "PLAID-CLIENT-ID": config.plaidClientId,
        "PLAID-SECRET": config.plaidSecret,
      },
    },
  });
}

export const plaidClient = new PlaidApi(buildPlaidConfig());
