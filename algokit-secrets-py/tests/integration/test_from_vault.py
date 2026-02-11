from __future__ import annotations

from unittest.mock import MagicMock

import pytest

from algokit_secrets._errors import VaultFieldNotFoundError
from algokit_secrets.providers.hashicorp._from_vault import from_vault

from .conftest import TEST_MNEMONIC

pytestmark = pytest.mark.integration


def _make_algorand():
    algorand = MagicMock()
    algorand.account.from_mnemonic.return_value = {"addr": "ALGO_ADDR", "signer": object()}
    return algorand


class TestFromVaultIntegration:
    def test_happy_path(self, vault_server):
        algorand = _make_algorand()
        from_vault(
            algorand,
            path="algorand/test-account",
            url=vault_server["url"],
            token=vault_server["token"],
            ttl_warning_threshold=0,
        )
        algorand.account.from_mnemonic.assert_called_once_with(mnemonic=TEST_MNEMONIC)

    def test_missing_mnemonic_key(self, vault_server):
        algorand = _make_algorand()
        with pytest.raises(VaultFieldNotFoundError):
            from_vault(
                algorand,
                path="algorand/no-mnemonic",
                url=vault_server["url"],
                token=vault_server["token"],
                ttl_warning_threshold=0,
            )

    def test_custom_mnemonic_key(self, vault_server):
        algorand = _make_algorand()
        from_vault(
            algorand,
            path="algorand/custom-key",
            url=vault_server["url"],
            token=vault_server["token"],
            mnemonic_key="my_key",
            ttl_warning_threshold=0,
        )
        algorand.account.from_mnemonic.assert_called_once_with(mnemonic=TEST_MNEMONIC)
