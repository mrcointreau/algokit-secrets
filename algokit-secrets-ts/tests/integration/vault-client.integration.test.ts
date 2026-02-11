import type { StartedTestContainer } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { VaultPathNotFoundError, VaultTokenExpiredError } from "../../src/errors.js";
import { VaultKvClient } from "../../src/providers/hashicorp/client.js";
import { startVault, TEST_MNEMONIC } from "./setup.js";

let container: StartedTestContainer;
let vaultUrl: string;
let vaultToken: string;

beforeAll(async () => {
  const ctx = await startVault();
  container = ctx.container;
  vaultUrl = ctx.url;
  vaultToken = ctx.token;
});

afterAll(async () => {
  await container?.stop();
});

describe("VaultKvClient integration", () => {
  function makeClient(opts?: { token?: string }) {
    return new VaultKvClient({
      url: vaultUrl,
      token: opts?.token ?? vaultToken,
    });
  }

  it("readSecret returns correct data", async () => {
    const data = await makeClient().readSecret("algorand/test-account");
    expect(data).toEqual({ mnemonic: TEST_MNEMONIC });
  });

  it("readSecret on non-existent path throws VaultPathNotFoundError", async () => {
    await expect(makeClient().readSecret("does/not/exist")).rejects.toThrow(VaultPathNotFoundError);
  });

  it("readSecret with bad token throws VaultTokenExpiredError", async () => {
    await expect(makeClient({ token: "bad-token" }).readSecret("algorand/test-account")).rejects.toThrow(
      VaultTokenExpiredError,
    );
  });

  it("lookupToken returns TTL >= 0", async () => {
    const result = await makeClient().lookupToken();
    expect(result.ttl).toBeGreaterThanOrEqual(0);
    expect(result.expireTime).toBeDefined();
  });

  it("lookupToken with bad token throws VaultTokenExpiredError", async () => {
    await expect(makeClient({ token: "bad-token" }).lookupToken()).rejects.toThrow(VaultTokenExpiredError);
  });
});
