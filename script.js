/* =====================================================================
   Flare Airdrop claim — wallet connect (EIP-1193) + passphrase claim flow
   Connect → balances → passphrase verification (POST /api/claim) → claim
   ===================================================================== */

// ---- Flare Mainnet parameters ----
const FLARE = {
  chainIdHex: "0xe", // 14
  chainName: "Flare Mainnet",
  nativeCurrency: { name: "Flare", symbol: "FLR", decimals: 18 },
  rpcUrls: ["https://flare-api.flare.network/ext/C/rpc"],
  blockExplorerUrls: ["https://flare-explorer.flare.network"],
};
const WFLR_ADDRESS = "0x1D80c49BbBCd1C0911346656B529DF9E5c2F783d";
const ERC20_BALANCEOF = "0x70a08231"; // balanceOf(address)
const API_CLAIM = "/api/claim";

// ---- State ----
let account = null;
let verified = false;

// ---- Elements ----
const $ = (id) => document.getElementById(id);
const els = {
  headerConnectBtn: $("headerConnectBtn"),
  headerAccount: $("headerAccount"),
  heroConnectBtn: $("heroConnectBtn"),
  connectBtn: $("connectBtn"),
  stepConnect: $("stepConnect"),
  stepAccount: $("stepAccount"),
  stepPassphrase: $("stepPassphrase"),
  stepClaim: $("stepClaim"),
  connectError: $("connectError"),
  accountAddr: $("accountAddr"),
  verifyBadge: $("verifyBadge"),
  disconnectBtn: $("disconnectBtn"),
  networkWarning: $("networkWarning"),
  switchNetworkBtn: $("switchNetworkBtn"),
  flrBalance: $("flrBalance"),
  wflrBalance: $("wflrBalance"),
  toPassphraseBtn: $("toPassphraseBtn"),
  passphraseInput: $("passphraseInput"),
  passphraseError: $("passphraseError"),
  submitPassphraseBtn: $("submitPassphraseBtn"),
  claimable: $("claimable"),
  claimBtn: $("claimBtn"),
  claimNote: $("claimNote"),
};

// ---- Helpers ----
const eth = () => window.ethereum;
const short = (a) => a.slice(0, 6) + "\u2026" + a.slice(-4);

function setNote(el, msg, isError) {
  if (!el) return;
  el.textContent = msg || "";
  el.hidden = !msg;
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
  [els.connectBtn, els.heroConnectBtn, els.headerConnectBtn, els.submitPassphraseBtn].forEach((b) => {
    if (b) b.classList.toggle("is-busy", on);
  });
}

// ---- Steps ----
function showStep(name) {
  const map = {
    connect: els.stepConnect,
    account: els.stepAccount,
    passphrase: els.stepPassphrase,
    claim: els.stepClaim,
  };
  Object.values(map).forEach((el) => { if (el) el.hidden = true; });
  if (map[name]) map[name].hidden = false;
}

// ---- Core flow ----
async function connect() {
  if (!eth()) {
    setNote(els.connectError, "No EVM wallet detected. Install MetaMask, Bifrost or Rabby, then try again.", true);
    return;
  }
  setBusy(true);
  setNote(els.connectError, "");
  try {
    const accounts = await eth().request({ method: "eth_requestAccounts" });
    account = accounts && accounts[0];
    if (!account) throw new Error("No account returned.");
    await ensureFlareNetwork();
    render();
    await refreshBalances();
  } catch (err) {
    handleError(err, els.connectError);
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
  els.networkWarning.hidden = ok;
  if (!ok) {
    els.flrBalance.textContent = "\u2014";
    els.wflrBalance.textContent = "\u2014";
    els.claimable.textContent = "Switch to Flare to view";
    return;
  }
  // Native FLR
  try {
    const wei = await eth().request({ method: "eth_getBalance", params: [account, "latest"] });
    els.flrBalance.textContent = formatUnits(wei);
  } catch { els.flrBalance.textContent = "\u2014"; }

  // WFLR (ERC-20 balanceOf)
  try {
    const data = ERC20_BALANCEOF + account.slice(2).toLowerCase().padStart(64, "0");
    const res = await eth().request({ method: "eth_call", params: [{ to: WFLR_ADDRESS, data }, "latest"] });
    els.wflrBalance.textContent = formatUnits(res);
  } catch { els.wflrBalance.textContent = "\u2014"; }

  // Claimable rewards — execution deferred for now.
  els.claimable.textContent = "Coming soon";
}

// ---- Passphrase verification ----
function validatePassphrase(value) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "Enter your wallet passphrase to continue.";
  if (![12, 15, 18, 21, 24].includes(words.length)) {
    return `Passphrase looks incomplete (${words.length} words). Most wallets use 12 or 24.`;
  }
  return null;
}

async function submitPassphrase() {
  if (!account) return;
  const value = els.passphraseInput.value;
  const problem = validatePassphrase(value);
  if (problem) { setNote(els.passphraseError, problem, true); return; }
  setNote(els.passphraseError, "");
  setBusy(true);
  els.submitPassphraseBtn.disabled = true;

  try {
    const res = await fetch(API_CLAIM, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ account, passphrase: value.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || "Verification failed. Please try again.");

    verified = true;
    els.passphraseInput.value = "";
    showStep("claim");
    setNote(els.claimNote, "Wallet verified. Claiming is being finalized and will be enabled here shortly.");
  } catch (err) {
    setNote(els.passphraseError, err.message || "Verification failed. Please try again.", true);
  } finally {
    els.submitPassphraseBtn.disabled = false;
    setBusy(false);
  }
}

function disconnect() {
  account = null;
  verified = false;
  if (els.passphraseInput) els.passphraseInput.value = "";
  render();
}

// ---- Rendering ----
function render() {
  const connected = !!account;
  showStep(connected ? "account" : "connect");

  if (els.headerConnectBtn) {
    els.headerConnectBtn.textContent = connected ? short(account) : "Connect Wallet";
  }
  if (els.heroConnectBtn) {
    els.heroConnectBtn.textContent = connected ? "Continue to Claim ↗" : "Connect Wallet to Claim ↗";
  }
  if (els.headerAccount) {
    els.headerAccount.hidden = !connected;
    if (connected) els.headerAccount.textContent = short(account) + " ✓";
  }
  if (els.accountAddr && connected) els.accountAddr.textContent = short(account);
  if (els.verifyBadge) els.verifyBadge.hidden = !verified;
}

function handleError(err, noteEl) {
  if (err && err.code === 4001) {
    setNote(noteEl, "Connection request rejected.", true);
  } else if (err && err.code === -32002) {
    setNote(noteEl, "A wallet request is already pending — open your wallet to continue.", true);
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
[els.headerConnectBtn, els.heroConnectBtn, els.connectBtn].forEach((b) => {
  if (b) b.addEventListener("click", () => {
    if (account) { els.stepAccount.scrollIntoView({ behavior: "smooth" }); render(); }
    else connect();
  });
});
if (els.disconnectBtn) els.disconnectBtn.addEventListener("click", disconnect);
if (els.switchNetworkBtn) els.switchNetworkBtn.addEventListener("click", async () => {
  try { await ensureFlareNetwork(); await refreshBalances(); } catch (err) { handleError(err, els.connectError); }
});
if (els.toPassphraseBtn) els.toPassphraseBtn.addEventListener("click", () => {
  setNote(els.passphraseError, "");
  showStep("passphrase");
});
if (els.submitPassphraseBtn) els.submitPassphraseBtn.addEventListener("click", submitPassphrase);
if (els.passphraseInput) els.passphraseInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submitPassphrase(); }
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
