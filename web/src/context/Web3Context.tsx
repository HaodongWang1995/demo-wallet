import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { BrowserProvider, type JsonRpcSigner } from "ethers";

type Web3State = {
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  account: string | null;
  chainId: bigint | null;
  walletStatus: string;
  walletStatusClass: "" | "ok" | "err";
  connect: () => Promise<void>;
  refreshConnection: () => Promise<void>;
};

const Web3Context = createContext<Web3State | null>(null);

export function Web3Provider({ children }: { children: ReactNode }) {
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<JsonRpcSigner | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<bigint | null>(null);
  const [walletStatus, setWalletStatus] = useState("未连接");
  const [walletStatusClass, setWalletStatusClass] = useState<"" | "ok" | "err">("");

  const refreshConnection = useCallback(async () => {
    if (!window.ethereum) return;
    const p = new BrowserProvider(window.ethereum);
    const accounts = await p.send("eth_accounts", []);
    if (!accounts.length) {
      setProvider(null);
      setSigner(null);
      setAccount(null);
      setChainId(null);
      return;
    }
    const s = await p.getSigner();
    const net = await p.getNetwork();
    setProvider(p);
    setSigner(s);
    setAccount(await s.getAddress());
    setChainId(net.chainId);
    setWalletStatus(`已连接：${await s.getAddress()} | chainId：${net.chainId.toString()}`);
    setWalletStatusClass("ok");
  }, []);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setWalletStatus("未检测到 MetaMask，请先安装浏览器扩展。");
      setWalletStatusClass("err");
      return;
    }
    try {
      const p = new BrowserProvider(window.ethereum);
      await p.send("eth_requestAccounts", []);
      const s = await p.getSigner();
      const net = await p.getNetwork();
      const address = await s.getAddress();
      setProvider(p);
      setSigner(s);
      setAccount(address);
      setChainId(net.chainId);
      setWalletStatus(`已连接：${address} | chainId：${net.chainId.toString()}`);
      setWalletStatusClass("ok");
    } catch (e: unknown) {
      const err = e as { message?: string };
      setWalletStatus(err.message || String(e));
      setWalletStatusClass("err");
    }
  }, []);

  useEffect(() => {
    const eth = window.ethereum;
    if (!eth?.on) return;
    const onAccounts = () => {
      void refreshConnection();
    };
    const onChain = () => {
      void refreshConnection();
    };
    eth.on("accountsChanged", onAccounts);
    eth.on("chainChanged", onChain);
    void refreshConnection();
    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, [refreshConnection]);

  const value = useMemo(
    () => ({
      provider,
      signer,
      account,
      chainId,
      walletStatus,
      walletStatusClass,
      connect,
      refreshConnection,
    }),
    [
      provider,
      signer,
      account,
      chainId,
      walletStatus,
      walletStatusClass,
      connect,
      refreshConnection,
    ]
  );

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
}

export function useWeb3() {
  const ctx = useContext(Web3Context);
  if (!ctx) throw new Error("useWeb3 must be used within Web3Provider");
  return ctx;
}
