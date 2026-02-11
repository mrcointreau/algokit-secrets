export interface VaultConfig {
  /** Vault server URL. Defaults to VAULT_ADDR env or http://127.0.0.1:8200 */
  url?: string;
  /** Vault auth token. Defaults to VAULT_TOKEN env */
  token?: string;
  /** KV v2 mount path. Defaults to "secret" */
  mount?: string;
  /** Vault Enterprise namespace */
  namespace?: string;
}

export interface VaultAccountOptions extends VaultConfig {
  /** KV v2 secret path (e.g. "algorand/myaccount") */
  path: string;
  /** Field name within secret data that holds the mnemonic. Defaults to "mnemonic" */
  mnemonicKey?: string;
  /** Warn if token TTL is below this many seconds. 0 disables. Defaults to 60 */
  ttlWarningThreshold?: number;
}
