import { useMutation } from "@tanstack/react-query";
import { BrowserProvider, formatEther } from "ethers";
import { useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import {
  explorerTxUrl,
  isTransactionHash,
  tryUtf8MemoFromCalldata,
} from "../lib/txInputMemo";

export function TxMemoSection() {
  const { provider } = useWeb3();
  const [txHash, setTxHash] = useState("");
  const [memoStatus, setMemoStatus] = useState("");
  const [memoClass, setMemoClass] = useState<"" | "ok" | "err">("");
  const [detail, setDetail] = useState<{
    from: string;
    to: string | null;
    valueEth: string;
    dataHex: string;
    utf8Memo: string | null;
    explorer: string | null;
  } | null>(null);

  const fetchMutation = useMutation({
    mutationFn: async (hash: string) => {
      const h = hash.trim();
      if (!window.ethereum) throw new Error("需要浏览器注入的钱包（如 MetaMask）以查询当前网络");
      if (!isTransactionHash(h)) {
        throw new Error("请填写 0x 开头的 64 位十六进制交易哈希");
      }
      const p = provider ?? new BrowserProvider(window.ethereum);
      const tx = await p.getTransaction(h);
      if (!tx) {
        throw new Error("未找到该交易：请确认哈希正确，且 MetaMask 所选网络与交易所在链一致");
      }
      const net = await p.getNetwork();
      const dataHex = tx.data;
      const utf8 = tryUtf8MemoFromCalldata(dataHex);
      return {
        from: tx.from,
        to: tx.to,
        valueEth: formatEther(tx.value),
        dataHex,
        utf8Memo: utf8,
        explorer: explorerTxUrl(net.chainId, tx.hash),
      };
    },
    onMutate: () => {
      setMemoStatus("查询中…");
      setMemoClass("");
      setDetail(null);
    },
    onSuccess: (d) => {
      setDetail(d);
      if (!d.dataHex || d.dataHex === "0x") {
        setMemoStatus("该交易未携带 input 数据（常见为普通转 ETH）");
      } else if (d.utf8Memo) {
        setMemoStatus("已解析到 UTF-8 附言（见下方）");
      } else {
        setMemoStatus("input 非 UTF-8 明文，多为合约调用 calldata，请查看十六进制");
      }
      setMemoClass("ok");
    },
    onError: (e: Error & { shortMessage?: string }) => {
      setDetail(null);
      setMemoStatus(e.shortMessage || e.message || String(e));
      setMemoClass("err");
    },
  });

  const handleFetch = () => {
    fetchMutation.mutate(txHash.trim());
  };

  const dataPreview =
    detail && detail.dataHex && detail.dataHex !== "0x"
      ? detail.dataHex.length > 2000
        ? `${detail.dataHex.slice(0, 2000)}…（已截断）`
        : detail.dataHex
      : "";

  return (
    <section>
      <h2>交易附言（交易哈希）</h2>
      <p className="hint" style={{ marginTop: 0, marginBottom: "1rem" }}>
        以太坊没有独立「备注」字段；若在钱包里填过「十六进制数据」，或合约参数里含可读字符串，会出现在交易的{" "}
        <code>input</code> 中。此处用<strong>交易哈希</strong>（非钱包地址）向当前 MetaMask 所选网络查询。
      </p>
      <div className="row">
        <label htmlFor="txHashMemo">交易哈希（0x…64 位 hex）</label>
        <input
          id="txHashMemo"
          type="text"
          value={txHash}
          onChange={(e) => setTxHash(e.target.value)}
          placeholder="0xabc…"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div className="btns">
        <button type="button" disabled={fetchMutation.isPending} onClick={handleFetch}>
          获取交易与附言
        </button>
      </div>
      <p className={`status${memoClass ? ` ${memoClass}` : ""}`}>{memoStatus}</p>
      {detail && (
        <div className="log-box" style={{ marginTop: "0.75rem", maxHeight: "none" }}>
          <div style={{ marginBottom: "0.5rem" }}>
            <span style={{ color: "var(--muted)" }}>from</span> {detail.from}
          </div>
          <div style={{ marginBottom: "0.5rem" }}>
            <span style={{ color: "var(--muted)" }}>to</span>{" "}
            {detail.to ?? "（合约创建 / 无 to）"}
          </div>
          <div style={{ marginBottom: "0.5rem" }}>
            <span style={{ color: "var(--muted)" }}>value</span> {detail.valueEth} ETH
          </div>
          {detail.explorer && (
            <div style={{ marginBottom: "0.75rem" }}>
              <a href={detail.explorer} target="_blank" rel="noopener noreferrer">
                在区块浏览器打开该交易
              </a>
            </div>
          )}
          {detail.utf8Memo && (
            <div style={{ marginBottom: "0.75rem" }}>
              <div style={{ color: "var(--muted)", fontSize: "0.75rem", marginBottom: "0.25rem" }}>
                UTF-8 附言
              </div>
              <div style={{ whiteSpace: "pre-wrap" }}>{detail.utf8Memo}</div>
            </div>
          )}
          <div style={{ color: "var(--muted)", fontSize: "0.75rem", marginBottom: "0.25rem" }}>
            input（hex）
          </div>
          <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
            {detail.dataHex && detail.dataHex !== "0x" ? dataPreview : "0x（空）"}
          </div>
        </div>
      )}
    </section>
  );
}
