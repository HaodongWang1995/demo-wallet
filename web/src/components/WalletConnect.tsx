import { useWeb3 } from "../context/Web3Context";

export function WalletConnect() {
  const { connect, walletStatus, walletStatusClass } = useWeb3();

  return (
    <section>
      <h2>钱包与网络</h2>
      <div className="btns">
        <button type="button" onClick={() => void connect()}>
          连接 MetaMask
        </button>
      </div>
      <p className={`status${walletStatusClass ? ` ${walletStatusClass}` : ""}`}>
        {walletStatus}
      </p>
      <p className="hint">
        若未添加过本地网络：MetaMask → 添加网络 → RPC URL 填 Ganache 显示的地址（常见为 7545 端口），链 ID 以
        Ganache 界面为准（常见为 <code>1337</code> 或 <code>5777</code>）。从 Ganache 复制私钥导入测试账户，才有
        ETH 支付 gas。
      </p>
      <p className="hint" style={{ marginTop: "0.5rem" }}>
        本页所有合约读写（含 <code>log</code>、<code>arrayLog</code>、<code>getArrayLog</code>）都使用<strong>当前
        MetaMask 网络</strong>。Sepolia 与本地 Ganache 的<strong>合约地址不同</strong>，切换网络后请改用该链上{" "}
        <code>migrate</code> 打印的地址，否则会报错或出现「could not decode result data」。
      </p>
    </section>
  );
}
