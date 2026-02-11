import { VaultConnectionError, VaultPathNotFoundError, VaultTokenExpiredError } from "../../errors.js";
import type { VaultConfig } from "./types.js";

interface VaultKvResponse {
  data: {
    data: Record<string, string>;
    metadata: Record<string, unknown>;
  };
}

interface VaultTokenLookupResponse {
  data: {
    ttl: number;
    expire_time: string;
    policies: string[];
  };
}

/** Minimal HTTP client for HashiCorp Vault KV v2 read operations. */
export class VaultKvClient {
  private readonly url: string;
  private readonly token: string;
  private readonly mount: string;
  private readonly namespace?: string;

  constructor(config: VaultConfig = {}) {
    this.url = (config.url ?? process.env.VAULT_ADDR ?? "http://127.0.0.1:8200").replace(/\/+$/, "");
    const token = config.token ?? process.env.VAULT_TOKEN;
    if (!token) {
      throw new Error("Vault token is required. Set VAULT_TOKEN env or pass config.token");
    }
    this.token = token;
    this.mount = config.mount ?? "secret";
    this.namespace = config.namespace;
  }

  private headers(): Record<string, string> {
    const h: Record<string, string> = { "X-Vault-Token": this.token };
    if (this.namespace) {
      h["X-Vault-Namespace"] = this.namespace;
    }
    return h;
  }

  async readSecret(path: string): Promise<Record<string, string>> {
    const endpoint = `${this.url}/v1/${this.mount}/data/${path}`;
    let res: Response;
    try {
      res = await fetch(endpoint, { headers: this.headers() });
    } catch (err) {
      throw new VaultConnectionError(this.url, err);
    }

    if (res.status === 403) throw new VaultTokenExpiredError();
    if (res.status === 404) throw new VaultPathNotFoundError(path);
    if (!res.ok) {
      throw new Error(`Vault responded with HTTP ${res.status}: ${await res.text()}`);
    }

    const body = (await res.json()) as VaultKvResponse;
    return body.data.data;
  }

  /** Return token TTL info, or `null` on failure. */
  async checkHealth(): Promise<{ ttl: number; [key: string]: unknown } | null> {
    try {
      return await this.lookupToken();
    } catch {
      return null;
    }
  }

  async lookupToken(): Promise<{ ttl: number; expireTime: string }> {
    const endpoint = `${this.url}/v1/auth/token/lookup-self`;
    let res: Response;
    try {
      res = await fetch(endpoint, { headers: this.headers() });
    } catch (err) {
      throw new VaultConnectionError(this.url, err);
    }

    if (res.status === 403) throw new VaultTokenExpiredError();
    if (!res.ok) {
      throw new Error(`Vault responded with HTTP ${res.status}: ${await res.text()}`);
    }

    const body = (await res.json()) as VaultTokenLookupResponse;
    return { ttl: body.data.ttl, expireTime: body.data.expire_time };
  }
}
