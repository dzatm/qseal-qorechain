# QSeal — Quantum-Sealed Document Certificates

**Build Before Q-Day · Quantum Pass · QoreChain testnet (`qorechain-diana`)**

QSeal seals a document hash on QoreChain with a **hybrid post-quantum signed
transaction** (secp256k1 + ML-DSA-87, verified on chain by the validators).
Anyone can later prove that a document existed in exactly this form before
Q-Day — the day a quantum computer could forge classical signatures. Only the
SHA-256 hash goes on chain, never the document itself.

## What it does

- `seal(bytes32 docHash, string label)` — records the hash with the sealer,
  timestamp and block number. A hash can only be sealed once: the first seal
  is the proof of existence.
- `getSeal(bytes32)` / `isSealed(bytes32)` — read a seal back.
- A CLI (`pnpm seal`) that hashes a text or a file, seals it through the
  EVM authorisation window, and checks seals.
- A verifier (`pnpm verify <TX_HASH>`) that reads a transaction from the
  public REST endpoint and prints the post-quantum proof: the
  `PQCHybridSignature` extension and the `pqc_hybrid_verify` event with
  status `verified`.

## Run it in under 15 minutes

You need Node.js 22+, pnpm 9+ and Git. Everything runs on the QoreChain
**testnet**, where QOR has no value. Use a throwaway testnet account only —
never a wallet with real funds.

```bash
git clone <this-repo>
cd qseal
pnpm install

# 1. Create a throwaway testnet account (writes PRIVATE_KEY into .env)
node make-key.mjs
pnpm window recovery-code        # copy the QRC1... line into .env
pnpm window status               # shows your 0x... and qor1... addresses

# 2. Get 100 test QOR from the faucet (sign in, paste the qor1... address)
#    https://dashboard.qorechain.io/faucet

# 3. Register your ML-DSA-87 key and open the EVM authorisation window.
#    `open` sends the hybrid-signed transaction — note the `opened:` hash.
pnpm window register
pnpm window open

# 4. Deploy QSeal to the testnet
pnpm deploy:testnet

# 5. Seal a document and read it back
pnpm seal --text "hello quantum world" --label "my first certificate"
pnpm seal --check 0x<the-hash-printed-above>

# 6. Verify the hybrid signature on chain (use the `opened:` hash)
pnpm verify <HASH>
```

Local tests (no testnet needed):

```bash
pnpm test
```

## How the hybrid signing works here

An Ethereum transaction cannot carry a post-quantum signature. On QoreChain
you register your ML-DSA-87 key once (`pnpm window register`), then open a
short authorisation window with a hybrid-signed native transaction
(`pnpm window open`). During the window, normal EVM transactions — the
contract deploy, the `seal()` call — are admitted. The window-open
transaction itself carries both signatures; the validators verify both and
emit a `pqc_hybrid_verify` event with status `verified`. Step 6 above reads
that proof back from the public REST endpoint, and you can see the same
transaction in the explorer at https://explore.qore.network (switch to
Testnet).

## Testnet addresses

- Deployer / sealer account: `0x1d41C1b456cd8F5775f94a2F31719f231e173eCE`
  (`qor1r4qurdzkek84wa0efghnzuvlyv0pw0kwctc3hf`)
- QSeal contract: `0xC6a89261002E73359Cd84c766D104539E78a7A73`
  (deployed 2026-11-28; see
  `ignition/deployments/chain-9800/deployed_addresses.json`)
- PQC key registration tx: `9D750A372CC78A9C15E3FEFEDE2FF47B8D43A195A8AF1AE6E99A97B1B189774C`
- Hybrid window-open tx: `570D8C09F9BD5C1C653CAB35C5C3E75CD726024FD6252BD5DC54C6C6D2CC1F15`
  (dilithium5 hybrid signature verified on-chain, height 10912436)
- First seal tx: `0x44b5ab3d5a314bbf28c7b3dfc84d52cff058552e30b6f354049484b725487bc3`
  (block 10912468)

## Credits

Scaffolded with [`create-qorechain-dapp`](https://www.npmjs.com/package/create-qorechain-dapp)
(Hardhat template) and built with the QoreChain kits `@qorechain/sdk` and
`@qorechain/evm`, following the official
[Workshop 1 guide](https://docs.qorechain.io/build-before-qday/workshop-1).
The `QSeal` contract, its tests, and the `seal` / `verify` scripts are
original work for this fest. Example apps live in
[github.com/qorechain/build-before-qday](https://github.com/qorechain/build-before-qday).

## Licence

MIT — see [LICENSE](LICENSE).
