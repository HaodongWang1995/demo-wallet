import { getBytes } from "ethers";

const TX_HASH_RE = /^0x[0-9a-fA-F]{64}$/;

export function isTransactionHash(s: string): boolean {
  return TX_HASH_RE.test(s.trim());
}

/** 将 calldata 尝试按 UTF-8 解成可读「附言」；失败则返回 null（多为合约 ABI 编码） */
export function tryUtf8MemoFromCalldata(dataHex: string): string | null {
  const d = dataHex.trim();
  if (!d || d === "0x") return null;
  try {
    const bytes = getBytes(d);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!text.trim()) return null;
    return text;
  } catch {
    return null;
  }
}

/** 交易详情页（按 chainId 粗映射；未知链返回 null） */
export function explorerTxUrl(chainId: bigint, txHash: string): string | null {
  const id = Number(chainId);
  const h = txHash.startsWith("0x") ? txHash : `0x${txHash}`;
  switch (id) {
    case 1:
      return `https://etherscan.io/tx/${h}`;
    case 11155111:
      return `https://sepolia.etherscan.io/tx/${h}`;
    case 5:
      return `https://goerli.etherscan.io/tx/${h}`;
    case 17000:
      return `https://holesky.etherscan.io/tx/${h}`;
    default:
      return null;
  }
}
