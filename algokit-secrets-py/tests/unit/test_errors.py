from algokit_secrets._errors import (
    VaultConnectionError,
    VaultError,
    VaultFieldNotFoundError,
    VaultPathNotFoundError,
    VaultTokenExpiredError,
)


class TestVaultError:
    def test_is_exception(self):
        err = VaultError("test")
        assert isinstance(err, Exception)

    def test_message(self):
        err = VaultError("test message")
        assert str(err) == "test message"


class TestVaultConnectionError:
    def test_is_vault_error(self):
        err = VaultConnectionError("http://localhost:8200")
        assert isinstance(err, VaultError)
        assert isinstance(err, Exception)

    def test_includes_url_in_message(self):
        err = VaultConnectionError("http://myvault:8200")
        assert "http://myvault:8200" in str(err)

    def test_stores_cause(self):
        cause = ConnectionError("connection refused")
        err = VaultConnectionError("http://localhost:8200", cause)
        assert err.__cause__ is cause


class TestVaultTokenExpiredError:
    def test_is_vault_error(self):
        err = VaultTokenExpiredError()
        assert isinstance(err, VaultError)

    def test_message_contains_403(self):
        err = VaultTokenExpiredError()
        assert "403" in str(err)


class TestVaultPathNotFoundError:
    def test_is_vault_error(self):
        err = VaultPathNotFoundError("my/secret")
        assert isinstance(err, VaultError)

    def test_includes_path_in_message(self):
        err = VaultPathNotFoundError("algorand/myaccount")
        assert "algorand/myaccount" in str(err)
        assert "404" in str(err)


class TestVaultFieldNotFoundError:
    def test_is_vault_error(self):
        err = VaultFieldNotFoundError("my/secret", "mnemonic")
        assert isinstance(err, VaultError)
        assert isinstance(err, Exception)

    def test_includes_path_and_field_in_message(self):
        err = VaultFieldNotFoundError("algorand/myaccount", "my_key")
        assert "algorand/myaccount" in str(err)
        assert "my_key" in str(err)
