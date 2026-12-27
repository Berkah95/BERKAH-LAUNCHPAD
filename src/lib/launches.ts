import { ammoraLaunchFactoryV4Abi } from "@ammora-protocol/sdk";
import {
  getAddress,
  parseAbi,
  type Address,
  type PublicClient,
} from "viem";
import { CHAIN_ID, LAUNCH_FACTORY, getPublicClient } from "./giwa";

/**
 * Launch feed for the GIWA Sepolia Ammora launch factory.
 *
 * The list is built from `LaunchCreated` logs emitted by the factory, then
 * enriched with live curve state (sqrt price, reserves, thresholds, canonical
 * pool) and token metadata. There are no static token entries: if the RPC
 * fails the UI shows an explicit error state, never placeholder tokens.
 */

/** First 10k-block chunk that contains LaunchCreated events (observed on GIWA Sepolia). */
export const LAUNCH_LOG_START_BLOCK = 41_430_000n;

// Keep log chunks small and enrich via multicall batches.
const LOG_CHUNK = 2_000n;
const MAX_LOGS_PER_FETCH = 400;
const ENRICH_BATCH = 12;

export type LaunchLogEntry = {
  token: Address;
  curve: Address;
  creator: Address;
  configId: bigint;
  metadataURI: string;
  blockNumber: bigint;
  txHash: `0x${string}`;
};

export type LaunchToken = {
  token: Address;
  curve: Address;
  creator: Address;
  configId: bigint;
  metadataURI: string;
  blockNumber: bigint;
  txHash: `0x${string}`;
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: bigint;
  sqrtPrice: bigint;
  baseReserve: bigint;
  quoteReserve: bigint;
  migrationQuoteThreshold: bigint;
  migrationBaseThreshold: bigint;
  canonicalPool: Address;
  status: number;
  /** sqrtPrice^2 / 2^128, scaled by 1e18 (WETH per token). */
  priceRaw18: bigint;
  /** Price * totalSupply, scaled by 1e18 (WETH). */
  marketCapRaw18: bigint;
  progressBps: number;
  graduated: boolean;
  ready: boolean;
  /** True when one or more curve reads failed; price/progress may be incomplete. */
  degraded: boolean;
};

type LaunchCreatedEvent = Extract<(typeof ammoraLaunchFactoryV4Abi)[number], { type: "event" }>;

const launchEvent = ammoraLaunchFactoryV4Abi.find(
  (entry): entry is LaunchCreatedEvent => entry.type === "event" && entry.name === "LaunchCreated",
) as LaunchCreatedEvent;

if (!launchEvent) throw new Error("LaunchCreated event not found in the Ammora launch factory ABI");

const curveReadAbi = parseAbi([
  "function status() view returns (uint8)",
  "function sqrtPrice() view returns (uint128)",
  "function baseReserve() view returns (uint256)",
  "function quoteReserve() view returns (uint256)",
  "function migrationQuoteThreshold() view returns (uint128)",
  "function migrationBaseThreshold() view returns (uint128)",
  "function canonicalPool() view returns (address)",
  "function baseToken() view returns (address)",
  "function quoteToken() view returns (address)",
]);

const erc20ReadAbi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
]);

const Q18 = 1_000_000_000_000_000_000n;
const SQRT2_128 = 2n ** 128n;

function normalizeAddress(value: unknown, fallback: Address): Address {
  return typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value)
    ? (getAddress(value) as Address)
    : fallback;
}

function parseMetadata(uri: string): { name?: string; symbol?: string } {
  if (!uri) return {};
  const candidates = [uri];
  try {
    candidates.push(decodeURIComponent(uri));
  } catch {
    // Ignore malformed data URIs; the token contract remains authoritative.
  }
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as Record<string, unknown>;
      const name = typeof parsed.name === "string" ? parsed.name : undefined;
      const symbol = typeof parsed.symbol === "string" ? parsed.symbol : undefined;
      if (name || symbol) return { name, symbol };
    } catch {
      // Not JSON; try the next candidate.
    }
  }
  return {};
}

function chunks<T>(items: readonly T[], size: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}

