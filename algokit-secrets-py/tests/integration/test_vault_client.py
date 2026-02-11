from __future__ import annotations

import pytest

from algokit_secrets._errors import VaultPathNotFoundError, VaultTokenExpiredError
from algokit_secrets.providers.hashicorp._client import VaultKvClient
from algokit_secrets.providers.hashicorp._types import VaultConfig

from .conftest import TEST_MNEMONIC

pytestmark = pytest.mark.integration


class TestVaultKvClientIntegration:
    def _make_client(self, vault_server: dict, *, token: str | None = None) -> VaultKvClient:
        return VaultKvClient(
            VaultConfig(
                url=vault_server["url"],
                token=token or vault_server["token"],
            )
        )

    def test_read_secret_returns_correct_data(self, vault_server):
        client = self._make_client(vault_server)
        data = client.read_secret("algorand/test-account")
        assert data == {"mnemonic": TEST_MNEMONIC}

    def test_read_secret_not_found(self, vault_server):
        client = self._make_client(vault_server)
        with pytest.raises(VaultPathNotFoundError):
            client.read_secret("does/not/exist")

    def test_read_secret_bad_token(self, vault_server):
        client = self._make_client(vault_server, token="bad-token")
        with pytest.raises(VaultTokenExpiredError):
            client.read_secret("algorand/test-account")

    def test_lookup_token_returns_ttl(self, vault_server):
        client = self._make_client(vault_server)
        result = client.lookup_token()
        assert result["ttl"] >= 0
        assert "expire_time" in result

    def test_lookup_token_bad_token(self, vault_server):
        client = self._make_client(vault_server, token="bad-token")
        with pytest.raises(VaultTokenExpiredError):
            client.lookup_token()
