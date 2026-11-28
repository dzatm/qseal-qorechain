# AI usage — QSeal

This project was built with an AI coding agent (Muse) directed by the
human participant, who set the goal, chose the category, reviewed every
step, and will record the demo video and submit the project.

## Workflow

1. **Research.** The agent read the official fest rules, prizes page and
   docs (build.qorechain.io, docs.qorechain.io) and summarised the
   Quantum Pass requirements: scaffold with `create-qorechain-dapp`,
   connect QoreX, deploy on testnet, complete one hybrid-signed
   transaction.
2. **Scaffold.** The agent ran the official scaffolder
   (`create-qorechain-dapp -t hardhat --network testnet`), created a fresh
   throwaway testnet account (private key + QRC1 recovery code, stored only
   in a local `.env` that is never committed), and read the account address
   with `pnpm window status`.
3. **Original code.** The agent wrote the `QSeal` contract, its Hardhat
   tests (6 passing), the `seal` CLI and the `verify` script from scratch
   for this project. The template's example `Counter` contract was removed.
4. **Testing.** `pnpm test` (6 passing), `pnpm typecheck` and
   `pnpm build` all pass locally.
5. **On-chain steps.** The faucet claim, key registration, window opening,
   deployment and the first seal are run with the project's own scripts
   (`pnpm window register`, `pnpm window open`, `pnpm deploy:testnet`,
   `pnpm seal`), and the hybrid signature is verified from the public REST
   endpoint with `pnpm verify`.

## Human contribution

- Chose to enter Build Before Q-Day and picked the Quantum Pass category.
- Reviewed and approved the project concept (quantum-sealed certificates).
- Connects GitHub, X and QoreX, records the demo video, and submits.
- Reviews all code before it is pushed to the public repository.

## Tools used

- Muse (AI coding agent) for research, scaffolding, code and tests.
- Official QoreChain kits: `create-qorechain-dapp`, `@qorechain/sdk`,
  `@qorechain/evm`; Hardhat 3 + viem.
