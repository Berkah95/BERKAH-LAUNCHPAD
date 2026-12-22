import {
  AmmoraV4MigrationMode,
  buildSingleSegmentCurve,
  concentratedDepositQuote,
  createConfigAndPoolWithFirstBuy,
  getAmmoraV4ConfigAtBlock,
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
 * Derives a registry-valid Config from template #6. This mirrors the reviewed
 * example helper: all coupled economics stay inherited, only the four recipient
 * roles are replaced, and the result is re-validated before signing.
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
    throw new RangeError("template #6 must use concentrated graduation");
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

async function buildParameters(
  publicClient: PublicClient,
  input: AtomicInput,
  blockNumber: bigint,
) {
  if (input.account.toLowerCase() !== input.recipients.configOwner.toLowerCase()) {
    throw new Error("Config owner/Creator must be the connected wallet");
  }
  if (input.account.toLowerCase() === "0x0000000000000000000000000000000000000000") {
    throw new Error("Invalid connected account");
  }

  const template = (await getAmmoraV4ConfigAtBlock(
    publicClient,
    CONFIG_REGISTRY,
    TEMPLATE_ID,
    blockNumber,
  )) as AmmoraV4ConfigSnapshot & { configHash: string };

  if (template.configHash.toLowerCase() !== TEMPLATE_HASH.toLowerCase()) {
    throw new Error("Template #6 hash does not match the reviewed GIWA auto-route policy");
  }
  if (!template.enabled) throw new Error("Template #6 is disabled");

  const { config: templateConfig, curve } = deriveConfigFromTemplate(
    template,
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
        tokenDecimals: template.config.tokenDecimals,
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
    template,
    config,
    curve,
  };
}

export async function planAtomicCreation(publicClient: PublicClient, input: AtomicInput) {
  const blockNumber = await publicClient.getBlockNumber();
  const built = await buildParameters(publicClient, input, blockNumber);
  const plan = await createConfigAndPoolWithFirstBuy(publicClient, {
    ...built.parameters,
    blockNumber,
  });
  return { ...built, plan, blockNumber };
}

export async function getReviewedTemplate(publicClient: PublicClient) {
  const blockNumber = await publicClient.getBlockNumber();
  const template = (await getAmmoraV4ConfigAtBlock(
    publicClient,
    CONFIG_REGISTRY,
    TEMPLATE_ID,
    blockNumber,
  )) as AmmoraV4ConfigSnapshot & { configHash: string };

  if (template.configHash.toLowerCase() !== TEMPLATE_HASH.toLowerCase()) {
    throw new Error("Template #6 hash does not match the reviewed GIWA auto-route policy");
  }
  if (!template.enabled) throw new Error("Template #6 is disabled");

  return { template, blockNumber };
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