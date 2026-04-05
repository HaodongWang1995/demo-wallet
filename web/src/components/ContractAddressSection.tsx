import { useContractAddress } from "../context/ContractAddressContext";

export function ContractAddressSection() {
  const { contractAddress, setContractAddress } = useContractAddress();

  return (
    <section>
      <h2>合约地址</h2>
      <div className="row">
        <label htmlFor="contractAddr">MyLog 部署地址（0x…）</label>
        <input
          id="contractAddr"
          type="text"
          value={contractAddress}
          onChange={(e) => setContractAddress(e.target.value)}
          placeholder="部署后从 truffle 输出或 Ganache / build/contracts/MyLog.json 复制"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <p className="hint">
        执行 <code>truffle migrate --network development</code> 后，终端会打印合约地址。
      </p>
    </section>
  );
}
