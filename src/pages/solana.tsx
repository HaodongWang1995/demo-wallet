import dynamic from 'next/dynamic';
import type { NextPage } from 'next';
import Head from 'next/head';
import styles from '../styles/Home.module.css';

const SolanaWalletContent = dynamic(
  () => import('../components/SolanaWalletContent'),
  { ssr: false }
);

const SolanaPage: NextPage = () => {
  return (
    <div className={styles.container}>
      <Head>
        <title>Solana Wallet Connect</title>
        <link href="/favicon.ico" rel="icon" />
      </Head>

      <main className={styles.main}>
        <h1 className={styles.title}>Solana Wallet Connect</h1>
        <SolanaWalletContent />
      </main>
    </div>
  );
};

export default SolanaPage;
