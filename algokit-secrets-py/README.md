# algokit-secrets (Python)

Fetch Algorand mnemonics from secret providers and return [AlgoKit](https://github.com/algorandfoundation/algokit-utils-py)-compatible signers.

**Stop storing mnemonics in `.env` files.** Use a secrets provider to manage them securely and `algokit-secrets` to retrieve them in your code.

## Supported providers

| Provider | Import path | Docs |
| --- | --- | --- |
| [HashiCorp Vault](https://www.vaultproject.io/) | `algokit_secrets.providers.hashicorp` | [README](src/algokit_secrets/providers/hashicorp/README.md) |

## Installation

```bash
pip install algokit-secrets
```

Requires: Python >= 3.10, `httpx >= 0.27`

See provider-specific READMEs for usage, configuration, and API docs.

## Examples

See the [examples/](examples/README.md) directory for runnable demos using testcontainers.

## Running tests

```bash
uv run pytest -v
```

Unit tests use [pytest](https://docs.pytest.org/) with mocked HTTP — no Vault server required.

Integration tests spin up a real Vault instance via [testcontainers](https://testcontainers.com/) (requires Docker):

```bash
uv run pytest -m integration
```

## License

MIT
