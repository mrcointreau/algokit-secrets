"""Error handling example: trigger and catch each Vault error type."""

from __future__ import annotations

from _helpers import VAULT_ROOT_TOKEN, start_vault
from algokit_utils import AlgorandClient

from algokit_secrets.providers import (
    VaultConnectionError,
    VaultFieldNotFoundError,
    VaultPathNotFoundError,
    VaultTokenExpiredError,
    from_vault,
)


def main() -> None:
    algorand = AlgorandClient.default_localnet()

    container, vault_url = start_vault()
    try:
        # 1. VaultConnectionError — wrong URL
        try:
            from_vault(algorand, path="algorand/test-account", url="http://localhost:1", token="x")
        except VaultConnectionError as e:
            print(f"[1] VaultConnectionError: {e}")

        # 2. VaultTokenExpiredError — invalid token
        try:
            from_vault(algorand, path="algorand/test-account", url=vault_url, token="bad-token")
        except VaultTokenExpiredError as e:
            print(f"[2] VaultTokenExpiredError: {e}")

        # 3. VaultPathNotFoundError — nonexistent path
        try:
            from_vault(algorand, path="algorand/nonexistent", url=vault_url, token=VAULT_ROOT_TOKEN)
        except VaultPathNotFoundError as e:
            print(f"[3] VaultPathNotFoundError: {e}")

        # 4. VaultFieldNotFoundError — secret exists but no mnemonic key
        try:
            from_vault(algorand, path="algorand/no-mnemonic", url=vault_url, token=VAULT_ROOT_TOKEN)
        except VaultFieldNotFoundError as e:
            print(f"[4] VaultFieldNotFoundError: {e}")

        print("\nAll 4 error types caught successfully!")
    finally:
        container.stop()


if __name__ == "__main__":
    main()
