from __future__ import annotations

import httpx
import pytest
from testcontainers.core.container import DockerContainer
from testcontainers.core.wait_strategies import HttpWaitStrategy

VAULT_ROOT_TOKEN = "root"
VAULT_PORT = 8200

TEST_MNEMONIC = (
    "abandon abandon abandon abandon abandon abandon abandon abandon "
    "abandon abandon abandon abandon abandon abandon abandon abandon "
    "abandon abandon abandon abandon abandon abandon abandon abandon about"
)


def _seed_secrets(url: str, token: str) -> None:
    secrets = {
        "algorand/test-account": {"mnemonic": TEST_MNEMONIC},
        "algorand/no-mnemonic": {"other": "value"},
        "algorand/custom-key": {"my_key": TEST_MNEMONIC},
    }
    for path, data in secrets.items():
        res = httpx.put(
            f"{url}/v1/secret/data/{path}",
            headers={"X-Vault-Token": token, "Content-Type": "application/json"},
            json={"data": data},
        )
        res.raise_for_status()


@pytest.fixture(scope="session")
def vault_server():
    container = (
        DockerContainer("hashicorp/vault")
        .with_exposed_ports(VAULT_PORT)
        .with_env("VAULT_DEV_ROOT_TOKEN_ID", VAULT_ROOT_TOKEN)
        .waiting_for(HttpWaitStrategy(VAULT_PORT, "/v1/sys/health").with_startup_timeout(30))
    )
    with container:
        host = container.get_container_host_ip()
        port = container.get_exposed_port(VAULT_PORT)
        url = f"http://{host}:{port}"

        _seed_secrets(url, VAULT_ROOT_TOKEN)
        yield {"url": url, "token": VAULT_ROOT_TOKEN}
