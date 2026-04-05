/**
 * Use this file to configure your truffle project. It's seeded with some
 * common settings for different networks and features like migrations,
 * compilation, and testing. Uncomment the ones you need or modify
 * them to suit your project as necessary.
 *
 * More information about configuration can be found at:
 *
 * https://trufflesuite.com/docs/truffle/reference/configuration
 *
 * Hands-off deployment with Infura
 * --------------------------------
 *
 * Do you have a complex application that requires lots of transactions to deploy?
 * Use this approach to make deployment a breeze 🏖️:
 *
 * Infura deployment needs a wallet provider (like @truffle/hdwallet-provider)
 * to sign transactions before they're sent to a remote public node.
 * Infura accounts are available for free at 🔍: https://infura.io/register
 *
 * You'll need a mnemonic - the twelve word phrase the wallet uses to generate
 * public/private key pairs. You can store your secrets 🤐 in a .env file.
 * In your project root, run `$ npm install dotenv`.
 * Create .env (which should be .gitignored) and declare your MNEMONIC
 * and Infura PROJECT_ID variables inside.
 * For example, your .env file will have the following structure:
 *
 * MNEMONIC = <Your 12 phrase mnemonic>
 * PROJECT_ID = <Your Infura project id>
 *
 * Deployment with Truffle Dashboard (Recommended for best security practice)
 * --------------------------------------------------------------------------
 *
 * Are you concerned about security and minimizing rekt status 🤔?
 * Use this method for best security:
 *
 * Truffle Dashboard lets you review transactions in detail, and leverages
 * MetaMask for signing, so there's no need to copy-paste your mnemonic.
 * More details can be found at 🔎:
 *
 * https://trufflesuite.com/docs/truffle/getting-started/using-the-truffle-dashboard/
 */

require("dotenv").config();
const HDWalletProvider = require("@truffle/hdwallet-provider");

