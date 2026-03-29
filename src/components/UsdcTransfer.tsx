import { useState } from 'react';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseUnits, isAddress, formatUnits } from 'viem';
import { sepolia } from 'wagmi/chains';

// USDC on Sepolia
const USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as const;

const ERC20_ABI = [
  {
    name: 'transfer',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

export default function UsdcTransfer() {
  const { address, isConnected } = useAccount();
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');

  const { data: balance } = useReadContract({
    address: USDC_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: sepolia.id,
    query: { enabled: !!address },
  });

  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const handleTransfer = () => {
    if (!isAddress(to)) return;
    if (!amount || Number(amount) <= 0) return;

    writeContract({
      address: USDC_ADDRESS,
      abi: ERC20_ABI,
      functionName: 'transfer',
      args: [to, parseUnits(amount, 6)],
      chainId: sepolia.id,
    });
  };

  if (!isConnected) return null;

  return (
    <div style={{
      marginTop: '2rem',
      padding: '1.5rem',
      border: '1px solid #eaeaea',
      borderRadius: '10px',
      width: '100%',
      maxWidth: '500px',
    }}>
      <h2 style={{ marginBottom: '0.5rem' }}>USDC Transfer (Sepolia)</h2>
      <p style={{ marginBottom: '1rem', fontSize: '18px' }}>
        Balance: {balance !== undefined ? formatUnits(balance, 6) : '...'} USDC
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <input
          type="text"
          placeholder="Recipient address (0x...)"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          style={{
            padding: '10px',
            borderRadius: '6px',
            border: '1px solid #ccc',
            fontSize: '14px',
          }}
        />
        <input
          type="number"
          placeholder="Amount (USDC)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          step="0.01"
          min="0"
          style={{
            padding: '10px',
            borderRadius: '6px',
            border: '1px solid #ccc',
            fontSize: '14px',
          }}
        />
        <button
          onClick={handleTransfer}
          disabled={isPending || isConfirming || !to || !amount}
          style={{
            padding: '12px',
            borderRadius: '6px',
            border: 'none',
            backgroundColor: isPending || isConfirming ? '#ccc' : '#0d76fc',
            color: 'white',
            fontSize: '16px',
            cursor: isPending || isConfirming ? 'not-allowed' : 'pointer',
          }}
        >
          {isPending ? 'Confirming in wallet...' : isConfirming ? 'Waiting for confirmation...' : 'Transfer USDC'}
        </button>
      </div>

      {isSuccess && hash && (
        <p style={{ marginTop: '1rem', color: 'green', wordBreak: 'break-all' }}>
          Success!{' '}
          <a
            href={`https://sepolia.etherscan.io/tx/${hash}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#0d76fc' }}
          >
            View on Etherscan
          </a>
        </p>
      )}

      {error && (
        <p style={{ marginTop: '1rem', color: 'red', wordBreak: 'break-all' }}>
          {error.message.split('\n')[0]}
        </p>
      )}
    </div>
  );
}
