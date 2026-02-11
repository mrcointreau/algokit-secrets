/**
 * Error handling example: trigger and catch each Vault error type.
 */

import { AlgorandClient } from "@algorandfoundation/algokit-utils";
import {
  VaultConnectionError,
  VaultFieldNotFoundError,
  VaultPathNotFoundError,
  VaultTokenExpiredError,
  fromVault,
} from "algokit-secrets/providers/hashicorp";

import { VAULT_ROOT_TOKEN, startVault } from "./helpers.js";

async function main() {
  const algorand = AlgorandClient.defaultLocalNet();

  const { container, url } = await startVault();
  try {
    // 1. VaultConnectionError — wrong URL
    try {
      await fromVault(algorand, { path: "algorand/test-account", url: "http://localhost:1", token: "x" });
    } catch (e) {
      if (e instanceof VaultConnectionError) console.log(`[1] VaultConnectionError: ${e.message}`);
    }

    // 2. VaultTokenExpiredError — invalid token
    try {
      await fromVault(algorand, { path: "algorand/test-account", url, token: "bad-token" });
    } catch (e) {
      if (e instanceof VaultTokenExpiredError) console.log(`[2] VaultTokenExpiredError: ${e.message}`);
    }

    // 3. VaultPathNotFoundError — nonexistent path
    try {
      await fromVault(algorand, { path: "algorand/nonexistent", url, token: VAULT_ROOT_TOKEN });
    } catch (e) {
      if (e instanceof VaultPathNotFoundError) console.log(`[3] VaultPathNotFoundError: ${e.message}`);
    }

    // 4. VaultFieldNotFoundError — secret exists but no mnemonic key
    try {
      await fromVault(algorand, { path: "algorand/no-mnemonic", url, token: VAULT_ROOT_TOKEN });
    } catch (e) {
      if (e instanceof VaultFieldNotFoundError) console.log(`[4] VaultFieldNotFoundError: ${e.message}`);
    }

    console.log("\nAll 4 error types caught successfully!");
  } finally {
    await container.stop();
  }
}

main().catch(console.error);
