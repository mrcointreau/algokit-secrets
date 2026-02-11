from __future__ import annotations

import os

import httpx

from ..._errors import (
    VaultConnectionError,
    VaultPathNotFoundError,
    VaultTokenExpiredError,
)
from ._types import VaultConfig


class VaultKvClient:
    """Minimal HTTP client for HashiCorp Vault KV v2 read operations."""

    def __init__(self, config: VaultConfig | None = None) -> None:
        cfg = config or VaultConfig()
        self._url = (cfg.url or os.environ.get("VAULT_ADDR", "http://127.0.0.1:8200")).rstrip("/")
        token = cfg.token or os.environ.get("VAULT_TOKEN")
        if not token:
            raise ValueError("Vault token is required. Set VAULT_TOKEN env or pass config.token")
        self._token = token
        self._mount = cfg.mount
        self._namespace = cfg.namespace

    def _headers(self) -> dict[str, str]:
        h: dict[str, str] = {"X-Vault-Token": self._token}
        if self._namespace:
            h["X-Vault-Namespace"] = self._namespace
        return h

    def read_secret(self, path: str) -> dict[str, str]:
        endpoint = f"{self._url}/v1/{self._mount}/data/{path}"
        try:
            res = httpx.get(endpoint, headers=self._headers())
        except httpx.ConnectError as exc:
            raise VaultConnectionError(self._url, exc) from exc

        if res.status_code == 403:
            raise VaultTokenExpiredError()
        if res.status_code == 404:
            raise VaultPathNotFoundError(path)
        res.raise_for_status()

        return res.json()["data"]["data"]

    def check_health(self) -> dict[str, object] | None:
        """Return token TTL info, or ``None`` on failure."""
        try:
            return self.lookup_token()
        except Exception:
            return None

    def lookup_token(self) -> dict[str, object]:
        endpoint = f"{self._url}/v1/auth/token/lookup-self"
        try:
            res = httpx.get(endpoint, headers=self._headers())
        except httpx.ConnectError as exc:
            raise VaultConnectionError(self._url, exc) from exc

        if res.status_code == 403:
            raise VaultTokenExpiredError()
        res.raise_for_status()

        data = res.json()["data"]
        return {"ttl": data["ttl"], "expire_time": data["expire_time"]}
