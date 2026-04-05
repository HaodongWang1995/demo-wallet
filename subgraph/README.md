# MyLog 子图（The Graph）

索引合约事件 `Log(address indexed sender, string message)`，供前端用 GraphQL 拉取消息列表。

## 1. 修改 `subgraph.yaml`

- `source.address`：Sepolia 上已部署的 **MyLog** 合约地址（不要用 `0x000…000`）。
- `startBlock`：该合约的**创建区块号**（在 [Sepolia Etherscan](https://sepolia.etherscan.io) 打开合约页可查），可加快同步。

## 2. 安装与构建

```bash
cd subgraph
npm install
npm run codegen
npm run build
```

## 3. 部署到 The Graph Studio

1. 打开 [The Graph Studio](https://thegraph.com/studio/)，连接钱包，创建 **Subgraph**。
2. 按 Studio 提示安装 Graph CLI，并 `graph auth --studio <DEPLOY_KEY>`。
3. 在 `subgraph` 目录执行（子图名称以 Studio 为准）：

```bash
graph deploy --studio <你的子图名称>
```

4. 部署完成后，在 Studio 的 **Query** 页复制 **GraphQL API 端点**（`https://api.studio.thegraph.com/query/...`），粘贴到网页 **「GraphQL 查询端点」** 输入框。

若网页报错 **`Query has no field logEntries`**：Studio 向导生成的实体名多为 **`Log`**，根查询字段是 **`logs`**，不是本仓库的 **`logEntries`**（对应实体 **`LogEntry`**）。在 Playground 左侧 **Schema → Query** 查看实际字段名，并在网页 **「根查询字段名」** 里填 `logs`。

## 4. 说明

- 仅索引 **`log()` 触发的 `Log` 事件**；`arrayLog` 未发事件，不会出现在子图里。
- 子图针对 **Sepolia**（`network: sepolia`）。其他链需改 `subgraph.yaml` 并重新部署。
