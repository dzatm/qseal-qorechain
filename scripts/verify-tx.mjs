/**
 * verify-tx.mjs — read a QoreChain testnet transaction back from the
 * public REST endpoint and print the post-quantum proof:
 *   - tx_response.code (0 = success)
 *   - the PQCHybridSignature extension (ML-DSA-87 signature, 4,627 bytes)
 *   - the pqc_hybrid_verify event with status "verified"
 *
 * Usage: node scripts/verify-tx.mjs <TX_HASH>
 * (TX_HASH is the native-lane hash printed by `pnpm window open`,
 *  i.e. the `opened: <HASH>` line.)
 */
const REST = "https://api-testnet.qore.host";

const hash = process.argv[2];
if (!hash) {
  console.error("Usage: node scripts/verify-tx.mjs <TX_HASH>");
  process.exit(1);
}

const res = await fetch(`${REST}/cosmos/tx/v1beta1/txs/${hash}`);
if (!res.ok) {
  console.error(`REST answered HTTP ${res.status}. Wait a few seconds and retry.`);
  process.exit(1);
}
const body = await res.json();
const tx = body.tx_response ?? {};

console.log(`tx hash:   ${tx.txhash ?? hash}`);
console.log(`code:      ${tx.code} (0 = success)`);
console.log(`height:    ${tx.height}`);

const extensions =
  body.tx?.body?.extension_options ?? body.tx?.body?.non_critical_extension_options ?? [];
const hybrid = extensions.find((e) =>
  String(e["@type"] ?? "").includes("PQCHybridSignature"),
);
if (hybrid) {
  const sig = hybrid.signature ?? hybrid.pqc_signature ?? "";
  const bytes = typeof sig === "string" ? Buffer.from(sig, "base64").length : 0;
  console.log(`PQCHybridSignature extension: present (${bytes} bytes decoded)`);
} else {
  console.log("PQCHybridSignature extension: NOT FOUND");
}

const events = tx.events ?? [];
const verify = events.find((e) => e.type === "pqc_hybrid_verify");
if (verify) {
  const attrs = Object.fromEntries(
    (verify.attributes ?? []).map((a) => [a.key, a.value]),
  );
  console.log(`pqc_hybrid_verify event: ${JSON.stringify(attrs)}`);
} else {
  console.log("pqc_hybrid_verify event: NOT FOUND");
}

console.log(
  `explorer:  https://explore.qore.network (switch to Testnet, search the hash)`,
);
