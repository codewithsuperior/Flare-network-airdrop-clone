/* =====================================================================
   Flare Airdrop claim — legitimate wallet connect (EIP-1193)
   - No seed phrase is ever requested.
   - Auth is a message signature; balances are read-only on-chain calls.
   - Claim execution is deferred (left disabled) for now.
   ===================================================================== */

// ---- Flare Mainnet parameters (verified) ----
const FLARE = {
  chainIdHex: "0xe",            // 14
  chainName: "Flare Mainnet",
  nativeCurrency: { name: "Flare", symbol: "FLR", decimals: 18 },
  rpcUrls: ["https://flare-api.flare.network/ext/C/rpc"],
  blockExplorerUrls: ["https://flare-explorer.flare.network"],
};
// WFLR (WNat) token on Flare Mainnet — verified on the Flare explorer.
const WFLR_ADDRESS = "0x1D80c49BbBCd1C0911346656B529DF9E5c2F783d";
const ERC20_BALANCEOF = "0x70a08231"; // balanceOf(address)

// ---- State ----
let account = null;
let verified = false;

// ---- Elements ----
const $ = (id) => document.getElementById(id);
const els = {
  connectBtn: $("connectBtn"),
  heroConnectBtn: $("heroConnectBtn"),
  panelConnectBtn: $("panelConnectBtn"),
  disconnectBtn: $("disconnectBtn"),
  switchNetBtn: $("switchNetBtn"),
  claimBtn: $("claimBtn"),
  panelConnect: $("panelConnect"),
  panelAccount: $("panelAccount"),
  connectNote: $("connectNote"),
  accountAddr: $("accountAddr"),
  verifyBadge: $("verifyBadge"),
  netDot: $("netDot"),
  netWarn: $("netWarn"),
  balFLR: $("balFLR"),
  balWFLR: $("balWFLR"),
  claimAmount: $("claimAmount"),
  claimNote: $("claimNote"),
};

// ---- Helpers ----
const eth = () => window.ethereum;
const short = (a) => a.slice(0, 6) + "\u2026" + a.slice(-4);

function setNote(el, msg, isError) {
  if (!el) return;
  el.textContent = msg || "";
  el.classList.toggle("is-error", !!isError);
}

function formatUnits(hex, decimals = 18, dp = 4) {
  let v;
  try { v = BigInt(hex || "0x0"); } catch { return "0"; }
  const base = 10n ** BigInt(decimals);
  const whole = (v / base).toString();
  const frac = (v % base).toString().padStart(decimals, "0").slice(0, dp);
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dp > 0 ? `${grouped}.${frac}` : grouped;
}

function setBusy(on) {
  [els.connectBtn, els.heroConnectBtn, els.panelConnectBtn].forEach((b) => {
    if (b) b.classList.toggle("is-busy", on);
  });
}

// ---- Core flow ----
async function connect() {
  if (!eth()) {
    setNote(els.connectNote, "No EVM wallet detected. Install MetaMask, Bifrost or Rabby, then try again.", true);
    return;
  }
  setBusy(true);
  setNote(els.connectNote, "");
  try {
    const accounts = await eth().request({ method: "eth_requestAccounts" });
    account = accounts && accounts[0];
    if (!account) throw new Error("No account returned.");

    await ensureFlareNetwork();
    render();
    await refreshBalances();
    await authenticate();
  } catch (err) {
    handleError(err, els.connectNote);
  } finally {
    setBusy(false);
  }
}

async function ensureFlareNetwork() {
  try {
    await eth().request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: FLARE.chainIdHex }],
    });
  } catch (err) {
    // 4902 = chain not added to the wallet yet
    if (err && (err.code === 4902 || (err.data && err.data.originalError && err.data.originalError.code === 4902))) {
      await eth().request({
        method: "wallet_addEthereumChain",
        params: [{
          chainId: FLARE.chainIdHex,
          chainName: FLARE.chainName,
          nativeCurrency: FLARE.nativeCurrency,
          rpcUrls: FLARE.rpcUrls,
          blockExplorerUrls: FLARE.blockExplorerUrls,
        }],
      });
    } else {
      throw err;
    }
  }
}

async function onFlare() {
  try {
    const id = await eth().request({ method: "eth_chainId" });
    return id === FLARE.chainIdHex;
  } catch { return false; }
}

