import { GenericContainer, type StartedTestContainer, Wait } from "testcontainers";

const VAULT_ROOT_TOKEN = "root";
const VAULT_PORT = 8200;

const TEST_MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

interface VaultTestContext {
  url: string;
  token: string;
  container: StartedTestContainer;
}

async function seedSecrets(url: string, token: string): Promise<void> {
  const secrets: Record<string, Record<string, string>> = {
    "algorand/test-account": { mnemonic: TEST_MNEMONIC },
    "algorand/no-mnemonic": { other: "value" },
    "algorand/custom-key": { my_key: TEST_MNEMONIC },
  };

  for (const [path, data] of Object.entries(secrets)) {
    const res = await fetch(`${url}/v1/secret/data/${path}`, {
      method: "PUT",
      headers: {
        "X-Vault-Token": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ data }),
    });
    if (!res.ok) {
      throw new Error(`Failed to seed secret at ${path}: HTTP ${res.status}`);
    }
  }
}

export async function startVault(): Promise<VaultTestContext> {
  const container = await new GenericContainer("hashicorp/vault")
    .withExposedPorts(VAULT_PORT)
    .withEnvironment({ VAULT_DEV_ROOT_TOKEN_ID: VAULT_ROOT_TOKEN })
    .withWaitStrategy(Wait.forHttp("/v1/sys/health", VAULT_PORT).forStatusCode(200))
    .start();

  const url = `http://${container.getHost()}:${container.getMappedPort(VAULT_PORT)}`;

  await seedSecrets(url, VAULT_ROOT_TOKEN);

  return { url, token: VAULT_ROOT_TOKEN, container };
}

export { TEST_MNEMONIC };
