"""Basic example: fetch an Algorand account from HashiCorp Vault."""

from __future__ import annotations

from _helpers import VAULT_ROOT_TOKEN, start_vault
from algokit_utils import AlgorandClient

from algokit_secrets.providers import from_vault


def main() -> None:
    # No network connection needed — from_mnemonic is pure local crypto.
    algorand = AlgorandClient.default_localnet()

    container, vault_url = start_vault()
    try:
        result = from_vault(
            algorand,
            path="algorand/test-account",
            url=vault_url,
            token=VAULT_ROOT_TOKEN,
        )
        print(f"Account address: {result.addr}")
        print("from_vault() succeeded!")
    finally:
        container.stop()


if __name__ == "__main__":
    main()
