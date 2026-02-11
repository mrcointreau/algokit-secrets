from unittest.mock import MagicMock, patch

import httpx
import pytest

from algokit_secrets._errors import (
    VaultConnectionError,
    VaultPathNotFoundError,
    VaultTokenExpiredError,
)
from algokit_secrets.providers.hashicorp._client import VaultKvClient
from algokit_secrets.providers.hashicorp._types import VaultConfig


class TestVaultKvClientConstructor:
    def test_uses_explicit_config(self):
        client = VaultKvClient(VaultConfig(url="http://custom:1234", token="my-token", mount="kv"))
        assert client is not None

    def test_falls_back_to_env_vars(self, monkeypatch):
        monkeypatch.setenv("VAULT_ADDR", "http://env-vault:8200")
        monkeypatch.setenv("VAULT_TOKEN", "env-token")
        client = VaultKvClient()
        assert client is not None

    def test_defaults_url(self, monkeypatch):
        monkeypatch.delenv("VAULT_ADDR", raising=False)
        monkeypatch.setenv("VAULT_TOKEN", "tok")
        client = VaultKvClient()
        assert client is not None

    def test_raises_when_no_token(self, monkeypatch):
        monkeypatch.delenv("VAULT_TOKEN", raising=False)
        with pytest.raises(ValueError, match="Vault token is required"):
            VaultKvClient(VaultConfig(url="http://localhost:8200"))

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_strips_trailing_slash(self, mock_get):
        mock_get.return_value = MagicMock(
            status_code=200,
            json=lambda: {"data": {"data": {"k": "v"}}},
        )
        client = VaultKvClient(VaultConfig(url="http://localhost:8200///", token="tok"))
        client.read_secret("test")
        url_called = mock_get.call_args[0][0]
        assert url_called.startswith("http://localhost:8200/v1/")

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_includes_namespace_header(self, mock_get):
        mock_get.return_value = MagicMock(
            status_code=200,
            json=lambda: {"data": {"data": {"k": "v"}}},
        )
        client = VaultKvClient(VaultConfig(token="tok", namespace="admin"))
        client.read_secret("test")
        headers = mock_get.call_args[1]["headers"]
        assert headers["X-Vault-Namespace"] == "admin"


class TestReadSecret:
    def _make_client(self, mount="secret"):
        return VaultKvClient(VaultConfig(url="http://vault:8200", token="test-token", mount=mount))

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_returns_parsed_data(self, mock_get):
        secret_data = {"mnemonic": "word1 word2"}
        mock_get.return_value = MagicMock(
            status_code=200,
            json=lambda: {"data": {"data": secret_data, "metadata": {}}},
        )
        result = self._make_client().read_secret("algorand/myaccount")
        assert result == secret_data

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_sends_correct_url_and_headers(self, mock_get):
        mock_get.return_value = MagicMock(
            status_code=200,
            json=lambda: {"data": {"data": {}, "metadata": {}}},
        )
        self._make_client(mount="kv").read_secret("my/path")
        mock_get.assert_called_once_with(
            "http://vault:8200/v1/kv/data/my/path",
            headers={"X-Vault-Token": "test-token"},
        )

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_raises_token_expired_on_403(self, mock_get):
        mock_get.return_value = MagicMock(status_code=403)
        with pytest.raises(VaultTokenExpiredError):
            self._make_client().read_secret("test")

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_raises_secret_not_found_on_404(self, mock_get):
        mock_get.return_value = MagicMock(status_code=404)
        with pytest.raises(VaultPathNotFoundError):
            self._make_client().read_secret("missing/path")

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_raises_connection_error_on_connect_failure(self, mock_get):
        mock_get.side_effect = httpx.ConnectError("connection refused")
        with pytest.raises(VaultConnectionError):
            self._make_client().read_secret("test")


class TestLookupToken:
    def _make_client(self):
        return VaultKvClient(VaultConfig(url="http://vault:8200", token="test-token"))

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_returns_ttl_and_expire_time(self, mock_get):
        mock_get.return_value = MagicMock(
            status_code=200,
            json=lambda: {
                "data": {"ttl": 3600, "expire_time": "2025-01-01T00:00:00Z", "policies": []},
            },
        )
        result = self._make_client().lookup_token()
        assert result == {"ttl": 3600, "expire_time": "2025-01-01T00:00:00Z"}

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_raises_token_expired_on_403(self, mock_get):
        mock_get.return_value = MagicMock(status_code=403)
        with pytest.raises(VaultTokenExpiredError):
            self._make_client().lookup_token()

    @patch("algokit_secrets.providers.hashicorp._client.httpx.get")
    def test_raises_connection_error_on_connect_failure(self, mock_get):
        mock_get.side_effect = httpx.ConnectError("connection refused")
        with pytest.raises(VaultConnectionError):
            self._make_client().lookup_token()
