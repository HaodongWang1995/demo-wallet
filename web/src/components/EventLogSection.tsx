import { useMutation } from "@tanstack/react-query";
import { BrowserProvider, Contract, EventLog, isAddress } from "ethers";
import { useCallback, useEffect, useRef, useState } from "react";
import { useContractAddress } from "../context/ContractAddressContext";
import { useWeb3 } from "../context/Web3Context";
import { MYLOG_ABI } from "../lib/myLogAbi";

function formatChainTxError(e: Error & { shortMessage?: string }): string {
  const raw = e.shortMessage || e.message || String(e);
  const lower = raw.toLowerCase();
  if (lower.includes("insufficient funds") || lower.includes("insufficient balance")) {
    return (
      raw +
      " — 当前账户在该链上 ETH 不足。请用 Ganache 里有余额的地址（可把 Ganache 账户私钥导入 MetaMask），并确认网络 RPC 指向本机 Ganache（常见 http://127.0.0.1:7545）。"
    );
  }
  if (lower.includes("nonce")) {
    return (
      raw +
      " — 可尝试：MetaMask → 设置 → 高级 → 清除活动数据；或重启 Ganache 后执行 truffle migrate --reset 并更新页面上的合约地址。"
    );
  }
  if (
    lower.includes("chain") ||
    lower.includes("network") ||
    lower.includes("wrong network")
  ) {
    return raw + " — 请确认 MetaMask 所选网络的链 ID 与 Ganache 一致（Ganache 界面里可查，常见 1337 或 5777）。";
  }
  return raw;
}

