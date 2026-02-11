import { describe, expect, it } from "vitest";

import {
  VaultConnectionError,
  VaultError,
  VaultFieldNotFoundError,
  VaultPathNotFoundError,
  VaultTokenExpiredError,
} from "../../src/errors.js";

describe("VaultError", () => {
  it("is an instance of Error", () => {
    const err = new VaultError("test");
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("VaultError");
  });
});

describe("VaultConnectionError", () => {
  it("is an instance of VaultError", () => {
    const err = new VaultConnectionError("http://localhost:8200");
    expect(err).toBeInstanceOf(VaultError);
    expect(err).toBeInstanceOf(Error);
  });

  it("has correct name", () => {
    const err = new VaultConnectionError("http://localhost:8200");
    expect(err.name).toBe("VaultConnectionError");
  });

  it("includes url in message", () => {
    const err = new VaultConnectionError("http://myvault:8200");
    expect(err.message).toContain("http://myvault:8200");
  });

  it("stores the original cause", () => {
    const cause = new TypeError("fetch failed");
    const err = new VaultConnectionError("http://localhost:8200", cause);
    expect(err.cause).toBe(cause);
  });
});

describe("VaultTokenExpiredError", () => {
  it("is an instance of VaultError", () => {
    const err = new VaultTokenExpiredError();
    expect(err).toBeInstanceOf(VaultError);
  });

  it("has correct name and message", () => {
    const err = new VaultTokenExpiredError();
    expect(err.name).toBe("VaultTokenExpiredError");
    expect(err.message).toContain("403");
  });
});

describe("VaultPathNotFoundError", () => {
  it("is an instance of VaultError", () => {
    const err = new VaultPathNotFoundError("my/secret");
    expect(err).toBeInstanceOf(VaultError);
  });

  it("has correct name", () => {
    const err = new VaultPathNotFoundError("my/secret");
    expect(err.name).toBe("VaultPathNotFoundError");
  });

  it("includes path in message", () => {
    const err = new VaultPathNotFoundError("algorand/myaccount");
    expect(err.message).toContain("algorand/myaccount");
    expect(err.message).toContain("404");
  });
});

describe("VaultFieldNotFoundError", () => {
  it("is an instance of VaultError", () => {
    const err = new VaultFieldNotFoundError("my/secret", "mnemonic");
    expect(err).toBeInstanceOf(VaultError);
    expect(err).toBeInstanceOf(Error);
  });

  it("has correct name", () => {
    const err = new VaultFieldNotFoundError("my/secret", "mnemonic");
    expect(err.name).toBe("VaultFieldNotFoundError");
  });

  it("includes path and field in message", () => {
    const err = new VaultFieldNotFoundError("algorand/myaccount", "my_key");
    expect(err.message).toContain("algorand/myaccount");
    expect(err.message).toContain("my_key");
  });
});
