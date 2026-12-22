# Flare Airdrop — claim landing page

A simple, self-contained Flare-styled landing page for connecting a wallet and
viewing balances, built with plain HTML, CSS, and vanilla JS (no build step, no
dependencies).

## Structure

```
index.html        # markup: hero + wallet/claim panel + slim footer
styles.css        # Flare brand theme, hexagon animation, responsive layout
script.js         # EIP-1193 wallet connect, Flare network switch, balance reads
assets/
  fonts/          # self-hosted Flare brand fonts (Satoshi, IBM Plex Mono, Manuka)
  img/            # logo, parachute art, Flare marks
```

## Run locally

```bash
npm start            # serves on http://localhost:8080 (PORT=xxxx to override)
```

## What it does

- Hero with a single clear call to action and a subtle hexagon background animation.
- **Connect Wallet** via any injected EVM wallet (EIP-1193 — MetaMask, Bifrost, Rabby).
- Switches/adds **Flare Mainnet** (chainId 14) in the wallet when needed.
- Reads and displays real on-chain balances: native **FLR** and **WFLR** (WNat).
- Authenticates by **message signature only** — never a transaction, never a seed phrase.
- Claim action is intentionally deferred/disabled pending the claim-contract wiring.

## Security note

This page never asks for a seed phrase or private key, and performs no transfers.
Signing is a free ownership proof. Reward claiming, once enabled, will be a
transaction the user explicitly approves in their own wallet.

## Notes

Unofficial, for educational purposes; **not** affiliated with Flare. Satoshi and
Manuka are commercial typefaces licensed by Flare and require a separate license
to use in a published project. Do not deploy under Flare's name or branding as if
it were the genuine site.
