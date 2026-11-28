import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { keccak256, toBytes, zeroHash } from "viem";

const HASH_A = keccak256(toBytes("qseal test document A"));
const HASH_B = keccak256(toBytes("qseal test document B"));

describe("QSeal", async () => {
  // Runs on Hardhat's simulated network; no QoreChain endpoint is needed.
  const { viem } = await network.create();

  it("starts empty", async () => {
    const qseal = await viem.deployContract("QSeal", []);
    assert.equal(await qseal.read.sealCount(), 0n);
    assert.equal(await qseal.read.isSealed([HASH_A]), false);
  });

  it("seals a hash and reads it back", async () => {
    const qseal = await viem.deployContract("QSeal", []);
    const [wallet] = await viem.getWalletClients();

    await qseal.write.seal([HASH_A, "my first certificate"]);

    assert.equal(await qseal.read.sealCount(), 1n);
    assert.equal(await qseal.read.isSealed([HASH_A]), true);

    const [sealer, sealedAt, blockNumber, label] = (await qseal.read.getSeal([
      HASH_A,
    ])) as [string, bigint, bigint, string];
    assert.equal(sealer.toLowerCase(), wallet.account.address.toLowerCase());
    assert.ok(sealedAt > 0n);
    assert.ok(blockNumber > 0n);
    assert.equal(label, "my first certificate");
  });

  it("emits Sealed when sealing", async () => {
    const qseal = await viem.deployContract("QSeal", []);
    await viem.assertions.emit(
      qseal.write.seal([HASH_A, "event check"]),
      qseal,
      "Sealed",
    );
  });

  it("refuses to seal the same hash twice", async () => {
    const qseal = await viem.deployContract("QSeal", []);
    await qseal.write.seal([HASH_A, "first"]);
    await assert.rejects(qseal.write.seal([HASH_A, "second"]));
    assert.equal(await qseal.read.sealCount(), 1n);
  });

  it("refuses the empty hash", async () => {
    const qseal = await viem.deployContract("QSeal", []);
    await assert.rejects(qseal.write.seal([zeroHash, "nope"]));
  });

  it("seals different hashes independently", async () => {
    const qseal = await viem.deployContract("QSeal", []);
    await qseal.write.seal([HASH_A, "doc A"]);
    await qseal.write.seal([HASH_B, "doc B"]);
    assert.equal(await qseal.read.sealCount(), 2n);
    assert.equal(await qseal.read.isSealed([HASH_B]), true);
  });
});
