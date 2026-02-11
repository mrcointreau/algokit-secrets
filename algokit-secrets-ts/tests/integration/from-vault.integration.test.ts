import type { StartedTestContainer } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { VaultFieldNotFoundError } from "../../src/errors.js";
import { fromVault } from "../../src/providers/hashicorp/from-vault.js";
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

function makeMockAlgorand() {
  return {
    account: {
      fromMnemonic: vi.fn().mockReturnValue({ addr: "ALGO_ADDR", signer: {} }),
    },
  } as unknown as Parameters<typeof fromVault>[0];
}

describe("fromVault integration", () => {
  it("reads secret and calls fromMnemonic with correct mnemonic", async () => {
    const algorand = makeMockAlgorand();
    await fromVault(algorand, {
      path: "algorand/test-account",
      url: vaultUrl,
      token: vaultToken,
      ttlWarningThreshold: 0,
    });
    expect(algorand.account.fromMnemonic).toHaveBeenCalledWith(TEST_MNEMONIC);
  });

  it("throws VaultFieldNotFoundError when mnemonic key is missing", async () => {
    const algorand = makeMockAlgorand();
    await expect(
      fromVault(algorand, {
        path: "algorand/no-mnemonic",
        url: vaultUrl,
        token: vaultToken,
        ttlWarningThreshold: 0,
      }),
    ).rejects.toThrow(VaultFieldNotFoundError);
  });

  it("uses custom mnemonicKey to read correct field", async () => {
    const algorand = makeMockAlgorand();
    await fromVault(algorand, {
      path: "algorand/custom-key",
      url: vaultUrl,
      token: vaultToken,
      mnemonicKey: "my_key",
      ttlWarningThreshold: 0,
    });
    expect(algorand.account.fromMnemonic).toHaveBeenCalledWith(TEST_MNEMONIC);
  });
});
