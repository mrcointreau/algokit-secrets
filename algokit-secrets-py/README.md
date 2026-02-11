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

## Quick start

```python
from algokit_utils import AlgorandClient

# Import from the provider you need
from algokit_secrets.providers import from_vault

algorand = AlgorandClient.default_localnet()

account = from_vault(
    algorand,
    path="algorand/myaccount",
)
# account is an AddressWithSigners — use it like any other AlgoKit account
```

See provider-specific READMEs for full configuration and setup instructions.

## Errors

All provider errors extend `VaultError` (provider-scoped base class):

| Error | When |
| --- | --- |
| `VaultConnectionError` | Cannot connect to Vault server |
| `VaultTokenExpiredError` | Token is expired or invalid (HTTP 403) |
| `VaultPathNotFoundError` | Secret path does not exist (HTTP 404) |
| `VaultFieldNotFoundError` | Secret exists but requested field is absent |

```python
from algokit_secrets.providers import from_vault, VaultTokenExpiredError

try:
    account = from_vault(algorand, path="algorand/myaccount")
except VaultTokenExpiredError:
    print("Renew your Vault token")
```

## Examples

See the [examples/](examples/README.md) directory for runnable demos using testcontainers.

## Running tests

```bash
uv run pytest -v
```

Unit tests use [pytest](https://docs.pytest.org/) with mocked HTTP — no Vault server required.

## License

MIT
