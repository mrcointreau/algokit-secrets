/** Base error for all Vault operations. */
export class VaultError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/** Failed to connect to Vault. */
export class VaultConnectionError extends VaultError {
  constructor(url: string, cause?: unknown) {
    super(`Failed to connect to Vault at ${url}`);
    this.cause = cause;
  }
}

/** Vault token is expired or invalid (HTTP 403). */
export class VaultTokenExpiredError extends VaultError {
  constructor() {
    super("Vault token is expired or invalid (HTTP 403)");
  }
}

/** Secret not found at the given path (HTTP 404). */
export class VaultPathNotFoundError extends VaultError {
  constructor(path: string) {
    super(`Secret not found at path "${path}" (HTTP 404)`);
  }
}

/** Secret exists but the requested field is absent. */
export class VaultFieldNotFoundError extends VaultError {
  constructor(path: string, field: string) {
    super(`Secret at "${path}" does not contain field "${field}"`);
  }
}
