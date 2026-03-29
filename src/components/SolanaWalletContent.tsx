import { useMemo } from 'react';
import { clusterApiUrl } from '@solana/web3.js';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import {
  ConnectionProvider,
  WalletProvider,
  useWallet,
} from '@solana/wallet-adapter-react';
import {
  WalletModalProvider,
  WalletMultiButton,
  WalletDisconnectButton,
} from '@solana/wallet-adapter-react-ui';
import '@solana/wallet-adapter-react-ui/styles.css';
import styles from '../styles/Home.module.css';

function WalletInfo() {
  const { publicKey, connected } = useWallet();

  if (!connected || !publicKey) return null;

  return (
    <div className={styles.description}>
      <p>Connected: {publicKey.toBase58()}</p>
    </div>
  );
}

export default function SolanaWalletContent() {
  const network = WalletAdapterNetwork.Testnet;
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);
  const wallets = useMemo(() => [], []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <WalletMultiButton />
            <WalletDisconnectButton />
          </div>
          <WalletInfo />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
