import type { InterfaceAbi } from "ethers";
import artifact from "../../../build/contracts/MyLog.json";

/** 与 Truffle `truffle compile` 产物同步，请先编译再 `pnpm dev` / `pnpm build`。 */
export const MYLOG_ABI = artifact.abi as InterfaceAbi;
