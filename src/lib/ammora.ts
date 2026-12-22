import {
  AmmoraV4MigrationMode,
  ammoraLaunchConfigRegistryV4Abi,
  ammoraLaunchFactoryV4Abi,
  buildSingleSegmentCurve,
  concentratedDepositQuote,
  createConfigAndPoolWithFirstBuy,
  parseAmmoraV4ConfigCreatedReceipt,
  parseAmmoraV4LaunchCreatedReceipt,
  parseAmmoraV4SwapReceipt,
  assertAmmoraV4Config,
  type AmmoraV4Config,
  type AmmoraV4ConfigSnapshot,
  type AmmoraV4Segment,
} from "@ammora-protocol/sdk";
import type { Address, PublicClient, TransactionReceipt } from "viem";
import {
  CONFIG_REGISTRY,
  FIRST_BUY_EXECUTOR,
  LAUNCH_FACTORY,
  TEMPLATE_HASH,
  TEMPLATE_ID,
} from "./giwa";

export type RecipientPolicy = {
  configOwner: Address;
  partnerRecipient: Address;
  liquidityPartner: Address;
  leftoverReceiver: Address;
};

export type AtomicInput = {
  account: Address;
  recipients: RecipientPolicy;
  saleSupplyRaw: bigint;
  quoteThresholdRaw: bigint;
  name: string;
  symbol: string;
  metadataURI: string;
  quoteRaw: bigint;
  minimumBaseRaw: bigint;
  deadline: bigint;
  maxFeePerGasWei: bigint;
};

export type AtomicPlan = Awaited<ReturnType<typeof createConfigAndPoolWithFirstBuy>>;

function assertLaunchCapacity(config: AmmoraV4Config, segments: readonly AmmoraV4Segment[]) {
  assertAmmoraV4Config(config, segments);
}

/**
 * Derives a registry-valid Config from the selected active template. This
 * mirrors the reviewed example helper: all coupled economics stay inherited,
 * only the four recipient roles are replaced, and the result is re-validated
 * before signing.
 */
export function deriveConfigFromTemplate(
  template: Pick<AmmoraV4ConfigSnapshot, "config">,
  saleSupply: bigint,
  migrationQuoteThreshold: bigint,
): { config: AmmoraV4Config; curve: readonly AmmoraV4Segment[] } {
  if (saleSupply <= 0n || migrationQuoteThreshold <= 0n) {
    throw new RangeError("sale supply and quote threshold must be positive");
  }
  if (template.config.migrationMode !== AmmoraV4MigrationMode.Concentrated) {
    throw new RangeError("the selected template must use concentrated graduation");
  }

  const curve = buildSingleSegmentCurve(
    template.config.startSqrtPrice,
    saleSupply,
    migrationQuoteThreshold,
  );
  const segment = curve[0];
  if (!segment) throw new Error("single-segment curve construction returned no segment");

  const range = {
    sqrtPriceX64: segment.upperSqrtPrice,
    sqrtMinPriceX64: segment.lowerSqrtPrice,
    sqrtMaxPriceX64: segment.upperSqrtPrice * 2n,
  };
  const quoteFee =
    (migrationQuoteThreshold * BigInt(template.config.migrationQuoteFeeBps)) / 10_000n;
  const quoteAfterFee = migrationQuoteThreshold - quoteFee;
  const destination = concentratedDepositQuote(range, { quoteAmount: quoteAfterFee });
  const vesting = template.config.lockedBaseVesting;
  const lockedBase =
    vesting.cliffUnlockAmount + vesting.amountPerPeriod * BigInt(vesting.numberOfPeriods);

  const config: AmmoraV4Config = {
    ...template.config,
    totalSupply: saleSupply + destination.baseAmount + lockedBase,
    migrationQuoteThreshold,
    migrationBaseThreshold: destination.baseAmount,
    postMigrationSqrtMinPrice: range.sqrtMinPriceX64,
    postMigrationSqrtMaxPrice: range.sqrtMaxPriceX64,
    postMigrationLiquidity: destination.liquidity,
  };
  assertLaunchCapacity(config, curve);

  return { config, curve };
}

export type TemplateConfig = {
  configId: bigint;
  config: AmmoraV4Config;
  enabled: boolean;
};

type TemplateCore = TemplateConfig & { configHash: string };

