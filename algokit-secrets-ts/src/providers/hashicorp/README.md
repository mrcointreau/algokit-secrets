# HashiCorp Vault Provider

Fetch Algorand mnemonics from [HashiCorp Vault](https://www.vaultproject.io/) KV v2 and return AlgoKit-compatible signers.

```typescript
import { fromVault } from "algokit-secrets/providers/hashicorp";
```

## Setting up Vault

You need a running Vault server and a mnemonic stored in it. There are several ways to get started.

### Install Vault

Choose one:

| Method               | Command                                                                      |
| -------------------- | ---------------------------------------------------------------------------- |
| **macOS (Homebrew)** | `brew tap hashicorp/tap && brew install hashicorp/tap/vault`                 |
| **Linux**            | See [Install Vault](https://developer.hashicorp.com/vault/install)           |
| **Windows**          | See [Install Vault](https://developer.hashicorp.com/vault/install)           |
| **Docker**           | `docker run --cap-add=IPC_LOCK -p 8200:8200 hashicorp/vault server -dev`     |
| **HashiCorp Cloud**  | [HCP Vault Dedicated](https://developer.hashicorp.com/vault/tutorials/cloud) |

### Start a dev server

For local development, run Vault in dev mode (in-memory, no setup needed):

```bash
vault server -dev -dev-root-token-id=dev-root-token
```

This starts Vault at `http://127.0.0.1:8200` with:

- Root token: `dev-root-token` (or whatever value you pass)
- KV v2 secret engine enabled at `secret/` by default
- No TLS (fine for local dev)

> **Note:** Dev mode is in-memory only. All data is lost when the server stops. For persistent storage, see [Vault deployment guides](https://developer.hashicorp.com/vault/tutorials/getting-started/getting-started-deploy).

### Store a mnemonic

Set your Vault address and token:

```bash
export VAULT_ADDR=http://127.0.0.1:8200
export VAULT_TOKEN=dev-root-token
```

Then store your Algorand mnemonic:

```bash
vault kv put secret/algorand/myaccount mnemonic="abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"
```

Verify it was stored:

```bash
vault kv get secret/algorand/myaccount
```

You can also use the **Vault UI** at `http://127.0.0.1:8200/ui` — sign in with your token and navigate to `secret/algorand/myaccount` to view or edit.

## Quick start

```bash
export VAULT_ADDR=http://127.0.0.1:8200
export VAULT_TOKEN=dev-root-token
```

```typescript
import { AlgorandClient } from "@algorandfoundation/algokit-utils";
import { fromVault } from "algokit-secrets/providers/hashicorp";

const algorand = AlgorandClient.defaultLocalNet();

// Uses VAULT_ADDR and VAULT_TOKEN from environment
const account = await fromVault(algorand, {
  path: "algorand/myaccount",
});

// account is an AddressWithTransactionSigner — use it like any other AlgoKit account
```

## API reference

### `fromVault(algorand, options)`

High-level function that fetches a mnemonic from Vault and registers it as an AlgoKit account.

```typescript
const account = await fromVault(algorand, {
  path: "algorand/myaccount", // Required — KV v2 secret path
  mnemonicKey: "mnemonic", // Field name in the secret (default: "mnemonic")
  ttlWarningThreshold: 60, // Warn if token TTL < N seconds (default: 60, 0 to disable)
  mount: "secret", // KV v2 mount path (default: "secret")
  namespace: "admin", // Vault Enterprise namespace (optional)
});
```

**Returns:** `AddressWithTransactionSigner` — the same type returned by `algorand.account.fromMnemonic()`.

### `VaultKvClient`

Lower-level client for reading secrets and checking token status.

```typescript
import { VaultKvClient } from "algokit-secrets/providers/hashicorp";

const client = new VaultKvClient({
  mount: "secret",
  namespace: "admin", // optional
});

// Read a secret
const data = await client.readSecret("algorand/myaccount");
// data = { mnemonic: "word1 word2 ..." }

// Check token TTL
const { ttl, expireTime } = await client.lookupToken();
```

### Configuration

`VaultKvClient` and `fromVault` accept these config options:

| Option      | Env var fallback | Default                 |
| ----------- | ---------------- | ----------------------- |
| `url`       | `VAULT_ADDR`     | `http://127.0.0.1:8200` |
| `token`     | `VAULT_TOKEN`    | _(required)_            |
| `mount`     | —                | `secret`                |
| `namespace` | —                | _(none)_                |

### Environment variables

| Variable      | Description                                        |
| ------------- | -------------------------------------------------- |
| `VAULT_ADDR`  | Vault server URL (used when `url` is not passed)   |
| `VAULT_TOKEN` | Vault auth token (used when `token` is not passed) |

## Errors

All errors extend `VaultError` (base class):

| Error                     | When                                        |
| ------------------------- | ------------------------------------------- |
| `VaultConnectionError`    | Cannot connect to Vault server              |
| `VaultTokenExpiredError`  | Token is expired or invalid (HTTP 403)      |
| `VaultPathNotFoundError`  | Secret path does not exist (HTTP 404)       |
| `VaultFieldNotFoundError` | Secret exists but requested field is absent |

```typescript
import { VaultConnectionError, VaultTokenExpiredError } from "algokit-secrets/providers/hashicorp";

try {
  const account = await fromVault(algorand, { path: "algorand/myaccount" });
} catch (err) {
  if (err instanceof VaultTokenExpiredError) {
    console.error("Renew your Vault token");
  }
}
```
