/**
 * seal.ts — seal a document hash on QoreChain testnet with QSeal.
 *
 * Usage:
 *   pnpm seal --text "hello quantum world" --label "my first certificate"
 *   pnpm seal --file ./document.pdf --label "thesis final"
 *   pnpm seal --check 0x<sha256hex>
 *
 * The seal transaction is an EVM transaction, so it needs a registered
 * ML-DSA-87 key and a live EVM authorisation window (pnpm window open).
 * The contract address is read from the Ignition deployment record, or
 * from QSEAL_ADDRESS in .env.
 */
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import {
  createPublicClient,
  createWalletClient,
  http,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

const RPC = "https://evm-testnet.qore.host";
const CHAIN_ID = 9800;

const ABI = [
  {
    type: "function",
    name: "seal",
    stateMutability: "nonpayable",
    inputs: [
      { name: "docHash", type: "bytes32" },
      { name: "label", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "getSeal",
    stateMutability: "view",
    inputs: [{ name: "docHash", type: "bytes32" }],
    outputs: [
      { name: "sealer", type: "address" },
      { name: "sealedAt", type: "uint64" },
      { name: "blockNumber", type: "uint64" },
      { name: "label", type: "string" },
    ],
  },
  {
    type: "function",
    name: "isSealed",
    stateMutability: "view",
    inputs: [{ name: "docHash", type: "bytes32" }],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

function argValue(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function contractAddress(): Address {
  const fromEnv = process.env.QSEAL_ADDRESS?.trim();
  if (fromEnv) return fromEnv as Address;
  const record = "ignition/deployments/chain-9800/deployed_addresses.json";
  if (existsSync(record)) {
    const parsed = JSON.parse(readFileSync(record, "utf8"));
    const found = Object.values(parsed).find(
      (v): v is string => typeof v === "string" && v.startsWith("0x"),
    );
    if (found) return found as Address;
  }
  throw new Error(
    "No QSeal address found. Deploy first (pnpm deploy:testnet) or set QSEAL_ADDRESS in .env.",
  );
}

function sha256Hex(data: Buffer | string): Hex {
  return `0x${createHash("sha256").update(data).digest("hex")}`;
}

async function main() {
  const chain = {
    id: CHAIN_ID,
    name: "QoreChain Testnet",
    nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
    rpcUrls: { default: { http: [RPC] } },
  } as const;
  const publicClient = createPublicClient({ chain, transport: http(RPC) });
  const address = contractAddress();

  const check = argValue("--check");
  if (check) {
    const docHash = check as Hex;
    const sealed = await publicClient.readContract({
      address,
      abi: ABI,
      functionName: "isSealed",
      args: [docHash],
    });
    console.log(`isSealed(${docHash}) = ${sealed}`);
    if (sealed) {
      const [sealer, sealedAt, blockNumber, label] =
        await publicClient.readContract({
          address,
          abi: ABI,
          functionName: "getSeal",
          args: [docHash],
        });
      console.log(`  sealer:      ${sealer}`);
      console.log(
        `  sealedAt:    ${new Date(Number(sealedAt) * 1000).toISOString()}`,
      );
      console.log(`  blockNumber: ${blockNumber}`);
      console.log(`  label:       ${label}`);
    }
    return;
  }

  const text = argValue("--text");
  const file = argValue("--file");
  const label = argValue("--label") ?? "untitled document";
  if (!text && !file) {
    console.error(
      'Usage: pnpm seal --text "..." --label "..."  |  pnpm seal --file path --label "..."  |  pnpm seal --check 0x<hash>',
    );
    process.exit(1);
  }
  const docHash = sha256Hex(file ? readFileSync(file) : (text as string));
  console.log(`document hash: ${docHash}`);

  const already = await publicClient.readContract({
    address,
    abi: ABI,
    functionName: "isSealed",
    args: [docHash],
  });
  if (already) {
    console.log("Already sealed. Run with --check to see the record.");
    return;
  }

  const key = process.env.PRIVATE_KEY?.trim();
  if (!key) throw new Error("PRIVATE_KEY missing in .env");
  const account = privateKeyToAccount(key as Hex);
  const wallet = createWalletClient({ chain, transport: http(RPC), account });

  const txHash = await wallet.writeContract({
    address,
    abi: ABI,
    functionName: "seal",
    args: [docHash, label],
  });
  console.log(`seal tx: ${txHash}`);
  const receipt = await publicClient.waitForTransactionReceipt({
    hash: txHash,
  });
  console.log(`status: ${receipt.status}, block: ${receipt.blockNumber}`);
  console.log(
    "Verify the hybrid signature of your window-open transaction with: pnpm verify <HASH>",
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
