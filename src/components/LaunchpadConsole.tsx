"use client";

import { useEffect, useRef, useState } from "react";
import {
  erc20Abi,
  formatUnits,
  custom,
  createWalletClient,
  getAddress,
  isAddress,
  parseUnits,
  type Address,
  type PublicClient,
  type WalletClient,
} from "viem";
import {
  AmmoraSwapClient,
  giwaSepoliaAutoRouteDeployment,
} from "@ammora-protocol/sdk";
import {
  CHAIN_ID,
  WETH,
  giwaSepolia,
  getPublicClient,
} from "@/lib/giwa";
import {
  resolveActiveTemplate,
  resolveCachedTemplate,
  parseAtomicReceipt,
  planAtomicCreation,
  type AtomicInput,
  type AtomicPlan,
  type AtomicReceiptDetails,
  type ActiveTemplateCache,
  type TemplateConfig,
} from "@/lib/ammora";

type BuyPreview = Awaited<ReturnType<AmmoraSwapClient["prepareExactIn"]>>;

type BuyPreviewState = {
  prepared: BuyPreview;
  outDecimals: number;
};

type BuyResult = {
  hash: `0x${string}`;
  quote: {
    amountIn: bigint;
    expectedAmountOut: bigint;
    minimumAmountOut: bigint;
    tokenOut: Address;
  };
  amountReceived: bigint | null;
  outDecimals: number;
};

const EXPLORER_TX = (hash: string) => `https://sepolia-explorer.giwa.io/tx/${hash}`;
const EXPLORER_ADDRESS = (address: string) =>
  `https://sepolia-explorer.giwa.io/address/${address}`;

const short = (value: string) =>
  value.length > 12 ? `${value.slice(0, 6)}...${value.slice(-4)}` : value;

const TEMPLATE_CACHE_KEY = "berkah-launchpad:active-template:v1";

type TemplateCache = {
  chainId: number;
  registry: string;
  templateId: string;
  templateDecimals: number;
  matchesReviewedPolicy: boolean;
};