async function refreshBalances() {
  if (!account) return;
  const ok = await onFlare();
  els.netWarn.hidden = ok;
  els.netDot.classList.toggle("ok", ok);
  if (!ok) {
    els.balFLR.textContent = "\u2014";
    els.balWFLR.textContent = "\u2014";
    els.claimAmount.textContent = "Switch to Flare to view";
    return;
  }
  // Native FLR
  try {
    const wei = await eth().request({ method: "eth_getBalance", params: [account, "latest"] });
    els.balFLR.textContent = formatUnits(wei);
  } catch { els.balFLR.textContent = "\u2014"; }

  // WFLR (ERC-20 balanceOf)
  try {
    const data = ERC20_BALANCEOF + account.slice(2).toLowerCase().padStart(64, "0");
    const res = await eth().request({ method: "eth_call", params: [{ to: WFLR_ADDRESS, data }, "latest"] });
    els.balWFLR.textContent = formatUnits(res);
  } catch { els.balWFLR.textContent = "\u2014"; }

  // Claimable rewards — execution deferred for now.
  els.claimAmount.textContent = "Coming soon";
}

async function authenticate() {
  if (!account) return;
  const message =
    "Sign in to the Flare Airdrop portal.\n\n" +
    "This signature proves you own this wallet.\n" +
    "It is free, grants no spending access, and sends no transaction.\n\n" +
    `Address: ${account}\n` +
    `Issued: ${new Date().toISOString()}`;
  try {
    await eth().request({ method: "personal_sign", params: [message, account] });
    verified = true;
    els.verifyBadge.hidden = false;
    setNote(els.claimNote, "Wallet verified. Claiming is being finalized and will be enabled here shortly.");
  } catch (err) {
    verified = false;
    els.verifyBadge.hidden = true;
    if (err && err.code === 4001) {
      setNote(els.claimNote, "Signature declined \u2014 you're connected, but not verified. Reconnect to verify.");
    }
  }
}

function disconnect() {
  account = null;
  verified = false;
  render();
}

// ---- Rendering ----
function render() {
  const connected = !!account;
  els.panelConnect.hidden = connected;
  els.panelAccount.hidden = !connected;

  if (connected) {
    els.accountAddr.textContent = short(account);
    els.connectBtn.textContent = short(account);
    els.connectBtn.classList.add("is-connected");
    els.verifyBadge.hidden = !verified;
  } else {
    els.connectBtn.textContent = "Connect Wallet";
    els.connectBtn.classList.remove("is-connected");
    els.verifyBadge.hidden = true;
    els.netWarn.hidden = true;
    els.netDot.classList.remove("ok");
    setNote(els.claimNote, "Claiming is being finalized and will be enabled here shortly.");
  }
}

function handleError(err, noteEl) {
  if (err && err.code === 4001) {
    setNote(noteEl, "Connection request rejected.", true);
  } else if (err && err.code === -32002) {
    setNote(noteEl, "A wallet request is already pending \u2014 open your wallet to continue.", true);
  } else {
    setNote(noteEl, (err && err.message) ? err.message : "Something went wrong. Please try again.", true);
  }
}

// ---- Wallet events ----
if (eth() && eth().on) {
  eth().on("accountsChanged", (accs) => {
    if (!accs || !accs.length) { disconnect(); return; }
    account = accs[0];
    verified = false;
    render();
    refreshBalances();
  });
  eth().on("chainChanged", () => { if (account) refreshBalances(); });
}

// ---- Wire up buttons ----
[els.connectBtn, els.heroConnectBtn, els.panelConnectBtn].forEach((b) => {
  if (b) b.addEventListener("click", () => { if (account) { els.panelAccount.scrollIntoView({ behavior: "smooth" }); } else { connect(); } });
});
if (els.disconnectBtn) els.disconnectBtn.addEventListener("click", disconnect);
if (els.switchNetBtn) els.switchNetBtn.addEventListener("click", async () => {
  try { await ensureFlareNetwork(); await refreshBalances(); } catch (err) { handleError(err, els.claimNote); }
});

// ---- Restore a prior connection silently (no prompt) ----
(async function restore() {
  if (!eth()) return;
  try {
    const accounts = await eth().request({ method: "eth_accounts" });
    if (accounts && accounts.length) {
      account = accounts[0];
      render();
      await refreshBalances();
    }
  } catch { /* ignore */ }
})();