async function readTemplateCore(
  publicClient: PublicClient,
  registry: Address,
  configId: bigint,
  blockNumber: bigint,
): Promise<TemplateCore> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const [config, configHash, enabled] = await Promise.all([
        publicClient.readContract({
          address: registry,
          abi: ammoraLaunchConfigRegistryV4Abi,
          functionName: "get",
          args: [configId],
          blockNumber,
        }),
        publicClient.readContract({
          address: registry,
          abi: ammoraLaunchConfigRegistryV4Abi,
          functionName: "configHash",
          args: [configId],
          blockNumber,
        }),
        publicClient.readContract({
          address: registry,
          abi: ammoraLaunchConfigRegistryV4Abi,
          functionName: "enabled",
          args: [configId],
          blockNumber,
        }),
      ]);
      return { configId, config: config as AmmoraV4Config, configHash, enabled };
    } catch (error) {
      lastError = error;
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function readFactoryConfigRegistry(
  publicClient: PublicClient,
  blockNumber: bigint,
): Promise<Address> {
  return publicClient.readContract({
    address: LAUNCH_FACTORY,
    abi: ammoraLaunchFactoryV4Abi,
    functionName: "configRegistry",
    blockNumber,
  });
}

async function buildParameters(
  publicClient: PublicClient,
  input: AtomicInput,
  template?: TemplateConfig,
) {
  if (input.account.toLowerCase() !== input.recipients.configOwner.toLowerCase()) {
    throw new Error("Config owner/Creator must be the connected wallet");
  }
  if (input.account.toLowerCase() === "0x0000000000000000000000000000000000000000") {
    throw new Error("Invalid connected account");
  }

  const activeTemplate =
    template ?? (await resolveActiveTemplate(publicClient)).template;

  if (!activeTemplate.enabled) {
    throw new Error(`Template #${activeTemplate.configId} is disabled`);
  }

  const { config: templateConfig, curve } = deriveConfigFromTemplate(
    activeTemplate,
    input.saleSupplyRaw,
    input.quoteThresholdRaw,
  );

  // Replace only the four explicit recipient roles; fee rates, LP ratios,
  // locks and vesting remain inherited from the reviewed template.
  const config: AmmoraV4Config = {
    ...templateConfig,
    partnerRecipient: input.recipients.partnerRecipient,
    leftoverReceiver: input.recipients.leftoverReceiver,
    liquidityDistribution: {
      ...templateConfig.liquidityDistribution,
      partner: input.recipients.liquidityPartner,
    },
  };
  assertLaunchCapacity(config, curve);

  return {
    parameters: {
      account: input.account,
      config,
      segments: curve,
      launch: {
        name: input.name,
        symbol: input.symbol,
        metadataURI: input.metadataURI,
        creatorMetadataURI: input.metadataURI,
        tokenDecimals: activeTemplate.config.tokenDecimals,
      },
      firstBuys: [
        {
          includedQuoteAmountRaw: input.quoteRaw,
          minimumBaseAmountOutRaw: input.minimumBaseRaw,
          allowPartialFill: false,
          recipient: input.account,
        },
      ],
      deadline: input.deadline,
      allowancePolicy: "prepare-approval" as const,
      gas: {
        maxFeePerGasNativeRaw: input.maxFeePerGasWei,
        safetyMarginBps: 2000n,
      },
    },
    template: activeTemplate,
    config,
    curve,
  };
}

export async function planAtomicCreation(
  publicClient: PublicClient,
  input: AtomicInput,
  template?: TemplateConfig,
) {
  const blockNumber = await publicClient.getBlockNumber();
  const built = await buildParameters(publicClient, input, template);
  const plan = await createConfigAndPoolWithFirstBuy(publicClient, {
    ...built.parameters,
    blockNumber,
  });
  return { ...built, plan, blockNumber };
}

const DERIVED_TEMPLATE_FIELDS = new Set([
  "totalSupply",
  "migrationQuoteThreshold",
  "migrationBaseThreshold",
  "postMigrationSqrtMaxPrice",
  "postMigrationLiquidity",
]);

function flattenConfig(input: unknown, prefix = ""): Map<string, string> {
  const entries: [string, string][] = [];
  for (const [key, entryValue] of Object.entries(input as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (
      entryValue !== null &&
      typeof entryValue === "object" &&
      !Array.isArray(entryValue) &&
      typeof entryValue !== "bigint"
    ) {
      entries.push(...flattenConfig(entryValue, path));
    } else {
      entries.push([path, typeof entryValue === "bigint" ? entryValue.toString() : String(entryValue)]);
    }
  }
  return new Map(entries);
}

/**
 * Compares the economic policy of two Configs. Fields that are derived from a
 * launch's sale supply / graduation threshold (and its resulting curve) are
 * excluded, because the same reviewed template legitimately differs there for
 * every launch. Everything else — fee rates, creator share, start price,
 * vesting, liquidity distribution — must be identical.
 */
function hasSameTemplatePolicy(
  candidate: AmmoraV4Config,
  reviewed: AmmoraV4Config,
): boolean {
  const candidateFields = flattenConfig(candidate);
  const reviewedFields = flattenConfig(reviewed);
  for (const [path, value] of candidateFields) {
    if (DERIVED_TEMPLATE_FIELDS.has(path)) continue;
    if (reviewedFields.get(path) !== value) return false;
  }
  for (const path of reviewedFields.keys()) {
    if (DERIVED_TEMPLATE_FIELDS.has(path)) continue;
    if (!candidateFields.has(path)) return false;
  }
  return true;
}

type ConfigSummary = { enabled: boolean; config: AmmoraV4Config };

type ConfigSummaryRead = {
  summaries: Map<bigint, ConfigSummary>;
  failedIds: bigint[];
};

async function readConfigSummaries(
  publicClient: PublicClient,
  registry: Address,
  from: bigint,
  to: bigint,
  blockNumber: bigint,
): Promise<ConfigSummaryRead> {
  const summaries = new Map<bigint, ConfigSummary>();
  const ids: bigint[] = [];
  for (let id = from; id <= to; id++) ids.push(id);

  const readOne = async (id: bigint) => {
    try {
      const [enabled, config] = await Promise.all([
        publicClient.readContract({
          address: registry,
          abi: ammoraLaunchConfigRegistryV4Abi,
          functionName: "enabled",
          args: [id],
          blockNumber,
        }),
        publicClient.readContract({
          address: registry,
          abi: ammoraLaunchConfigRegistryV4Abi,
          functionName: "get",
          args: [id],
          blockNumber,
        }),
      ]);
      summaries.set(id, { enabled, config: config as AmmoraV4Config });
      return true;
    } catch {
      return false;
    }
  };

  const readBatch = async (batch: bigint[], concurrency: number) => {
    for (let start = 0; start < batch.length; start += concurrency) {
      await Promise.all(batch.slice(start, start + concurrency).map(readOne));
    }
  };

  await readBatch(ids, 16);
  let pending = ids.filter((id) => !summaries.has(id));
  for (let attempt = 0; attempt < 3 && pending.length > 0; attempt++) {
    await readBatch(pending, 4);
    pending = ids.filter((id) => !summaries.has(id));
  }

  return { summaries, failedIds: pending };
}

export type ActiveTemplate = {
  template: TemplateConfig;
  templateId: bigint;
  registry: Address;
  blockNumber: bigint;
  /** False when the newest equivalent template is unavailable and an active fallback was used. */
  matchesReviewedPolicy: boolean;
};

export type ActiveTemplateCache = {
  chainId: number;
  registry: Address;
  templateId: bigint;
  templateDecimals: number;
  matchesReviewedPolicy: boolean;
};

/**
 * Verifies a previously resolved template against the chain before reusing it.
 * Returns null when the template is gone, disabled, decimal-incompatible or no
 * longer carries the reviewed policy, so the caller can fall back to a scan.
 */
export async function resolveCachedTemplate(
  publicClient: PublicClient,
  cache: ActiveTemplateCache,
): Promise<TemplateConfig | null> {
  const blockNumber = await publicClient.getBlockNumber();
  const registry = await readFactoryConfigRegistry(publicClient, blockNumber);
  if (registry.toLowerCase() !== cache.registry.toLowerCase()) return null;

  const reviewed = await readTemplateCore(publicClient, registry, TEMPLATE_ID, blockNumber);
  if (reviewed.configHash.toLowerCase() !== TEMPLATE_HASH.toLowerCase()) return null;

  const candidate = await readTemplateCore(
    publicClient,
    registry,
    cache.templateId,
    blockNumber,
  );
  if (!candidate.enabled) return null;
  if (candidate.config.tokenDecimals !== cache.templateDecimals) return null;
  if (!hasSameTemplatePolicy(candidate.config, reviewed.config)) return null;

  return {
    configId: candidate.configId,
    config: candidate.config,
    enabled: candidate.enabled,
  };
}

/**
 * Finds the template to launch with. The reviewed template #6 is used only as
 * the policy reference (it is disabled on GIWA Sepolia). We scan the config
 * registry owned by the launch factory, newest first, and pick the newest
 * enabled Config whose policy matches the reviewed one. If no reviewed-policy
 * template is enabled, we fall back to the newest enabled concentrated template
 * and report that explicitly.
 */
export async function resolveActiveTemplate(
  publicClient: PublicClient,
): Promise<ActiveTemplate> {
  const blockNumber = await publicClient.getBlockNumber();
  const registry = await readFactoryConfigRegistry(publicClient, blockNumber);

  const reviewed = await readTemplateCore(publicClient, registry, TEMPLATE_ID, blockNumber);
  if (reviewed.configHash.toLowerCase() !== TEMPLATE_HASH.toLowerCase()) {
    throw new Error("Reviewed template hash does not match the reviewed GIWA auto-route policy");
  }

  const nextConfigId = await publicClient.readContract({
    address: registry,
    abi: ammoraLaunchConfigRegistryV4Abi,
    functionName: "nextConfigId",
    blockNumber,
  });
  if (nextConfigId <= 1n) {
    throw new Error("No launch templates are registered in the GIWA Sepolia factory registry");
  }

  const { summaries } = await readConfigSummaries(
    publicClient,
    registry,
    1n,
    nextConfigId - 1n,
    blockNumber,
  );

  let fallback: { id: bigint; config: AmmoraV4Config } | null = null;
  for (let id = nextConfigId - 1n; id >= 1n; id--) {
    const summary = summaries.get(id);
    if (!summary?.enabled) continue;

    if (hasSameTemplatePolicy(summary.config, reviewed.config)) {
      return {
        template: {
          configId: id,
          config: summary.config,
          enabled: summary.enabled,
        },
        templateId: id,
        registry,
        blockNumber,
        matchesReviewedPolicy: true,
      };
    }

    if (!fallback && summary.config.migrationMode === AmmoraV4MigrationMode.Concentrated) {
      fallback = { id, config: summary.config };
    }
  }

  if (fallback) {
    return {
      template: {
        configId: fallback.id,
        config: fallback.config,
        enabled: true,
      },
      templateId: fallback.id,
      registry,
      blockNumber,
      matchesReviewedPolicy: false,
    };
  }

  throw new Error(
    "No active launch template with concentrated graduation is enabled in the GIWA Sepolia factory registry",
  );
}

export type AtomicReceiptDetails = {
  txHash: `0x${string}`;
  blockNumber: bigint;
  configId: bigint;
  configHash: string;
  token: `0x${string}`;
  curve: `0x${string}`;
  creator: string;
  trader: string;
  recipient: string;
  amountOut: bigint;
  consumedAmountIn: bigint;
  tokenDecimals: number;
};

/**
 * Verifies the atomic receipt before the UI treats creation as successful.
 * Predicted addresses/IDs are never accepted as proof.
 */
export function parseAtomicReceipt(
  receipt: TransactionReceipt,
  account: Address,
  minimumBaseRaw: bigint,
  tokenDecimals: number,
): AtomicReceiptDetails {
  if (receipt.status !== "success") throw new Error("Transaction reverted");

  const config = parseAmmoraV4ConfigCreatedReceipt(receipt, CONFIG_REGISTRY);
  const launch = parseAmmoraV4LaunchCreatedReceipt(receipt, LAUNCH_FACTORY);
  const swap = parseAmmoraV4SwapReceipt(receipt, launch.curve);

  if (launch.configId !== config.configId) throw new Error("Receipt Config ID mismatch");
  if (launch.configHash.toLowerCase() !== config.configHash.toLowerCase()) {
    throw new Error("Receipt Config hash mismatch");
  }
  if (launch.creator.toLowerCase() !== account.toLowerCase()) {
    throw new Error("Receipt Creator is not the connected wallet");
  }
  if (swap.trader.toLowerCase() !== FIRST_BUY_EXECUTOR.toLowerCase()) {
    throw new Error("Receipt first-buy executor mismatch");
  }
  if (swap.recipient.toLowerCase() !== account.toLowerCase()) {
    throw new Error("Receipt first-buy recipient mismatch");
  }
  if (swap.consumedAmountIn <= 0n) throw new Error("Receipt consumed zero input");
  if (swap.amountOut < minimumBaseRaw) {
    throw new Error("Receipt output is below the reviewed minimum");
  }

  return {
    txHash: receipt.transactionHash,
    blockNumber: receipt.blockNumber,
    configId: config.configId,
    configHash: config.configHash,
    token: launch.token,
    curve: launch.curve,
    creator: launch.creator,
    trader: swap.trader,
    recipient: swap.recipient,
    amountOut: swap.amountOut,
    consumedAmountIn: swap.consumedAmountIn,
    tokenDecimals,
  };
}