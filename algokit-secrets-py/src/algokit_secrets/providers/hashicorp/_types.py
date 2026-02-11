from __future__ import annotations

from dataclasses import dataclass


@dataclass
class VaultConfig:
    """Configuration for connecting to HashiCorp Vault."""

    url: str | None = None
    """Vault server URL. Defaults to VAULT_ADDR env or http://127.0.0.1:8200"""

    token: str | None = None
    """Vault auth token. Defaults to VAULT_TOKEN env"""

    mount: str = "secret"
    """KV v2 mount path. Defaults to "secret"."""

    namespace: str | None = None
    """Vault Enterprise namespace."""
