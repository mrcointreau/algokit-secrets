import logging
from unittest.mock import MagicMock, patch

import pytest

from algokit_secrets._errors import VaultFieldNotFoundError
from algokit_secrets.providers.hashicorp._from_vault import from_vault


def _make_algorand():
    algorand = MagicMock()
    algorand.account.from_mnemonic.return_value = {"addr": "ALGO_ADDR", "signer": object()}
    return algorand


@patch("algokit_secrets.providers.hashicorp._from_vault.VaultKvClient")
class TestFromVault:
    def test_happy_path(self, MockClient):
        instance = MockClient.return_value
        instance.read_secret.return_value = {"mnemonic": "word1 word2 word3"}
        instance.check_health.return_value = {"ttl": 3600, "expire_time": "2025-01-01T00:00:00Z"}

        algorand = _make_algorand()
        result = from_vault(algorand, path="algorand/acc", token="tok")

        instance.read_secret.assert_called_once_with("algorand/acc")
        algorand.account.from_mnemonic.assert_called_once_with(mnemonic="word1 word2 word3")
        assert result == algorand.account.from_mnemonic.return_value

    def test_missing_mnemonic_key_raises(self, MockClient):
        instance = MockClient.return_value
        instance.read_secret.return_value = {"other_key": "value"}
        instance.check_health.return_value = {"ttl": 3600, "expire_time": "2025-01-01T00:00:00Z"}

        with pytest.raises(VaultFieldNotFoundError):
            from_vault(_make_algorand(), path="algo/acc", token="tok")

    def test_custom_mnemonic_key(self, MockClient):
        instance = MockClient.return_value
        instance.read_secret.return_value = {"custom_key": "my mnemonic"}
        instance.check_health.return_value = {"ttl": 3600, "expire_time": "2025-01-01T00:00:00Z"}

        algorand = _make_algorand()
        from_vault(algorand, path="algo/acc", token="tok", mnemonic_key="custom_key")
        algorand.account.from_mnemonic.assert_called_once_with(mnemonic="my mnemonic")

    def test_warns_when_ttl_below_threshold(self, MockClient, caplog):
        instance = MockClient.return_value
        instance.read_secret.return_value = {"mnemonic": "word1 word2"}
        instance.check_health.return_value = {"ttl": 30, "expire_time": "2025-01-01T00:00:00Z"}

        with caplog.at_level(logging.WARNING, logger="algokit_secrets"):
            from_vault(_make_algorand(), path="algo/acc", token="tok")

        assert any("TTL is 30s" in r.message for r in caplog.records)

    def test_no_warning_when_ttl_above_threshold(self, MockClient, caplog):
        instance = MockClient.return_value
        instance.read_secret.return_value = {"mnemonic": "word1 word2"}
        instance.check_health.return_value = {"ttl": 3600, "expire_time": "2025-01-01T00:00:00Z"}

        with caplog.at_level(logging.WARNING, logger="algokit_secrets"):
            from_vault(_make_algorand(), path="algo/acc", token="tok")

        assert not any("TTL" in r.message for r in caplog.records)

    def test_skips_health_check_when_threshold_is_zero(self, MockClient):
        instance = MockClient.return_value
        instance.read_secret.return_value = {"mnemonic": "word1 word2"}

        from_vault(_make_algorand(), path="algo/acc", token="tok", ttl_warning_threshold=0)
        instance.check_health.assert_not_called()

    def test_ttl_check_error_silently_caught(self, MockClient):
        instance = MockClient.return_value
        instance.check_health.side_effect = Exception("permission denied")
        instance.read_secret.return_value = {"mnemonic": "word1 word2"}

        algorand = _make_algorand()
        from_vault(algorand, path="algo/acc", token="tok")

        instance.read_secret.assert_called_once_with("algo/acc")
        algorand.account.from_mnemonic.assert_called_once()