function readTemplateCache(): TemplateCache | null {
  try {
    const raw = window.localStorage.getItem(TEMPLATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TemplateCache;
    if (parsed.chainId !== CHAIN_ID) return null;
    if (!/^\d+$/.test(parsed.templateId)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeTemplateCache(cache: TemplateCache) {
  try {
    window.localStorage.setItem(TEMPLATE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Storage can be unavailable (private mode); the in-session ref still works.
  }
}

const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const inputClass =
  "w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on?: (event: string, callback: (event: unknown) => void) => void;
      removeListener?: (event: string, callback: (event: unknown) => void) => void;
    };
  }
}

export default function LaunchpadConsole() {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState({
    name: "",
    symbol: "",
    metadataURI: "",
    saleSupply: "1000000",
    threshold: "0.001",
    firstBuy: "0.001",
    minOut: "1000",
    minutes: "30",
    partner: "",
    liquidity: "",
    leftover: "",
  });

  const [preview, setPreview] = useState<{
    input: AtomicInput;
    plan: AtomicPlan;
    templateDecimals: number;
    templateId: bigint;
    templateMatchesReviewedPolicy: boolean;
  } | null>(null);

  // Resolved once per session: the registry scan is read-only but costly on
  // the public RPC, and the template id is stable for the lifetime of the page.
  const templateRef = useRef<{
    template: TemplateConfig;
    templateId: bigint;
    templateDecimals: number;
    matchesReviewedPolicy: boolean;
  } | null>(null);

  const [creation, setCreation] = useState<AtomicReceiptDetails | null>(null);
  const [buyCurve, setBuyCurve] = useState("");
  const [buyAmount, setBuyAmount] = useState("0.001");
  const [buySlippage, setBuySlippage] = useState("50");
  const [buyPreview, setBuyPreview] = useState<BuyPreviewState | null>(null);
  const [buyResult, setBuyResult] = useState<BuyResult | null>(null);

  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return;

    const sync = async () => {
      try {
        const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
        const rawChain = (await eth.request({ method: "eth_chainId" })) as string;
        setAccount(accounts[0] ?? null);
        setChainId(Number(rawChain));
      } catch (cause) {
        setError(message(cause));
      }
    };

    void sync();

    const onAccounts = (event: unknown) => {
      const accounts = event as string[];
      setAccount(Array.isArray(accounts) ? accounts[0] ?? null : null);
    };
    const onChain = (event: unknown) => {
      const parsed = Number(event);
      if (Number.isFinite(parsed)) setChainId(parsed);
    };
    eth.on?.("accountsChanged", onAccounts);
    eth.on?.("chainChanged", onChain);

    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, []);

  function update(field: "name" | "symbol" | "metadataURI" | "saleSupply" | "threshold" | "firstBuy" | "minOut" | "minutes" | "partner" | "liquidity" | "leftover", value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function ensureChain() {
    if (!window.ethereum) throw new Error("Dompet tidak terdeteksi.");
    const current = Number(await window.ethereum.request({ method: "eth_chainId" }));
    if (current === CHAIN_ID) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${CHAIN_ID.toString(16)}` }],
      });
      setChainId(CHAIN_ID);
    } catch {
      throw new Error("Ganti jaringan di dompet ke GIWA Sepolia (Chain ID 91342).");
    }
  }

  function makeClients(walletAddress: Address): { wallet: WalletClient; publicClient: PublicClient } {
    if (!window.ethereum) throw new Error("Dompet tidak terdeteksi.");
    return {
      wallet: createWalletClient({
        chain: giwaSepolia,
        transport: custom(window.ethereum as Parameters<typeof custom>[0]),
        account: walletAddress,
      }),
      publicClient: getPublicClient(),
    };
  }

  async function connect() {
    setError("");
    setNotice("");
    try {
      if (!window.ethereum) throw new Error("Dompet Ethereum tidak ditemukan.");
      const accounts = (await window.ethereum.request({ method: "eth_requestAccounts" })) as string[];
      const rawChain = (await window.ethereum.request({ method: "eth_chainId" })) as string;
      setAccount(accounts[0] ?? null);
      setChainId(Number(rawChain));
      if (Number(rawChain) !== CHAIN_ID) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: `0x${CHAIN_ID.toString(16)}` }],
          });
          setChainId(CHAIN_ID);
        } catch {
          setError("Pilih GIWA Sepolia (Chain ID 91342) di dompet terlebih dahulu.");
        }
      }
    } catch (cause) {
      setError(message(cause));
    }
  }

  async function handlePreview() {
    setError("");
    setNotice("");
    setPreview(null);
    if (!account) {
      setError("Connect wallet dulu.");
      return;
    }
    if (!form.name.trim() || !form.symbol.trim() || !form.metadataURI.trim()) {
      setError("Isi nama token, symbol, dan metadata URI.");
      return;
    }
    if (Number(form.minutes) <= 0) {
      setError("Batas waktu harus lebih dari 0 menit.");
      return;
    }

    setBusy("Mencari template aktif di factory GIWA...");
    try {
      await ensureChain();
      const publicClient = getPublicClient();
      let resolved = templateRef.current;
      if (!resolved) {
        const cached = readTemplateCache();
        if (cached?.matchesReviewedPolicy) {
          const cache: ActiveTemplateCache = {
            chainId: cached.chainId,
            registry: cached.registry as Address,
            templateId: BigInt(cached.templateId),
            templateDecimals: cached.templateDecimals,
            matchesReviewedPolicy: true,
          };
          const verified = await resolveCachedTemplate(publicClient, cache);
          if (verified) {
            resolved = {
              template: verified,
              templateId: verified.configId,
              templateDecimals: verified.config.tokenDecimals,
              matchesReviewedPolicy: true,
            };
            templateRef.current = resolved;
          }
        }
        if (!resolved) {
          const active = await resolveActiveTemplate(publicClient);
          resolved = {
            template: active.template,
            templateId: active.templateId,
            templateDecimals: active.template.config.tokenDecimals,
            matchesReviewedPolicy: active.matchesReviewedPolicy,
          };
          templateRef.current = resolved;
          if (active.matchesReviewedPolicy) {
            writeTemplateCache({
              chainId: CHAIN_ID,
              registry: active.registry,
              templateId: active.templateId.toString(),
              templateDecimals: active.template.config.tokenDecimals,
              matchesReviewedPolicy: true,
            });
          }
        }
      }
      const decimals = resolved.templateDecimals;

      const saleSupplyRaw = parseUnits(form.saleSupply, decimals);
      const thresholdRaw = parseUnits(form.threshold, 18);
      const quoteRaw = parseUnits(form.firstBuy, 18);
      const minimumBaseRaw = parseUnits(form.minOut, decimals);

      if (saleSupplyRaw <= 0n || thresholdRaw <= 0n || quoteRaw <= 0n || minimumBaseRaw <= 0n) {
        throw new Error("Semua nilai angka harus positif.");
      }

      const feeData = await publicClient.getGasPrice();
      const maxFeePerGasWei = feeData > 0n ? feeData * 3n : 1n;
      const walletAddress = getAddress(account) as Address;

      const input: AtomicInput = {
        account: walletAddress,
        recipients: {
          configOwner: walletAddress,
          partnerRecipient: getAddress(form.partner || account) as Address,
          liquidityPartner: getAddress(form.liquidity || account) as Address,
          leftoverReceiver: getAddress(form.leftover || account) as Address,
        },
        saleSupplyRaw,
        quoteThresholdRaw: thresholdRaw,
        name: form.name.trim(),
        symbol: form.symbol.trim().toUpperCase(),
        metadataURI: form.metadataURI.trim(),
        quoteRaw,
        minimumBaseRaw,
        deadline: BigInt(Math.floor(Date.now() / 1000) + Number(form.minutes) * 60),
        maxFeePerGasWei,
      };

      setBusy("Membuat rencana... (belum menandatangani)");
      const result = await planAtomicCreation(publicClient, input, resolved.template);
      setPreview({
        input,
        plan: result.plan,
        templateDecimals: decimals,
        templateId: resolved.templateId,
        templateMatchesReviewedPolicy: resolved.matchesReviewedPolicy,
      });
      setNotice("Pratinjau dibuat. Tidak ada transaksi yang ditandatangani.");
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(null);
    }
  }

  async function sendPlan(
    wallet: WalletClient,
    publicClient: PublicClient,
    walletAddress: Address,
    plan: AtomicPlan,
  ) {
    const transaction = plan.transaction;
    // Simulate the exact request before asking the wallet to sign.
    await publicClient.call({
      account: walletAddress,
      to: transaction.to,
      data: transaction.data,
      value: transaction.value ?? 0n,
    });
    return wallet.sendTransaction({
      account: walletAddress,
      chain: giwaSepolia,
      to: transaction.to,
      data: transaction.data,
      value: transaction.value ?? 0n,
    });
  }

  async function handleExecuteCreate() {
    if (!preview || !account) return;
    setError("");
    setNotice("");
    setBusy("Menyiapkan transaksi...");
    try {
      const walletAddress = getAddress(account) as Address;
      const { wallet, publicClient } = makeClients(walletAddress);
      let currentPlan: AtomicPlan = preview.plan;
      let hash: `0x${string}`;

      if (currentPlan.status === "APPROVAL_REQUIRED") {
        setBusy("Langkah 1/2: approval WETH...");
        hash = await sendPlan(wallet, publicClient, walletAddress, currentPlan);
        const approvalReceipt = await publicClient.waitForTransactionReceipt({ hash });
        if (approvalReceipt.status !== "success") {
          throw new Error("Approval WETH gagal atau direvert.");
        }

        setBusy("Langkah 2/2: merencanakan ulang di block baru...");
        const fresh = await planAtomicCreation(
          publicClient,
          preview.input,
          templateRef.current?.template,
        );
        if (fresh.plan.status !== "READY") {
          throw new Error("Setelah approval, rencana belum READY. Pratinjau ulang.");
        }
        currentPlan = fresh.plan;
      }

      setBusy("Menandatangani dan mengirim transaksi atomic...");
      hash = await sendPlan(
        wallet,
        publicClient,
        walletAddress,
        currentPlan,
      );
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const details = parseAtomicReceipt(
        receipt,
        walletAddress,
        preview.input.minimumBaseRaw,
        preview.templateDecimals,
      );

      setCreation(details);
      setBuyCurve(details.curve);
      setPreview(null);
      setNotice("Token dibuat dan pembelian pertama berhasil. Simpan hash transaksi untuk rekonsiliasi.");
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(null);
    }
  }

  async function handlePreviewBuy() {
    setError("");
    setNotice("");
    setBuyResult(null);
    setBuyPreview(null);
    if (!account) {
      setError("Connect wallet dulu.");
      return;
    }
    const curve = buyCurve || creation?.curve;
    if (!curve || !isAddress(curve)) {
      setError("Masukkan alamat curve terlebih dahulu (atau buat token di sini).");
      return;
    }
    if (Number(buySlippage) <= 0) {
      setError("Slippage harus lebih dari 0.");
      return;
    }

    setBusy("Mengambil quote...");
    try {
      await ensureChain();
      const walletAddress = getAddress(account) as Address;
      const publicClient = getPublicClient();
      const swaps = await AmmoraSwapClient.create(publicClient, {
        deploymentCatalog: { [CHAIN_ID]: giwaSepoliaAutoRouteDeployment },
      });
      const prepared = await swaps.prepareExactIn({
        model: "dbc",
        pool: getAddress(curve) as Address,
        tokenIn: WETH,
        inputAsset: "erc20",
        amountIn: parseUnits(buyAmount, 18),
        payer: walletAddress,
        recipient: walletAddress,
        slippageBps: Number(buySlippage),
        executionMode: "direct-wallet",
      });
      const outDecimals = await publicClient.readContract({
        address: prepared.quote.tokenOut,
        abi: erc20Abi,
        functionName: "decimals",
      });
      setBuyPreview({ prepared, outDecimals });
      setNotice("Quote siap. Belum ada transaksi yang ditandatangani.");
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(null);
    }
  }

  async function handleExecuteBuy() {
    if (!buyPreview || !account) return;
    setError("");
    setNotice("");
    setBusy("Menyiapkan swap...");
    try {
      const walletAddress = getAddress(account) as Address;
      const { wallet, publicClient } = makeClients(walletAddress);
      setBusy("Menandatangani / mengapproval...");
      const result = await buyPreview.prepared.execute(wallet, {
        sendApprovals: true,
        exactApproval: true,
        onStatus: (status) => {
          switch (status.type) {
            case "quote-refreshed":
              setBusy("Menyegarkan quote...");
              break;
            case "approval-requested":
              setBusy("Browser meminta approval token...");
              break;
            case "approval-submitted":
              setBusy("Approval terkirim...");
              break;
            case "approval-confirmed":
              setBusy("Approval terkonfirmasi...");
              break;
            case "swap-requested":
              setBusy("Menyiapkan swap...");
              break;
            case "swap-submitted":
              setBusy("Swap terkirim...");
              break;
            case "swap-confirmed":
              setBusy("Swap terkonfirmasi...");
              break;
          }
        },
      });
      const outDecimals = await publicClient.readContract({
        address: result.quote.tokenOut,
        abi: erc20Abi,
        functionName: "decimals",
      });
      setBuyResult({
        hash: result.hash,
        quote: result.quote,
        amountReceived: result.amountReceived,
        outDecimals,
      });
      setBuyPreview(null);
      setNotice("Swap selesai dan output diverifikasi pada block receipt.");
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(null);
    }
  }

  const wrongChain = chainId !== null && chainId !== CHAIN_ID;

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-ink text-white">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_5%,rgba(52,211,153,0.14),transparent_40%),radial-gradient(circle_at_85%_20%,rgba(34,211,238,0.1),transparent_42%)]" />
        <div className="grid-bg absolute inset-0 opacity-40" />
      </div>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#030a08]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-emerald-400">
              BERKAH LAUNCHPAD
            </p>
            <h1 className="text-2xl font-black">Console token & trading</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-emerald-400/30 px-3 py-1.5 text-xs text-emerald-300">
              GIWA Sepolia · 91342
            </span>
            {account ? (
              <button
                type="button"
                onClick={() => {
                  setAccount(null);
                  setChainId(null);
                }}
                className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-slate-300 hover:border-emerald-400 hover:text-emerald-300"
              >
                {short(account)} · Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={connect}
                className="rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-bold text-[#071311] hover:bg-emerald-300"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-8">
        {error && (
          <div role="alert" className="mb-5 rounded-2xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-100">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="mb-5 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm text-emerald-100">
            {notice}
          </div>
        )}

        {!account ? (
          <div className="glass-strong p-8 text-center">
            <h2 className="text-xl font-black">Hubungkan dompet untuk mulai</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-400">
              Wallet yang sama harus menjadi Config owner, Creator, dan penerima first buy.
              Buat token dan beli token pertama hanya setelah pratinjau di-review.
            </p>
            <button
              type="button"
              onClick={connect}
              className="mt-6 rounded-full bg-emerald-400 px-7 py-3 font-bold text-[#071311] hover:bg-emerald-300"
            >
              Connect Wallet
            </button>
          </div>
        ) : wrongChain ? (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-6 text-sm text-amber-100">
            Dompet berada di network lain. Pilih GIWA Sepolia (Chain ID 91342) di dompet,
            lalu muat ulang halaman ini.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="glass-strong p-6">
              <h2 className="text-xl font-black">Buat token & beli token pertama</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Jalankan atomic: buat Config, token + ALC, dan first buy dalam satu transaksi.
                Config owner, Creator, dan payer harus wallet yang sama. First buy memakai WETH.
                Desimal token diambil dari template aktif di registry config factory GIWA
                (preferensi kebijakan template reviewed #6); supply diparse dengan desimal itu.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Nama token
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    placeholder="Contoh: Berkah Token"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Symbol
                  <input
                    className={`${inputClass} mt-2 uppercase`}
                    value={form.symbol}
                    onChange={(event) => update("symbol", event.target.value)}
                    maxLength={10}
                    placeholder="BRK"
                  />
                </label>
                <label className="block text-sm font-semibold sm:col-span-2">
                  Metadata URI
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.metadataURI}
                    onChange={(event) => update("metadataURI", event.target.value)}
                    placeholder="ipfs://... atau https://..."
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Supply token
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.saleSupply}
                    onChange={(event) => update("saleSupply", event.target.value)}
                    inputMode="decimal"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Ambang graduasi (WETH)
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.threshold}
                    onChange={(event) => update("threshold", event.target.value)}
                    inputMode="decimal"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  First buy (WETH)
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.firstBuy}
                    onChange={(event) => update("firstBuy", event.target.value)}
                    inputMode="decimal"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Minimum token keluar
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.minOut}
                    onChange={(event) => update("minOut", event.target.value)}
                    inputMode="decimal"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Batas waktu (menit)
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.minutes}
                    onChange={(event) => update("minutes", event.target.value)}
                    inputMode="numeric"
                  />
                </label>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <label className="block text-sm font-semibold">
                  Partner fee recipient
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.partner}
                    onChange={(event) => update("partner", event.target.value)}
                    placeholder="0x..."
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Liquidity partner
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.liquidity}
                    onChange={(event) => update("liquidity", event.target.value)}
                    placeholder="0x..."
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Leftover receiver
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.leftover}
                    onChange={(event) => update("leftover", event.target.value)}
                    placeholder="0x..."
                  />
                </label>
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-500">
                Config owner (wajib = wallet terhubung): {account}. Biarkan field
                recipient kosong untuk memakai wallet yang terhubung.
              </p>

              <button
                type="button"
                onClick={handlePreview}
                disabled={!account || Boolean(busy)}
                className="mt-5 w-full rounded-full bg-emerald-400 px-6 py-3 font-bold text-[#071311] hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Memproses..." : "Pratinjau transaksi"}
              </button>
            </section>

            <div className="space-y-6">
              {preview && (
                <section className="glass-strong border-emerald-400/25 bg-emerald-400/5 p-6">
                  <h2 className="text-lg font-black">Pratinjau siap ditandatangani</h2>
                  <p className="mt-2 text-sm text-slate-300">
                    Status rencana: <code className="text-emerald-300">{preview.plan.status}</code>
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Template aktif: #{preview.templateId.toString()}
                    {preview.templateMatchesReviewedPolicy
                      ? " — kebijakan sesuai template reviewed"
                      : " — fallback aktif (kebijakan reviewed tidak tersedia)"}
                  </p>
                  {!preview.templateMatchesReviewedPolicy && (
                    <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-400/10 p-2 text-xs text-amber-100">
                      Template reviewed #6 masih non-aktif dan tidak ada template dengan kebijakan yang
                      sama yang aktif. Rencana memakai template aktif terpilih; periksa fee/parameter
                      sebelum menandatangani.
                    </p>
                  )}
                  {preview.plan.status === "APPROVAL_REQUIRED" ? (
                    <p className="mt-2 text-sm text-slate-300">
                      Langkah pertama adalah approval WETH. Setelah terkonfirmasi, SDK akan
                      merencanakan ulang transaksi atomic di block baru.
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-slate-300">
                      Transaksi atomic mencakup Config, token/ALC, dan first buy.
                    </p>
                  )}
                  <p className="mt-3 break-all text-xs text-slate-400">
                    Review hash:{" "}
                    {String((preview.plan as { reviewHash?: string }).reviewHash ?? "—")}
                  </p>
                  <button
                    type="button"
                    onClick={handleExecuteCreate}
                    disabled={Boolean(busy)}
                    className="mt-4 w-full rounded-full bg-emerald-400 px-6 py-3 font-bold text-[#071311] hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? "Memproses..." : "Review & tanda tangan"}
                  </button>
                </section>
              )}

              <section className="glass-strong p-6">
                <h2 className="text-lg font-black">Hasil pembuatan token</h2>
                {creation ? (
                  <div className="mt-3 space-y-2 text-sm text-slate-300">
                    <p>
                      Token:{" "}
                      <a className="text-emerald-300 hover:underline" href={EXPLORER_ADDRESS(creation.token)} target="_blank" rel="noreferrer">
                        {short(creation.token)}
                      </a>
                    </p>
                    <p>
                      Curve:{" "}
                      <a className="text-emerald-300 hover:underline" href={EXPLORER_ADDRESS(creation.curve)} target="_blank" rel="noreferrer">
                        {short(creation.curve)}
                      </a>
                    </p>
                    <p>Config ID: {creation.configId.toString()}</p>
                    <p className="break-all text-xs text-slate-400">Config hash: {creation.configHash}</p>
                    <p>Output first buy: {formatUnits(creation.amountOut, creation.tokenDecimals)} token</p>
                    <p>Input terpakai: {formatUnits(creation.consumedAmountIn, 18)} WETH</p>
                    <a className="inline-block text-emerald-300 hover:underline" href={EXPLORER_TX(creation.txHash)} target="_blank" rel="noreferrer">
                      Lihat transaksi di explorer
                    </a>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-400">
                    Belum ada token. Pratinjau lalu tanda tangan untuk memulai.
                  </p>
                )}
              </section>

              <section className="glass-strong p-6">
                <h2 className="text-lg font-black">Beli token tambah</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Swap WETH → token di ALC pre-graduation (model dbc). Perhatikan quote dan
                  minimum output sebelum menandatangani.
                </p>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold sm:col-span-2">
                    Alamat curve
                    <input
                      className={`${inputClass} mt-2`}
                      value={buyCurve}
                      onChange={(event) => setBuyCurve(event.target.value)}
                      placeholder={creation ? creation.curve : "0x..."}
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    Jumlah WETH
                    <input
                      className={`${inputClass} mt-2`}
                      value={buyAmount}
                      onChange={(event) => setBuyAmount(event.target.value)}
                      inputMode="decimal"
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    Slippage (bps)
                    <input
                      className={`${inputClass} mt-2`}
                      value={buySlippage}
                      onChange={(event) => setBuySlippage(event.target.value)}
                      inputMode="numeric"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handlePreviewBuy}
                  disabled={!account || Boolean(busy)}
                  className="mt-4 w-full rounded-full border border-emerald-400/40 px-6 py-3 text-sm font-bold text-emerald-300 hover:bg-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Pratinjau swap
                </button>

                {buyPreview && (
                  <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-slate-300">
                    <p>
                      Bayar: {formatUnits(buyPreview.prepared.quote.amountIn, 18)} WETH
                    </p>
                    <p>
                      Perkiraan keluar:{" "}
                      {formatUnits(buyPreview.prepared.quote.expectedAmountOut, buyPreview.outDecimals)} token
                    </p>
                    <p>
                      Minimum keluar:{" "}
                      {formatUnits(buyPreview.prepared.quote.minimumAmountOut, buyPreview.outDecimals)} token
                    </p>
                    <p className="break-all text-xs text-slate-400">
                      Token keluar: {buyPreview.prepared.quote.tokenOut}
                    </p>
                    <button
                      type="button"
                      onClick={handleExecuteBuy}
                      disabled={Boolean(busy)}
                      className="mt-3 w-full rounded-full bg-emerald-400 px-5 py-3 text-sm font-bold text-[#071311] hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busy ? "Memproses..." : "Execute swap"}
                    </button>
                  </div>
                )}

                {buyResult && (
                  <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm text-emerald-100">
                    <p>Swap selesai.</p>
                    <p>
                      Diterima:{" "}
                      {formatUnits(
                        buyResult.amountReceived ?? buyResult.quote.expectedAmountOut,
                        buyResult.outDecimals,
                      )}{" "}
                      token
                    </p>
                    <a className="inline-block mt-1 text-emerald-300 hover:underline" href={EXPLORER_TX(buyResult.hash)} target="_blank" rel="noreferrer">
                      Lihat transaksi
                    </a>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}