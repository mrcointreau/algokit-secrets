# algokit-secrets Python Examples

Self-contained examples organised by provider. Each subfolder uses testcontainers — no external servers required.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (running)
- [uv](https://docs.astral.sh/uv/)

## Setup

```bash
cd algokit-secrets-py/examples
uv sync
```

## Providers

| Provider | Directory | Description |
| --- | --- | --- |
| HashiCorp Vault | [`hashicorp/`](hashicorp/) | Fetch accounts from Vault KV v2 |

### HashiCorp Vault

```bash
uv run python hashicorp/basic.py
uv run python hashicorp/error_handling.py
```
