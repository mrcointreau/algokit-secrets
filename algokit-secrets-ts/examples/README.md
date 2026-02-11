# algokit-secrets TypeScript Examples

Self-contained examples organised by provider. Each subfolder uses testcontainers — no external servers required.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (running)
- [Node.js](https://nodejs.org/) (v18+)
- npm

## Setup

Build the parent package first, then install example dependencies:

```bash
cd algokit-secrets-ts
npm run build
cd examples
npm install
```

## Providers

| Provider        | Directory                  | Description                     |
| --------------- | -------------------------- | ------------------------------- |
| HashiCorp Vault | [`hashicorp/`](hashicorp/) | Fetch accounts from Vault KV v2 |

### HashiCorp Vault

```bash
npx tsx hashicorp/basic.ts
npx tsx hashicorp/error-handling.ts
```
