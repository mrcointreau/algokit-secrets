/**
 * Basic example: fetch an Algorand account from HashiCorp Vault.
 */

import { AlgorandClient } from "@algorandfoundation/algokit-utils";
import { fromVault } from "algokit-secrets/providers/hashicorp";

import { VAULT_ROOT_TOKEN, startVault } from "./helpers.js";

async function main() {
  // No network connection needed — fromMnemonic is pure local crypto.
  const algorand = AlgorandClient.defaultLocalNet();

  const { container, url } = await startVault();
  try {
    const result = await fromVault(algorand, {
      path: "algorand/test-account",
      url,
      token: VAULT_ROOT_TOKEN,
    });

    console.log(`Account address: ${result.addr}`);
    console.log("fromVault() succeeded!");
  } finally {
    await container.stop();
  }
}

main().catch(console.error);
