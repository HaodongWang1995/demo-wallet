export function buildGraphQuery(rootField: string): string {
  const f = (rootField || "logEntries").trim() || "logEntries";
  return (
    `query Q {\n  ` +
    f +
    `(first: 100, orderBy: blockNumber, orderDirection: desc) {\n    id\n    sender\n    message\n    blockNumber\n  }\n}`
  );
}

/** 交易哈希：优先字段；否则从 id 解析（Studio 常见为 0x + 32 字节哈希 + logIndex 后缀，无前缀 "-"） */
export function resolveTxFromRow(row: {
  transactionHash?: string;
  txHash?: string;
  id?: string;
}): string {
  const t = row.transactionHash || row.txHash;
  if (t) return String(t);
  const id = row.id;
  if (!id || typeof id !== "string" || !id.startsWith("0x")) return "";
  const dash = id.indexOf("-");
  if (dash === 66) return id.slice(0, 66);
  if (id.length >= 66) return id.slice(0, 66);
  return "";
}

export const GRAPH_EP_KEY = "mylogGraphEndpoint";
export const GRAPH_FIELD_KEY = "mylogGraphRootField";

export type GraphRow = {
  id?: string;
  sender?: string;
  message?: string;
  blockNumber?: string | number;
  blockTimestamp?: string | number;
  transactionHash?: string;
  txHash?: string;
};
