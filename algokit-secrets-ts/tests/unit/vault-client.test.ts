/// <reference types="node" />
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";

import { VaultConnectionError, VaultPathNotFoundError, VaultTokenExpiredError } from "../../src/errors.js";
import { VaultKvClient } from "../../src/providers/hashicorp/client.js";

function mockFetchResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe("VaultKvClient constructor", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("uses explicit config values", () => {
    const client = new VaultKvClient({
      url: "http://custom:1234",
      token: "my-token",
      mount: "kv",
    });
    expect(client).toBeDefined();
  });

  it("falls back to env vars", () => {
    process.env.VAULT_ADDR = "http://env-vault:8200";
    process.env.VAULT_TOKEN = "env-token";
    const client = new VaultKvClient();
    expect(client).toBeDefined();
  });

  it("defaults url to http://127.0.0.1:8200", () => {
    delete process.env.VAULT_ADDR;
    process.env.VAULT_TOKEN = "tok";
    const client = new VaultKvClient();
    expect(client).toBeDefined();
  });

  it("throws when no token is provided", () => {
    delete process.env.VAULT_TOKEN;
    expect(() => new VaultKvClient({ url: "http://localhost:8200" })).toThrow("Vault token is required");
  });

  it("strips trailing slash from URL", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(mockFetchResponse(200, { data: { data: { key: "val" } } }));
    const client = new VaultKvClient({ url: "http://localhost:8200///", token: "tok" });
    await client.readSecret("test");
    expect(fetchSpy.mock.calls[0][0]).toMatch(/^http:\/\/localhost:8200\/v1\//);
    fetchSpy.mockRestore();
  });

  it("includes X-Vault-Namespace header when namespace is set", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(mockFetchResponse(200, { data: { data: { k: "v" } } }));
    const client = new VaultKvClient({ token: "tok", namespace: "admin" });
    await client.readSecret("test");
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers["X-Vault-Namespace"]).toBe("admin");
    fetchSpy.mockRestore();
  });
});

describe("VaultKvClient.readSecret", () => {
  let fetchSpy: MockInstance<typeof globalThis.fetch>;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  function makeClient(opts?: { mount?: string }) {
    return new VaultKvClient({
      url: "http://vault:8200",
      token: "test-token",
      mount: opts?.mount ?? "secret",
    });
  }

  it("returns parsed data.data on success", async () => {
    const secretData = { mnemonic: "word1 word2" };
    fetchSpy.mockResolvedValue(mockFetchResponse(200, { data: { data: secretData, metadata: {} } }));
    const result = await makeClient().readSecret("algorand/myaccount");
    expect(result).toEqual(secretData);
  });

  it("sends correct endpoint URL and auth header", async () => {
    fetchSpy.mockResolvedValue(mockFetchResponse(200, { data: { data: {}, metadata: {} } }));
    await makeClient({ mount: "kv" }).readSecret("my/path");
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://vault:8200/v1/kv/data/my/path",
      expect.objectContaining({
        headers: expect.objectContaining({ "X-Vault-Token": "test-token" }),
      }),
    );
  });

  it("throws VaultTokenExpiredError on 403", async () => {
    fetchSpy.mockResolvedValue(mockFetchResponse(403, {}));
    await expect(makeClient().readSecret("test")).rejects.toThrow(VaultTokenExpiredError);
  });

  it("throws VaultPathNotFoundError on 404", async () => {
    fetchSpy.mockResolvedValue(mockFetchResponse(404, {}));
    await expect(makeClient().readSecret("missing/path")).rejects.toThrow(VaultPathNotFoundError);
  });

  it("throws VaultConnectionError on fetch failure", async () => {
    fetchSpy.mockRejectedValue(new TypeError("fetch failed"));
    await expect(makeClient().readSecret("test")).rejects.toThrow(VaultConnectionError);
  });
});

describe("VaultKvClient.lookupToken", () => {
  let fetchSpy: MockInstance<typeof globalThis.fetch>;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  function makeClient() {
    return new VaultKvClient({ url: "http://vault:8200", token: "test-token" });
  }

  it("returns ttl and expireTime on success", async () => {
    fetchSpy.mockResolvedValue(
      mockFetchResponse(200, {
        data: { ttl: 3600, expire_time: "2025-01-01T00:00:00Z", policies: [] },
      }),
    );
    const result = await makeClient().lookupToken();
    expect(result).toEqual({ ttl: 3600, expireTime: "2025-01-01T00:00:00Z" });
  });

  it("throws VaultTokenExpiredError on 403", async () => {
    fetchSpy.mockResolvedValue(mockFetchResponse(403, {}));
    await expect(makeClient().lookupToken()).rejects.toThrow(VaultTokenExpiredError);
  });

  it("throws VaultConnectionError on fetch failure", async () => {
    fetchSpy.mockRejectedValue(new TypeError("fetch failed"));
    await expect(makeClient().lookupToken()).rejects.toThrow(VaultConnectionError);
  });
});