async function withRetry<T>(fn: () => Promise<T>, attempts = 4): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await fn();
    } catch (cause) {
      lastError = cause;
      if (attempt < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

/** Fetch the newest LaunchCreated logs, walking back in RPC-safe 10k-block chunks. */
export async function fetchRecentLaunchLogs(
  limit: number,
  client: PublicClient = getPublicClient(),
  fromBlock: bigint = 0n,
): Promise<LaunchLogEntry[]> {
  const head = await client.getBlockNumber();
  const start = fromBlock > 0n ? fromBlock : LAUNCH_LOG_START_BLOCK;
  const end = head;

  const logs: LaunchLogEntry[] = [];
  const target = Math.max(limit, 100);
  let to = end;
  while (logs.length < target && to >= start) {
    const from = to - LOG_CHUNK + 1n > start ? to - LOG_CHUNK + 1n : start;
    const batch = await client.getLogs({
      address: LAUNCH_FACTORY,
      event: launchEvent,
      fromBlock: from,
      toBlock: to,
    });
    for (const log of batch) {
      const args = log.args as {
        token: Address;
        curve: Address;
        creator: Address;
        configId: bigint;
        metadataURI: string;
      };
      logs.push({
        token: getAddress(args.token),
        curve: getAddress(args.curve),
        creator: getAddress(args.creator),
        configId: args.configId,
        metadataURI: args.metadataURI ?? "",
        blockNumber: log.blockNumber,
        txHash: log.transactionHash,
      });
    }
    if (from === start || from === 0n) break;
    to = from - 1n;
  }

  // One entry per token: the newest LaunchCreated log wins.
  const byToken = new Map<string, LaunchLogEntry>();
  for (const entry of logs) {
    const key = entry.token.toLowerCase();
    const existing = byToken.get(key);
    if (!existing || entry.blockNumber > existing.blockNumber) byToken.set(key, entry);
  }

  return [...byToken.values()]
    .sort((a, b) => (a.blockNumber < b.blockNumber ? 1 : -1))
    .slice(0, limit);
}

async function readTokenMeta(
  client: PublicClient,
  entry: LaunchLogEntry,
): Promise<{ name: string; symbol: string; decimals: number; totalSupply: bigint }> {
  const fallback = parseMetadata(entry.metadataURI);
  const [name, symbol, decimals, totalSupply] = await Promise.all([
    withRetry(() => client.readContract({ address: entry.token, abi: erc20ReadAbi, functionName: "name" })),
    withRetry(() => client.readContract({ address: entry.token, abi: erc20ReadAbi, functionName: "symbol" })),
    withRetry(() => client.readContract({ address: entry.token, abi: erc20ReadAbi, functionName: "decimals" })),
    withRetry(() => client.readContract({ address: entry.token, abi: erc20ReadAbi, functionName: "totalSupply" })),
  ]);

  return {
    name: typeof name === "string" && name.trim() ? name : (fallback.name ?? "Unknown token"),
    symbol: typeof symbol === "string" && symbol.trim() ? symbol : (fallback.symbol ?? "???"),
    decimals: typeof decimals === "number" ? decimals : 18,
    totalSupply: typeof totalSupply === "bigint" ? totalSupply : 0n,
  };
}

function fallbackMeta(entry: LaunchLogEntry): {
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: bigint;
} {
  const meta = parseMetadata(entry.metadataURI);
  return {
    name: meta.name ?? "Unknown token",
    symbol: meta.symbol ?? "???",
    decimals: 18,
    totalSupply: 0n,
  };
}

async function readTokenMetaSafe(
  client: PublicClient,
  entry: LaunchLogEntry,
): Promise<{ name: string; symbol: string; decimals: number; totalSupply: bigint }> {
  try {
    return await readTokenMeta(client, entry);
  } catch {
    return fallbackMeta(entry);
  }
}

type MulticallBatch = { curve: readonly unknown[]; meta: readonly unknown[] };

/** viem wraps allow-failure multicall entries in { result, status }; unwrap them. */
function normalizeMulticall(results: readonly unknown[]): readonly unknown[] {
  return results.map((entry) => {
    if (entry && typeof entry === "object" && "status" in entry && "result" in entry) {
      const item = entry as { status: string; result: unknown };
      return item.status === "success" ? item.result : undefined;
    }
    return entry;
  });
}

/**
 * Reads a batch with two multicalls (curve state + ERC-20 metadata). The public
 * GIWA RPC rate-limits sequential `eth_call` storms, so this cuts ~1,200 calls
 * per 120 tokens down to a handful of batched requests.
 */
async function readBatchMulticall(
  client: PublicClient,
  batch: readonly LaunchLogEntry[],
): Promise<MulticallBatch> {
  const curveContracts = batch.flatMap((entry) =>
    curveReadAbi.map((fn) => ({ address: entry.curve, abi: curveReadAbi, functionName: fn.name })),
  );
  const metaContracts = batch.flatMap((entry) =>
    erc20ReadAbi.map((fn) => ({ address: entry.token, abi: erc20ReadAbi, functionName: fn.name })),
  );

  try {
    const [curve, meta] = await Promise.all([
      client.multicall({ contracts: curveContracts, allowFailure: true }),
      client.multicall({ contracts: metaContracts, allowFailure: true }),
    ]);
    const curveResults = normalizeMulticall(curve as readonly unknown[]);
    const metaResults = normalizeMulticall(meta as readonly unknown[]);
    return {
      curve: curveResults,
      meta: batch.map((_, index) => {
        const base = index * erc20ReadAbi.length;
        const values = metaResults.slice(base, base + erc20ReadAbi.length);
        return values.every((value) => value !== undefined)
          ? {
              name: values[0] as string,
              symbol: values[1] as string,
              decimals: values[2] as number | bigint,
              totalSupply: values[3] as bigint,
            }
          : undefined;
      }),
    };
  } catch {
    const curve = (
      await Promise.all(
        batch.map((entry) =>
          Promise.all(
            curveReadAbi.map((fn) =>
              withRetry(
                () => client.readContract({ address: entry.curve, abi: curveReadAbi, functionName: fn.name }),
                2,
              ).catch(() => undefined),
            ),
          ),
        ),
      )
    ).flat();
    const meta = await Promise.all(batch.map((entry) => readTokenMetaSafe(client, entry)));
    return { curve, meta };
  }
}

/**
 * Enrich launch entries with live curve state and token metadata. Reads are
 * batched in small groups so the public RPC is not stormed with 1,500 calls.
 */
export async function enrichLaunchTokens(
  entries: readonly LaunchLogEntry[],
  client: PublicClient = getPublicClient(),
): Promise<LaunchToken[]> {
  const tokens: LaunchToken[] = [];

  for (const batch of chunks(entries, ENRICH_BATCH)) {
    const { curve: curveReads, meta: tokenReads } = await readBatchMulticall(client, batch);

    batch.forEach((entry, index) => {
      const base = index * curveReadAbi.length;
      const pick = (offset: number) => curveReads[base + offset];
      const status = pick(0);
      const sqrtPrice = pick(1);
      const baseReserve = pick(2);
      const quoteReserve = pick(3);
      const migrationQuoteThreshold = pick(4);
      const migrationBaseThreshold = pick(5);
      const canonicalPool = pick(6);
      const meta = tokenReads[index] as
        | { name: string; symbol: string; decimals: number; totalSupply: bigint }
        | undefined;

      const statusValue =
        typeof status === "bigint" ? Number(status) : typeof status === "number" ? status : 0;
      const decimals =
        typeof meta?.decimals === "bigint"
          ? Number(meta.decimals)
          : typeof meta?.decimals === "number"
            ? meta.decimals
            : 18;
      const supply = typeof meta?.totalSupply === "bigint" ? meta.totalSupply : 0n;
      const complete = [
        status,
        sqrtPrice,
        quoteReserve,
        migrationQuoteThreshold,
        meta?.decimals,
        meta?.totalSupply,
      ].every((value) => value !== undefined);

      const sqrt = typeof sqrtPrice === "bigint" ? sqrtPrice : 0n;
      const priceRaw18 = (sqrt * sqrt * Q18) / SQRT2_128;
      const wholeSupply = supply / 10n ** BigInt(decimals);
      const marketCapRaw18 = (sqrt * sqrt * wholeSupply * Q18) / SQRT2_128;
      const quote = typeof quoteReserve === "bigint" ? quoteReserve : 0n;
      const threshold = typeof migrationQuoteThreshold === "bigint" ? migrationQuoteThreshold : 0n;
      const graduated = statusValue === 3;
      const ready = statusValue === 2;
      const progressBps =
        graduated || ready ? 10_000 : threshold > 0n ? Number((quote * 10_000n) / threshold) : 0;

      tokens.push({
        token: entry.token,
        curve: entry.curve,
        creator: entry.creator,
        configId: entry.configId,
        metadataURI: entry.metadataURI,
        blockNumber: entry.blockNumber,
        txHash: entry.txHash,
        name: meta?.name ?? "Unknown token",
        symbol: meta?.symbol ?? "???",
        decimals,
        totalSupply: supply,
        sqrtPrice: sqrt,
        baseReserve: typeof baseReserve === "bigint" ? baseReserve : 0n,
        quoteReserve: quote,
        migrationQuoteThreshold: threshold,
        migrationBaseThreshold: typeof migrationBaseThreshold === "bigint" ? migrationBaseThreshold : 0n,
        canonicalPool: normalizeAddress(canonicalPool, "0x0000000000000000000000000000000000000000"),
        status: statusValue,
        priceRaw18,
        marketCapRaw18,
        progressBps: Math.max(0, Math.min(10_000, progressBps)),
        graduated,
        ready,
        degraded: !complete,
      });
    });
  }

  return tokens.sort((a, b) => (a.blockNumber < b.blockNumber ? 1 : -1));
}

/**
   * Fetch logs older than a cursor, newest first, for incremental "load more"
   * on the full on-chain page. Kept separate from fetchRecentLaunchLogs so the
   * first page never re-reads the newest block range.
   */
export async function fetchLaunchLogsBefore(
  beforeBlock: bigint,
  limit: number,
  client: PublicClient = getPublicClient(),
): Promise<LaunchLogEntry[]> {
  const target = Math.max(limit, 100);
  const logs: LaunchLogEntry[] = [];
  let to = beforeBlock - 1n;

  while (logs.length < target && to >= LAUNCH_LOG_START_BLOCK) {
    const from = to - LOG_CHUNK + 1n > LAUNCH_LOG_START_BLOCK ? to - LOG_CHUNK + 1n : LAUNCH_LOG_START_BLOCK;
    const batch = await client.getLogs({
      address: LAUNCH_FACTORY,
      event: launchEvent,
      fromBlock: from,
      toBlock: to,
    });
    for (const log of batch) {
      const args = log.args as {
        token: Address;
        curve: Address;
        creator: Address;
        configId: bigint;
        metadataURI: string;
      };
      logs.push({
        token: getAddress(args.token),
        curve: getAddress(args.curve),
        creator: getAddress(args.creator),
        configId: args.configId,
        metadataURI: args.metadataURI ?? "",
        blockNumber: log.blockNumber,
        txHash: log.transactionHash,
      });
    }
    if (from === LAUNCH_LOG_START_BLOCK) break;
    to = from - 1n;
  }

  const byToken = new Map<string, LaunchLogEntry>();
  for (const entry of logs) {
    const key = entry.token.toLowerCase();
    const existing = byToken.get(key);
    if (!existing || entry.blockNumber > existing.blockNumber) byToken.set(key, entry);
  }

  return [...byToken.values()]
    .sort((a, b) => (a.blockNumber < b.blockNumber ? 1 : -1))
    .slice(0, limit);
}

/** Reconstruct the log entry for an enriched token so it can be re-read. */
export function toLaunchLogEntry(token: LaunchToken): LaunchLogEntry {
  return {
    token: token.token,
    curve: token.curve,
    creator: token.creator,
    configId: token.configId,
    metadataURI: token.metadataURI,
    blockNumber: token.blockNumber,
    txHash: token.txHash,
  };
}

export function mergeLaunchTokens(current: readonly LaunchToken[], incoming: readonly LaunchToken[]): LaunchToken[] {
  const byToken = new Map<string, LaunchToken>();
  for (const token of current) byToken.set(token.token.toLowerCase(), token);
  for (const token of incoming) byToken.set(token.token.toLowerCase(), token);
  return [...byToken.values()].sort((a, b) => (a.blockNumber < b.blockNumber ? 1 : -1)).slice(0, MAX_LOGS_PER_FETCH);
}

export function formatRaw18(raw: bigint, maximumFractionDigits = 6): string {
  if (typeof raw !== "bigint" || raw < 0n) return "—";
  const value = Number(formatUnitsForDisplay(raw, 18));
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "0";
  if (value < 0.0001 || value >= 1_000_000) return value.toExponential(4);
  return value.toLocaleString(undefined, { maximumFractionDigits });
}

// Small local formatter so the data layer stays free of viem display imports.
function formatUnitsForDisplay(raw: bigint, decimals: number): string {
  const factor = 10n ** BigInt(decimals);
  const integer = raw / factor;
  const fraction = raw % factor;
  if (fraction === 0n) return integer.toString();
  const fractionText = fraction.toString().padStart(decimals, "0").replace(/0+$/, "").slice(0, 18);
  return `${integer.toString()}.${fractionText}`;
}

export function statusLabelKey(status: number): "tokens.status.pending" | "tokens.status.active" | "tokens.status.ready" | "tokens.status.graduated" {
  if (status === 3) return "tokens.status.graduated";
  if (status === 2) return "tokens.status.ready";
  if (status === 1) return "tokens.status.active";
  return "tokens.status.pending";
}

export function isGraduated(token: Pick<LaunchToken, "graduated">): boolean {
  return token.graduated;
}

export type TokenStage = "new" | "almost" | "graduated";

/** 70% of the graduation quote threshold is the "almost graduated" band. */
export const ALMOST_PROGRESS_BPS = 7_000;

export function tokenStage(
  token: Pick<LaunchToken, "graduated" | "progressBps">,
): TokenStage {
  if (token.graduated) return "graduated";
  return token.progressBps >= ALMOST_PROGRESS_BPS ? "almost" : "new";
}

export function explorerTx(hash: string): string {
  return `https://sepolia-explorer.giwa.io/tx/${hash}`;
}

export function explorerAddress(address: string): string {
  return `https://sepolia-explorer.giwa.io/address/${address}`;
}

export { CHAIN_ID };