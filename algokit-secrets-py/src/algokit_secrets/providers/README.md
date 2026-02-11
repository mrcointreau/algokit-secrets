# Providers

Each subdirectory implements a secrets provider for `algokit-secrets`.

## Architecture

A provider is a self-contained package that knows how to fetch an Algorand mnemonic from a specific secrets backend and register it as an AlgoKit account.

```
providers/
├── __init__.py               # Re-exports all providers
├── hashicorp/                # HashiCorp Vault provider
│   ├── __init__.py           # Public API (re-exports)
│   ├── _client.py            # Low-level KV v2 client
│   ├── _from_vault.py        # High-level from_vault() helper
│   └── _types.py             # Provider-specific types
└── <new_provider>/           # Future providers follow the same pattern
```

## Adding a new provider

1. Create a new package under `providers/` (e.g. `providers/aws/`).
2. Implement at least a high-level `from_x(algorand, *, path, **options)` function that returns `AddressWithSigners`.
3. Export the public API from `__init__.py` with an `__all__` list.
4. Re-export from `providers/__init__.py` using `from .new_provider import *`.
5. Add a `README.md` inside the provider directory with setup and API docs.

## Re-export convention

`providers/__init__.py` re-exports every provider so that `from algokit_secrets import from_vault` works as a convenience import. Consumers who want explicit imports can use `from algokit_secrets.providers.hashicorp import from_vault`.
