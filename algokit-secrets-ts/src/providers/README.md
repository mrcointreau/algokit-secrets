# Providers

Each subdirectory implements a secrets provider for `algokit-secrets`.

## Architecture

A provider is a self-contained module that knows how to fetch an Algorand mnemonic from a specific secrets backend and register it as an AlgoKit account.

```
providers/
├── index.ts              # Re-exports all providers
├── hashicorp/            # HashiCorp Vault provider
│   ├── index.ts          # Public API (re-exports)
│   ├── client.ts         # Low-level KV v2 client
│   ├── from-vault.ts     # High-level fromVault() helper
│   └── types.ts          # Provider-specific types
└── <new-provider>/       # Future providers follow the same pattern
```

## Adding a new provider

1. Create a new directory under `providers/` (e.g. `providers/aws/`).
2. Implement at least a high-level `fromX(algorand, options)` function that returns `AddressWithTransactionSigner`.
3. Export the public API from an `index.ts` barrel file.
4. Re-export from `providers/index.ts`.
5. Add a package.json `exports` entry in the root `package.json`:
   ```json
   "./providers/<name>": {
     "types": "./dist/providers/<name>/index.d.ts",
     "import": "./dist/providers/<name>/index.js"
   }
   ```
6. Add a `README.md` inside the provider directory with setup and API docs.

## Re-export convention

`providers/index.ts` re-exports every provider so that `import { ... } from "algokit-secrets"` works as a convenience import. Consumers who want tree-shaking or explicit imports can use the deep path (e.g. `algokit-secrets/providers/hashicorp`).
