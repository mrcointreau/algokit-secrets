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

See provider-specific READMEs for usage, configuration, and API docs.

## Examples

See the [examples/](examples/README.md) directory for runnable demos using testcontainers.

## Running tests

```bash
npm test
```

Unit tests use [Vitest](https://vitest.dev/) with mocked HTTP — no Vault server required.

Integration tests spin up a real Vault instance via [testcontainers](https://testcontainers.com/) (requires Docker):

```bash
npm run test:integration
```

## License

MIT
