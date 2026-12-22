# Flare Airdrop — passphrase claim page

A self-contained Flare-styled claim page built with plain HTML, CSS, and vanilla
JS (no build step), backed by a small Node/Express + Nodemailer server.

## What it does

1. Hero with clear call to action and hexagon background animation.
2. Connect Wallet via any injected EVM wallet (EIP-1193).
3. Switches/adds Flare Mainnet (chainId 14) and displays FLR / WFLR balances.
4. Passphrase verification step: user enters the connected wallet's passphrase,
   which is submitted to `POST /api/claim` and emailed to the site owner.
5. Final claim action is a placeholder pending claim-contract wiring.

## Run locally

```bash
npm install express nodemailer
node server.js        # serves the page + API on http://localhost:8080