export function EventLogSection() {
  const { contractAddress } = useContractAddress();
  const { signer, provider } = useWeb3();
  const [message, setMessage] = useState("");
  const [eventOut, setEventOut] = useState("");
  const [eventStatus, setEventStatus] = useState("");
  const [eventClass, setEventClass] = useState<"" | "ok" | "err">("");
  const listeningRef = useRef(false);
  const contractRef = useRef<Contract | null>(null);

  const logMutation = useMutation({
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
          `地址 ${addr} 在当前网络（chainId ${net.chainId}）上无合约字节码。请确认：① truffle migrate --network development 已针对正在运行的 Ganache 执行；② 页面里的合约地址是迁移输出里的最新地址；③ MetaMask RPC 为 http://127.0.0.1:7545（或你的 Ganache 端口）且链 ID 与 Ganache 一致。`
        );
      }
      const c = new Contract(addr, MYLOG_ABI, signer);
      const tx = await c.getFunction("log")(msg);
      await tx.wait();
      return tx.hash;
    },
    onMutate: () => {
      setEventStatus("发送交易中…");
      setEventClass("");
    },
    onSuccess: (hash) => {
      setEventStatus(
        `已确认：${hash}（可在 Ganache Logs 或订阅区查看事件）`
      );
      setEventClass("ok");
    },
    onError: (e: Error & { shortMessage?: string }) => {
      setEventStatus(formatChainTxError(e));
      setEventClass("err");
    },
  });

  const queryLogsMutation = useMutation({
    mutationFn: async () => {
      if (!window.ethereum) throw new Error("需要 MetaMask 连接当前网络");
      const addr = contractAddress.trim();
      if (!isAddress(addr)) throw new Error("请填写有效的合约地址");
      const p = provider ?? new BrowserProvider(window.ethereum);
      const net = await p.getNetwork();
      const code = await p.getCode(addr);
      if (!code || code === "0x") {
        throw new Error(
          `当前网络 chainId=${net.chainId} 上该地址无 MyLog 合约。查询事件前请切换 MetaMask 到部署了合约的链，并填写对应 migrate 地址（Sepolia 与本地地址不可混用）。`
        );
      }
      const c = new Contract(addr, MYLOG_ABI, p);
      const filter = c.filters.Log();
      return c.queryFilter(filter, 0, "latest");
    },
    onMutate: () => {
      setEventOut("查询中…");
      setEventStatus("");
      setEventClass("");
    },
    onSuccess: (logs) => {
      if (!logs.length) {
        setEventOut("（暂无 Log 事件：确认合约地址正确且曾调用过 log()）");
        setEventStatus("完成");
        setEventClass("ok");
        return;
      }
      const lines = logs
        .filter((ev): ev is EventLog => ev instanceof EventLog)
        .map((ev) => {
          const args = ev.args as unknown as { sender: string; message: string };
          return (
            `[块 ${ev.blockNumber}] tx ${ev.transactionHash}\n` +
            `  sender: ${args.sender}\n` +
            `  message: ${args.message}\n---`
          );
        });
      setEventOut(lines.join("\n"));
      setEventStatus(`共 ${logs.length} 条 Log 事件`);
      setEventClass("ok");
    },
    onError: (e: Error & { shortMessage?: string }) => {
      setEventOut("");
      setEventStatus(formatChainTxError(e));
      setEventClass("err");
    },
  });

  const startListen = useCallback(async () => {
    if (listeningRef.current) {
      setEventStatus("已在订阅中");
      setEventClass("ok");
      return;
    }
    try {
      if (!window.ethereum) throw new Error("需要 MetaMask");
      const addr = contractAddress.trim();
      if (!isAddress(addr)) throw new Error("请填写有效的合约地址");
      const p = provider ?? new BrowserProvider(window.ethereum);
      const net = await p.getNetwork();
      const code = await p.getCode(addr);
      if (!code || code === "0x") {
        throw new Error(
          `当前网络 chainId=${net.chainId} 上该地址无合约，无法订阅 Log。请切换网络并核对合约地址。`
        );
      }
      const c = new Contract(addr, MYLOG_ABI, p);
      contractRef.current = c;
      listeningRef.current = true;
      setEventStatus("已订阅 Log；新交易触发后下方会追加");
      setEventClass("ok");
      c.on("Log", (sender: string, msg: string) => {
        const line = `${new Date().toLocaleTimeString()} | ${sender} | ${msg}\n`;
        setEventOut((prev) => line + prev);
      });
    } catch (e: unknown) {
      listeningRef.current = false;
      contractRef.current = null;
      const err = e as Error & { shortMessage?: string };
      setEventStatus(err.shortMessage || err.message || String(e));
      setEventClass("err");
    }
  }, [contractAddress, provider]);

  useEffect(() => {
    return () => {
      const c = contractRef.current;
      if (c && listeningRef.current) {
        c.removeAllListeners("Log");
      }
      listeningRef.current = false;
      contractRef.current = null;
    };
  }, []);

  const logBoxClass = `log-box${!eventOut ? " empty" : ""}`;

  return (
    <section>
      <h2>事件 Log（仅 emit，不占 storage）</h2>
      <p className="hint" style={{ marginTop: 0, marginBottom: "1rem" }}>
        <strong>为什么 Ganache 里只看到「新块」却看不到一句话？</strong> 区块列表一般只显示高度、哈希、交易笔数等；你的文字在
        <strong>某笔交易的收据 → logs（事件）</strong>
        里，要点进对应交易或在本页点「查询链上已有 Log」才能看到解码后的
        <code>message</code>。
      </p>
      <p className="hint" style={{ marginTop: "-0.5rem", marginBottom: "1rem" }}>
        <strong>本地发 log 失败时优先检查：</strong> MetaMask 网络 RPC 与 Ganache 端口一致（如 <code>7545</code>）、链
        ID 与 Ganache 相同、合约地址为本次 <code>migrate</code> 打印的地址、当前钱包账户在 Ganache 上有 ETH。
      </p>
      <div className="row">
        <label htmlFor="msgEvent">emit Log 的消息</label>
        <input
          id="msgEvent"
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="例如：only event"
        />
      </div>
      <div className="btns">
        <button
          type="button"
          disabled={logMutation.isPending}
          onClick={() => logMutation.mutate(message)}
        >
          log（需 gas）
        </button>
        <button
          type="button"
          className="secondary"
          disabled={queryLogsMutation.isPending}
          onClick={() => queryLogsMutation.mutate()}
        >
          查询链上已有 Log
        </button>
        <button type="button" className="secondary" onClick={() => void startListen()}>
          订阅新 Log 事件
        </button>
      </div>
      <div className={logBoxClass}>{eventOut}</div>
      <p className={`status${eventClass ? ` ${eventClass}` : ""}`}>{eventStatus}</p>
    </section>
  );
}
