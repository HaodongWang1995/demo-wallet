import { useMutation, useQuery } from "@tanstack/react-query";
import { BrowserProvider, formatEther, isAddress, parseEther } from "ethers";
import { useState } from "react";
import { useWeb3 } from "../context/Web3Context";

export function EthTransferSection() {
  const { signer, provider, account } = useWeb3();
  const [recipient, setRecipient] = useState("");
  const [amountEth, setAmountEth] = useState("");
  const [transferStatus, setTransferStatus] = useState("");
  const [transferClass, setTransferClass] = useState<"" | "ok" | "err">("");

  const balanceQuery = useQuery({
    queryKey: ["eth-balance", account ?? ""],
    queryFn: async () => {
      if (!window.ethereum) throw new Error("需要 MetaMask");
      const p = provider ?? new BrowserProvider(window.ethereum);
      let addr: string;
      if (signer) {
        addr = await signer.getAddress();
      } else {
        const acc = (await p.send("eth_requestAccounts", [])) as string[];
        addr = acc[0];
      }
      const net = await p.getNetwork();
      const bal = await p.getBalance(addr);
      return {
        chainId: net.chainId.toString(),
        address: addr,
        eth: formatEther(bal),
      };
    },
    enabled: false,
  });

  const sendMutation = useMutation({
    mutationFn: async (vars: { to: string; amountStr: string }) => {
      if (!signer) throw new Error("请先点击「连接 MetaMask」");
      const to = vars.to.trim();
      const amountStr = vars.amountStr.trim();
      if (!isAddress(to)) throw new Error("收款地址无效");
      if (!amountStr || Number(amountStr) <= 0) {
        throw new Error("请填写大于 0 的 ETH 数量");
      }
      const value = parseEther(amountStr);
      setTransferStatus("请在 MetaMask 中确认…");
      const tx = await signer.sendTransaction({ to, value });
      setTransferStatus(`已广播：${tx.hash}，等待确认…`);
      await tx.wait();
      return tx.hash;
    },
    onSuccess: (hash) => {
      setTransferStatus(`已确认：${hash}`);
      setTransferClass("ok");
    },
    onError: (e: Error & { shortMessage?: string }) => {
      setTransferStatus(e.shortMessage || e.message || String(e));
      setTransferClass("err");
    },
  });

  const handleBalance = () => {
    setTransferStatus("查询中…");
    setTransferClass("");
    void balanceQuery.refetch().then((r) => {
      if (r.data) {
        setTransferStatus(
          `chainId ${r.data.chainId} | ${r.data.address} | 余额 ${r.data.eth} ETH`
        );
        setTransferClass("ok");
      } else if (r.error) {
        const e = r.error as Error & { shortMessage?: string };
        setTransferStatus(e.shortMessage || e.message || String(r.error));
        setTransferClass("err");
      }
    });
  };

  const handleSend = () => {
    setTransferClass("");
    setTransferStatus("准备交易…");
    sendMutation.mutate({ to: recipient, amountStr: amountEth });
  };

  return (
    <section>
      <h2>转测试网 ETH（原生币）</h2>
      <p className="hint" style={{ marginTop: 0, marginBottom: "1rem" }}>
        向收款地址发送当前 MetaMask 所选网络上的<strong>原生 ETH</strong>（Sepolia / 本地 Ganache 等）。请先
        <strong>连接钱包</strong>，确认网络为<strong>测试网</strong>后再转；数量为 ETH（如 <code>0.01</code>）。
      </p>
      <div className="row">
        <label htmlFor="ethRecipient">收款钱包地址</label>
        <input
          id="ethRecipient"
          type="text"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="0x…"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div className="row">
        <label htmlFor="ethAmount">数量（ETH）</label>
        <input
          id="ethAmount"
          type="text"
          value={amountEth}
          onChange={(e) => setAmountEth(e.target.value)}
          placeholder="例如 0.01"
          autoComplete="off"
        />
      </div>
      <div className="btns">
        <button
          type="button"
          className="secondary"
          disabled={balanceQuery.isFetching}
          onClick={handleBalance}
        >
          查询当前钱包 ETH 余额
        </button>
        <button type="button" disabled={sendMutation.isPending} onClick={handleSend}>
          发送 ETH
        </button>
      </div>
      <p className={`status${transferClass ? ` ${transferClass}` : ""}`}>
        {transferStatus}
      </p>
    </section>
  );
}
