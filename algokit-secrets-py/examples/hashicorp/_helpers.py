"""Vault bootstrap helpers for examples (extracted from tests/integration/conftest.py)."""

from __future__ import annotations

import httpx
from testcontainers.core.container import DockerContainer
from testcontainers.core.wait_strategies import HttpWaitStrategy

VAULT_ROOT_TOKEN = "root"
VAULT_PORT = 8200

TEST_MNEMONIC = (
    "abandon abandon abandon abandon abandon abandon abandon abandon "
    "abandon abandon abandon abandon abandon abandon abandon abandon "
    "abandon abandon abandon abandon abandon abandon abandon abandon invest"
)


def seed_secrets(url: str, token: str) -> None:
    """Seed Vault with test secrets."""
    secrets = {
        "algorand/test-account": {"mnemonic": TEST_MNEMONIC},
        "algorand/no-mnemonic": {"other": "value"},
    }
    for path, data in secrets.items():
        res = httpx.put(
            f"{url}/v1/secret/data/{path}",
            headers={"X-Vault-Token": token, "Content-Type": "application/json"},
            json={"data": data},
        )
        res.raise_for_status()


def start_vault() -> tuple[DockerContainer, str]:
    """Start a Vault dev server in Docker and seed it with test secrets.

    Returns:
        A tuple of (container, vault_url). Call ``container.stop()`` when done.
    """
    container = (
        DockerContainer("hashicorp/vault")
        .with_exposed_ports(VAULT_PORT)
        .with_env("VAULT_DEV_ROOT_TOKEN_ID", VAULT_ROOT_TOKEN)
        .waiting_for(HttpWaitStrategy(VAULT_PORT, "/v1/sys/health").with_startup_timeout(30))
    )
    container.start()

    host = container.get_container_host_ip()
    port = container.get_exposed_port(VAULT_PORT)
    url = f"http://{host}:{port}"

    seed_secrets(url, VAULT_ROOT_TOKEN)
    return container, url
