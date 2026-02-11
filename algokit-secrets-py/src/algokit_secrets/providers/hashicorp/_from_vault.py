from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from ..._errors import VaultFieldNotFoundError
from ._client import VaultKvClient
from ._types import VaultConfig

if TYPE_CHECKING:
    from algokit_utils import AlgorandClient

logger = logging.getLogger("algokit_secrets")

_DEFAULT_TTL_WARNING_THRESHOLD = 60


def from_vault(
    algorand: AlgorandClient,
    *,
    path: str,
    mnemonic_key: str = "mnemonic",
    ttl_warning_threshold: int = _DEFAULT_TTL_WARNING_THRESHOLD,
    url: str | None = None,
    token: str | None = None,
    mount: str = "secret",
    namespace: str | None = None,
):
    """Fetch an Algorand mnemonic from HashiCorp Vault KV v2 and register
    the account with ``algorand.account.from_mnemonic()``.

    Args:
        algorand: An AlgorandClient instance.
        path: KV v2 secret path (e.g. ``"algorand/myaccount"``).
        mnemonic_key: Field name within secret data that holds the mnemonic.
        ttl_warning_threshold: Warn if token TTL is below this many seconds. 0 disables.
        url: Vault server URL (defaults to ``VAULT_ADDR`` env or ``http://127.0.0.1:8200``).
        token: Vault auth token (defaults to ``VAULT_TOKEN`` env).
        mount: KV v2 mount path.
        namespace: Vault Enterprise namespace.

    Returns:
        The ``AddressWithSigners`` returned by ``algorand.account.from_mnemonic()``.
    """
    config = VaultConfig(url=url, token=token, mount=mount, namespace=namespace)
    client = VaultKvClient(config)

    # Vault-specific TTL warning check
    if ttl_warning_threshold > 0:
        try:
            info = client.check_health()
            if info is not None:
                ttl = int(info["ttl"])  # type: ignore[arg-type]
                if ttl < ttl_warning_threshold:
                    logger.warning(
                        "[algokit-secrets] Provider token TTL is %ds (threshold: %ds). Consider renewing.",
                        ttl,
                        ttl_warning_threshold,
                    )
        except Exception:
            pass  # Non-fatal

    secret_data = client.read_secret(path)
    mnemonic = secret_data.get(mnemonic_key)

    if not mnemonic:
        raise VaultFieldNotFoundError(path, mnemonic_key)

    return algorand.account.from_mnemonic(mnemonic=mnemonic)
