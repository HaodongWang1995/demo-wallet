import { ArrayLogSection } from "./components/ArrayLogSection";
import { ContractAddressSection } from "./components/ContractAddressSection";
import { EthTransferSection } from "./components/EthTransferSection";
import { EventLogSection } from "./components/EventLogSection";
import { GraphLogSection } from "./components/GraphLogSection";
import { HexEncodeSection } from "./components/HexEncodeSection";
import { TxMemoSection } from "./components/TxMemoSection";
import { WalletConnect } from "./components/WalletConnect";

export default function App() {
  return (
    <div className="wrap">
      <h1>MyLog 合约</h1>
      <p className="sub">
        通过 MetaMask 连接本地 Ganache（默认 <code>http://127.0.0.1:7545</code>）
      </p>
      <HexEncodeSection />
      <TxMemoSection />
      <WalletConnect />
      <ContractAddressSection />
      <ArrayLogSection />
      <EventLogSection />
      <GraphLogSection />
      <EthTransferSection />
    </div>
  );
}
