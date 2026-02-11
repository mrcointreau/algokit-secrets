import type { AlgorandClient } from "@algorandfoundation/algokit-utils";

import { VaultFieldNotFoundError } from "../../errors.js";
import { VaultKvClient } from "./client.js";
import type { VaultAccountOptions } from "./types.js";

const DEFAULT_TTL_WARNING_THRESHOLD = 60;

/**
 * Fetch an Algorand mnemonic from HashiCorp Vault KV v2 and register
 * the account with `algorand.account.fromMnemonic()`.
 *
 * @param algorand - An AlgorandClient instance.
 * @param options - Vault account options.
 * @param options.path - KV v2 secret path (e.g. "algorand/myaccount").
 * @param options.mnemonicKey - Field name within secret data that holds the mnemonic.
 * @param options.ttlWarningThreshold - Warn if token TTL is below this many seconds. 0 disables.
 * @param options.url - Vault server URL (defaults to VAULT_ADDR env or http://127.0.0.1:8200).
 * @param options.token - Vault auth token (defaults to VAULT_TOKEN env).
 * @param options.mount - KV v2 mount path.
 * @param options.namespace - Vault Enterprise namespace.
 * @returns The same `AddressWithTransactionSigner` that `fromMnemonic` returns.
 */
export async function fromVault(algorand: AlgorandClient, options: VaultAccountOptions) {
  const { path, mnemonicKey = "mnemonic", ttlWarningThreshold = DEFAULT_TTL_WARNING_THRESHOLD, ...config } = options;

  const client = new VaultKvClient(config);

  // Vault-specific TTL warning check
  if (ttlWarningThreshold > 0) {
    try {
      const info = await client.checkHealth();
      if (info !== null) {
        if (info.ttl < ttlWarningThreshold) {
          console.warn(
            `[algokit-secrets] Provider token TTL is ${info.ttl}s (threshold: ${ttlWarningThreshold}s). Consider renewing.`,
          );
        }
      }
    } catch {
      // Non-fatal
    }
  }

  const secretData = await client.readSecret(path);
  const mnemonic = secretData[mnemonicKey];

  if (!mnemonic) {
    throw new VaultFieldNotFoundError(path, mnemonicKey);
  }

  return algorand.account.fromMnemonic(mnemonic);
}
