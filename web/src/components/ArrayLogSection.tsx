import { useMutation, useQuery } from "@tanstack/react-query";
import { BrowserProvider, Contract, isAddress } from "ethers";
import { useState } from "react";
import { useContractAddress } from "../context/ContractAddressContext";
import { useWeb3 } from "../context/Web3Context";
import { MYLOG_ABI } from "../lib/myLogAbi";

function augmentArrayReadError(e: unknown): Error {
  const err = e as Error & { code?: string; shortMessage?: string };
  const msg = err.shortMessage || err.message || String(e);
  if (
    err.code === "BAD_DATA" ||
    /could not decode result/i.test(msg) ||
    /invalid length for result data/i.test(msg)
  ) {
    return new Error(
      `${msg} — 常见原因：当前链上该地址不是本页 ABI 对应的 MyLog，或地址来自「另一条网络」（Sepolia 与本地 Ganache 的部署地址不同，不能混用）。请将 MetaMask 切到要操作的那条链，填写在该链上 truffle migrate 得到的地址，并执行过 truffle compile 使 build/contracts 与合约一致。`
    );
  }
  return err instanceof Error ? err : new Error(String(e));
}

export function ArrayLogSection() {
  const { contractAddress } = useContractAddress();
  const { signer, provider, chainId } = useWeb3();
  const [message, setMessage] = useState("");
  const [txStatus, setTxStatus] = useState("");
  const [txClass, setTxClass] = useState<"" | "ok" | "err">("");

  const arrayQuery = useQuery({
    queryKey: ["mylog", "arrayLog", contractAddress.trim(), chainId?.toString() ?? ""],
    queryFn: async () => {
      if (!window.ethereum) {
        throw new Error("需要 MetaMask 以只读连接当前网络");
      }
      const addr = contractAddress.trim();
      if (!isAddress(addr)) throw new Error("请填写有效的合约地址");
      const p = provider ?? new BrowserProvider(window.ethereum);
      const net = await p.getNetwork();
      const code = await p.getCode(addr);
      if (!code || code === "0x") {
        throw new Error(
          `当前网络 chainId=${net.chainId} 上地址 ${addr} 无合约字节码，无法调用 getArrayLog。请确认 MetaMask 已切到本地 Ganache（或目标链），且合约地址为该链 migrate 输出中的 MyLog 地址。`
        );
      }
      const c = new Contract(addr, MYLOG_ABI, p);
      try {
        const rows = await c.getFunction("getArrayLog")();
        return rows as string[];
      } catch (e) {
        throw augmentArrayReadError(e);
      }
    },
    enabled: false,
  });

  const arrayLogMutation = useMutation({
    mutationFn: async (msg: string) => {
      if (!signer) throw new Error("请先连接 MetaMask");
      const addr = contractAddress.trim();
      if (!isAddress(addr)) {
        throw new Error("请填写有效的合约地址（0x 开头 42 字符）");
      }
      const conn = signer.provider;
      if (!conn) throw new Error("Signer 未关联 Provider，请重新连接钱包");
      const net = await conn.getNetwork();
      const code = await conn.getCode(addr);
      if (!code || code === "0x") {
        throw new Error(
          `当前网络 chainId=${net.chainId} 上该地址无合约。arrayLog 与网络、地址须一致（勿用 Sepolia 地址在 Ganache 上发交易）。`
        );
      }
      const c = new Contract(addr, MYLOG_ABI, signer);
      const tx = await c.getFunction("arrayLog")(msg);
      await tx.wait();
      return tx.hash;
    },
    onMutate: () => {
      setTxStatus("发送交易中…");
      setTxClass("");
    },
    onSuccess: (hash) => {
      setTxStatus(`已确认：${hash}`);
      setTxClass("ok");
    },
    onError: (e: Error & { shortMessage?: string }) => {
      setTxStatus(e.shortMessage || e.message || String(e));
      setTxClass("err");
    },
  });

  const handleGetArray = () => {
    setTxStatus("");
    setTxClass("");
    void arrayQuery.refetch().then((r) => {
      if (r.error) {
        const e = r.error as Error & { shortMessage?: string };
        setTxStatus(e.shortMessage || e.message || String(r.error));
        setTxClass("err");
      }
    });
  };

  const arrayText =
    arrayQuery.isFetching && !arrayQuery.data
      ? "读取中…"
      : arrayQuery.data
        ? arrayQuery.data.length
          ? arrayQuery.data.map((s, i) => `${i}. ${s}`).join("\n")
          : "（空数组）"
        : "";

  const logBoxClass =
    `log-box${!arrayText && !arrayQuery.isFetching ? " empty" : ""}`;

  return (
    <section>
      <h2>链上存储（string[]）</h2>
      <p className="hint" style={{ marginTop: 0, marginBottom: "1rem" }}>
        <strong>arrayLog / getArrayLog 与 log 一样，都只走 MetaMask 当前网络</strong>，没有写死 Sepolia。若你在
        Sepolia 上发过交易，请保持网络为 Sepolia 并使用该链上的合约地址；读本地 Ganache 时须切换到本地网络并填写
        <code>truffle migrate --network development</code> 得到的地址（与 Sepolia 地址通常不同）。
      </p>
      <div className="row">
        <label htmlFor="msgArray">写入一条到数组</label>
        <input
          id="msgArray"
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="例如：hello from browser"
        />
      </div>
      <div className="btns">
        <button
          type="button"
          disabled={arrayLogMutation.isPending}
          onClick={() => arrayLogMutation.mutate(message)}
        >
          arrayLog（需 gas）
        </button>
        <button
          type="button"
          className="secondary"
          disabled={arrayQuery.isFetching}
          onClick={handleGetArray}
        >
          getArrayLog（只读）
        </button>
      </div>
      <div className={logBoxClass}>{arrayText}</div>
      <p className={`status${txClass ? ` ${txClass}` : ""}`}>{txStatus}</p>
    </section>
  );
}