/** 去掉 BOM、零宽字符等，避免 .env 复制粘贴导致 URL 异常 */
function sanitizeEnvString(s) {
  return String(s)
    .replace(/^\uFEFF/, "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim();
}

/** Infura HTTPS → WSS（仅当显式开启；免费额度下 WSS 易触发 429） */
function infuraHttpsToWss(httpsUrl) {
  return httpsUrl.replace(/^https:\/\/([^/]+)\/v3\//i, "wss://$1/ws/v3/");
}

/**
 * 误写成 wss://xxx.infura.io/v3/...（缺 /ws/）时，服务端会按明文 HTTP 响应，TLS 侧即 ERR_SSL_WRONG_VERSION_NUMBER。
 * 规范：https://xxx.infura.io/v3/KEY ；WSS：wss://xxx.infura.io/ws/v3/KEY
 */
function normalizeInfuraWssUrl(wssUrl) {
  if (!/infura\.io/i.test(wssUrl)) return wssUrl;
  if (/\/ws\/v3\//i.test(wssUrl)) return wssUrl;
  if (/^wss:\/\/[^/]+\/v3\//i.test(wssUrl)) {
    return wssUrl.replace(/^wss:\/\/([^/]+)\/v3\//i, "wss://$1/ws/v3/");
  }
  return wssUrl;
}

/**
 * 默认 HTTPS：Infura 免费额度下 WSS 易 429。仅当显式 INFURA_USE_WSS=true 或 INFURA_WSS_URL 时用 WSS。
 * HTTPS 若仍 PollingBlockTracker：可隔几分钟再 migrate，或换 Alchemy RPC；再试 WSS（可能仍 429）。
 */
function sepoliaUsesWss() {
  if ((process.env.INFURA_USE_HTTP || "").toLowerCase() === "true") {
    return false;
  }
  if ((process.env.INFURA_USE_WSS || "").toLowerCase() === "false") {
    return false;
  }
  return (
    (process.env.INFURA_USE_WSS || "").toLowerCase() === "true" ||
    sanitizeEnvString(process.env.INFURA_WSS_URL || "").length > 0
  );
}

function sepoliaUsesWssFromEnv() {
  return sepoliaUsesWss();
}

/** Sepolia 的远程 HTTPS：禁止本地、须为 https（Infura / Alchemy / 公共节点等） */
function assertSepoliaHttpsRpc(rpcUrl, label) {
  let u;
  try {
    u = new URL(rpcUrl);
  } catch {
    throw new Error(`${label} 不是合法 URL，请检查 .env 是否换行、引号未闭合`);
  }
  const proto = u.protocol.toLowerCase();
  const host = u.hostname.toLowerCase();
  const isLocal =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local");
  if (isLocal) {
    throw new Error(
      `${label} 不能使用本地地址。Ganache 只支持 HTTP，不要用 https 连 127.0.0.1。` +
        " 本地部署请用：truffle migrate --network development。Sepolia 请填 Infura 控制台复制的 https://sepolia.infura.io/v3/…"
    );
  }
  if (label !== "INFURA_WSS_URL" && proto !== "https:") {
    throw new Error(`${label} 必须为 https://（Sepolia RPC）`);
  }
  if (label === "INFURA_WSS_URL" && proto !== "wss:") {
    throw new Error(`${label} 必须为 wss://`);
  }
}

module.exports = {
  /**
   * Networks define how you connect to your ethereum client and let you set the
   * defaults web3 uses to send transactions. If you don't specify one truffle
   * will spin up a managed Ganache instance for you on port 9545 when you
   * run `develop` or `test`. You can ask a truffle command to use a specific
   * network from the command line, e.g
   *
   * $ truffle test --network <network-name>
   */

  networks: {
    // Useful for testing. The `development` name is special - truffle uses it by default
    // if it's defined here and no other network is specified at the command line.
    // You should run a client (like ganache, geth, or parity) in a separate terminal
    // tab if you use this network and you must also set the `host`, `port` and `network_id`
    // options below to some value.
    //
    development: {
     host: "127.0.0.1",     // Localhost (default: none)
     port: 7545,            // Ganache 桌面版默认 RPC 端口
     network_id: "*",       // Any network (default: none)
    },

    // Sepolia：MNEMONIC +（优先 SEPOLIA_RPC_URL，否则 INFURA_RPC_URL）。Infura 易限流致 PollingBlockTracker 时可换 Alchemy 或 --network sepolia_public
    sepolia: {
      provider: () => {
        const mnemonic = sanitizeEnvString(process.env.MNEMONIC || "");
        const rpcUrl = sanitizeEnvString(
          process.env.SEPOLIA_RPC_URL || process.env.INFURA_RPC_URL || ""
        ).replace(/\/+$/, "");
        const rpcLabel = process.env.SEPOLIA_RPC_URL
          ? "SEPOLIA_RPC_URL"
          : "INFURA_RPC_URL";
        if (!mnemonic || !rpcUrl) {
          throw new Error(
            "请在 .env 设置 MNEMONIC，以及 SEPOLIA_RPC_URL 或 INFURA_RPC_URL（Sepolia 的 https RPC）"
          );
        }
        if (!/^https:\/\//i.test(rpcUrl)) {
          throw new Error(`${rpcLabel} 须为 https:// 开头`);
        }
        assertSepoliaHttpsRpc(rpcUrl, rpcLabel);
        let wssExplicit = sanitizeEnvString(process.env.INFURA_WSS_URL || "");
        if (wssExplicit) {
          wssExplicit = normalizeInfuraWssUrl(wssExplicit);
          assertSepoliaHttpsRpc(wssExplicit, "INFURA_WSS_URL");
        }
        const useWss = sepoliaUsesWss();
        let providerOrUrl;
        if (useWss) {
          if (wssExplicit) {
            providerOrUrl = normalizeInfuraWssUrl(wssExplicit);
          } else if (/infura\.io/i.test(rpcUrl)) {
            providerOrUrl = normalizeInfuraWssUrl(infuraHttpsToWss(rpcUrl));
          } else {
            throw new Error(
              "非 Infura 的 HTTPS 无法自动转 WSS：请设置 INFURA_WSS_URL=wss://…，或关闭 INFURA_USE_WSS"
            );
          }
        } else {
          providerOrUrl = rpcUrl;
        }
        return new HDWalletProvider({
          mnemonic: { phrase: mnemonic },
          providerOrUrl,
          numberOfAddresses: 1,
          /** HTTPS 用 300s 轮询，尽量避开 Infura 等对 eth_blockNumber 的限流（仍失败请换 RPC 或 sepolia_public） */
          pollingInterval: useWss ? 4000 : 300000,
          chainId: 11155111,
        });
      },
      // 须与 RPC 实际链一致：Sepolia 为 11155111。若报错 id 不匹配，请检查 INFURA 是否为 Sepolia 端点（见下方 .env.example 自检命令）。
      network_id: 11155111,
      networkCheckTimeout: 120000,
      /** 默认 false（HTTPS）；仅 INFURA_USE_WSS / INFURA_WSS_URL 时为 true */
      websocket: sepoliaUsesWssFromEnv(),
      confirmations: 2,
      timeoutBlocks: 200,
      skipDryRun: true,
    },

    // 公共 Sepolia RPC（不占 Infura 额度）。若 sepolia 仍 PollingBlockTracker：npx truffle migrate --network sepolia_public
    sepolia_public: {
      provider: () => {
        const mnemonic = sanitizeEnvString(process.env.MNEMONIC || "");
        if (!mnemonic) {
          throw new Error("请在 .env 设置 MNEMONIC");
        }
        const url = "https://ethereum-sepolia.publicnode.com";
        return new HDWalletProvider({
          mnemonic: { phrase: mnemonic },
          providerOrUrl: url,
          numberOfAddresses: 1,
          pollingInterval: 120000,
          chainId: 11155111,
        });
      },
      network_id: 11155111,
      networkCheckTimeout: 180000,
      websocket: false,
      confirmations: 2,
      timeoutBlocks: 200,
      skipDryRun: true,
    },
    //
    // An additional network, but with some advanced options…
    // advanced: {
    //   port: 8777,             // Custom port
    //   network_id: 1342,       // Custom network
    //   gas: 8500000,           // Gas sent with each transaction (default: ~6700000)
    //   gasPrice: 20000000000,  // 20 gwei (in wei) (default: 100 gwei)
    //   from: <address>,        // Account to send transactions from (default: accounts[0])
    //   websocket: true         // Enable EventEmitter interface for web3 (default: false)
    // },
    //
    // Useful for deploying to a public network.
    // Note: It's important to wrap the provider as a function to ensure truffle uses a new provider every time.
    // goerli: {
    //   provider: () => new HDWalletProvider(MNEMONIC, `https://goerli.infura.io/v3/${PROJECT_ID}`),
    //   network_id: 5,       // Goerli's id
    //   confirmations: 2,    // # of confirmations to wait between deployments. (default: 0)
    //   timeoutBlocks: 200,  // # of blocks before a deployment times out  (minimum/default: 50)
    //   skipDryRun: true     // Skip dry run before migrations? (default: false for public nets )
    // },
    //
    // Useful for private networks
    // private: {
    //   provider: () => new HDWalletProvider(MNEMONIC, `https://network.io`),
    //   network_id: 2111,   // This network is yours, in the cloud.
    //   production: true    // Treats this network as if it was a public net. (default: false)
    // }
  },

  // Set default mocha options here, use special reporters, etc.
  mocha: {
    // timeout: 100000
  },

  // Configure your compilers
  compilers: {
    solc: {
      version: "0.8.21",      // Fetch exact version from solc-bin (default: truffle's version)
      // docker: true,        // Use "0.5.1" you've installed locally with docker (default: false)
      settings: {          // See the solidity docs for advice about optimization and evmVersion
       optimizer: {
         enabled: false,
         runs: 200
       },
       evmVersion: "byzantium"
      }
    }
  },

  // Truffle DB is currently disabled by default; to enable it, change enabled:
  // false to enabled: true. The default storage location can also be
  // overridden by specifying the adapter settings, as shown in the commented code below.
  //
  // NOTE: It is not possible to migrate your contracts to truffle DB and you should
  // make a backup of your artifacts to a safe location before enabling this feature.
  //
  // After you backed up your artifacts you can utilize db by running migrate as follows:
  // $ truffle migrate --reset --compile-all
  //
  // db: {
  //   enabled: false,
  //   host: "127.0.0.1",
  //   adapter: {
  //     name: "indexeddb",
  //     settings: {
  //       directory: ".db"
  //     }
  //   }
  // }
};
