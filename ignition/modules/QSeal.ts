import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

/**
 * Deploys QSeal. On QoreChain the deployer needs a registered ML-DSA-87 key
 * and a live EVM authorisation window first (see README: pnpm window open).
 */
export default buildModule("QSealModule", (m) => {
  const qseal = m.contract("QSeal", []);
  return { qseal };
});
