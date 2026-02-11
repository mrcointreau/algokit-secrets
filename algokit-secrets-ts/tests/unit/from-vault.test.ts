import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { VaultFieldNotFoundError } from "../../src/errors.js";

vi.mock("../../src/providers/hashicorp/client.js", () => {
  return {
    VaultKvClient: vi.fn(),
  };
});

import { VaultKvClient } from "../../src/providers/hashicorp/client.js";
import { fromVault } from "../../src/providers/hashicorp/from-vault.js";

const MockVaultKvClient = vi.mocked(VaultKvClient);

function makeMockAlgorand() {
  return {
    account: {
      fromMnemonic: vi.fn().mockReturnValue({ addr: "ALGO_ADDR", signer: {} }),
    },
  } as unknown as Parameters<typeof fromVault>[0];
}

describe("fromVault", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    MockVaultKvClient.mockClear();
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  function setupMockClient(overrides?: {
    readSecret?: () => Promise<Record<string, string>>;
    checkHealth?: () => Promise<{ ttl: number; [key: string]: unknown } | null>;
  }) {
    const mockInstance = {
      readSecret: overrides?.readSecret ?? vi.fn().mockResolvedValue({ mnemonic: "word1 word2 word3" }),
      checkHealth:
        overrides?.checkHealth ?? vi.fn().mockResolvedValue({ ttl: 3600, expireTime: "2025-01-01T00:00:00Z" }),
    };
    MockVaultKvClient.mockImplementation(function () {
      return mockInstance as unknown as VaultKvClient;
    });
    return mockInstance;
  }

  it("calls readSecret and returns account from mnemonic", async () => {
    const mock = setupMockClient();
    const algorand = makeMockAlgorand();
    const result = await fromVault(algorand, { path: "algorand/acc", token: "tok" });
    expect(mock.readSecret).toHaveBeenCalledWith("algorand/acc");
    expect(algorand.account.fromMnemonic).toHaveBeenCalledWith("word1 word2 word3");
    expect(result).toEqual({ addr: "ALGO_ADDR", signer: {} });
  });

  it("throws VaultFieldNotFoundError when mnemonic key is missing", async () => {
    setupMockClient({
      readSecret: vi.fn().mockResolvedValue({ other_key: "value" }),
    });
    await expect(fromVault(makeMockAlgorand(), { path: "algo/acc", token: "tok" })).rejects.toThrow(
      VaultFieldNotFoundError,
    );
  });

  it("uses custom mnemonicKey", async () => {
    setupMockClient({
      readSecret: vi.fn().mockResolvedValue({ custom_key: "my mnemonic" }),
    });
    const algorand = makeMockAlgorand();
    await fromVault(algorand, { path: "algo/acc", token: "tok", mnemonicKey: "custom_key" });
    expect(algorand.account.fromMnemonic).toHaveBeenCalledWith("my mnemonic");
  });

  it("warns when TTL is below threshold", async () => {
    setupMockClient({
      checkHealth: vi.fn().mockResolvedValue({ ttl: 30, expireTime: "2025-01-01T00:00:00Z" }),
    });
    await fromVault(makeMockAlgorand(), { path: "algo/acc", token: "tok" });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("TTL is 30s"));
  });

  it("does not warn when TTL is above threshold", async () => {
    setupMockClient({
      checkHealth: vi.fn().mockResolvedValue({ ttl: 3600, expireTime: "2025-01-01T00:00:00Z" }),
    });
    await fromVault(makeMockAlgorand(), { path: "algo/acc", token: "tok" });
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("skips checkHealth when ttlWarningThreshold is 0", async () => {
    const mock = setupMockClient();
    await fromVault(makeMockAlgorand(), { path: "algo/acc", token: "tok", ttlWarningThreshold: 0 });
    expect(mock.checkHealth).not.toHaveBeenCalled();
  });

  it("silently catches TTL check errors and still reads secret", async () => {
    const mock = setupMockClient({
      checkHealth: vi.fn().mockRejectedValue(new Error("permission denied")),
    });
    const algorand = makeMockAlgorand();
    await fromVault(algorand, { path: "algo/acc", token: "tok" });
    expect(mock.readSecret).toHaveBeenCalledWith("algo/acc");
    expect(algorand.account.fromMnemonic).toHaveBeenCalled();
  });
});
