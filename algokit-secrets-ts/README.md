# algokit-secrets (TypeScript)

Fetch Algorand mnemonics from secret providers and return [AlgoKit](https://github.com/algorandfoundation/algokit-utils-ts)-compatible signers.

**Stop storing mnemonics in `.env` files.** Use a secrets provider to manage them securely and `algokit-secrets` to retrieve them in your code.

## Supported providers

| Provider                                        | Import path                           | Docs                                        |
| ----------------------------------------------- | ------------------------------------- | ------------------------------------------- |
| [HashiCorp Vault](https://www.vaultproject.io/) | `algokit-secrets/providers/hashicorp` | [README](src/providers/hashicorp/README.md) |

## Installation

```bash
npm install algokit-secrets
```

Peer dependency: `@algorandfoundation/algokit-utils >= 10.0.0`

## Quick start

```typescript
import { AlgorandClient } from "@algorandfoundation/algokit-utils";

// Import from the provider you need
import { fromVault } from "algokit-secrets/providers/hashicorp";

const algorand = AlgorandClient.defaultLocalNet();

const account = await fromVault(algorand, {
  path: "algorand/myaccount",
});
// account is an AddressWithTransactionSigner — use it like any other AlgoKit account
```

See provider-specific READMEs for full configuration and setup instructions.

## Errors

All provider errors extend `VaultError` (provider-scoped base class):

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

## Examples

See the [examples/](examples/README.md) directory for runnable demos using testcontainers.

## Running tests

```bash
npm test
```

Unit tests use [Vitest](https://vitest.dev/) with mocked HTTP — no Vault server required.

## License

MIT
