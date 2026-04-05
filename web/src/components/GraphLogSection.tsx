import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import {
  buildGraphQuery,
  GRAPH_EP_KEY,
  GRAPH_FIELD_KEY,
  resolveTxFromRow,
  type GraphRow,
} from "../lib/graph";
import { explorerTxUrl } from "../lib/txInputMemo";

export function GraphLogSection() {
  const { chainId } = useWeb3();
  const [endpoint, setEndpoint] = useState("");
  const [rootField, setRootField] = useState("logEntries");
  const [graphStatus, setGraphStatus] = useState("");
  const [graphClass, setGraphClass] = useState<"" | "ok" | "err">("");
  const [rows, setRows] = useState<GraphRow[]>([]);

  useEffect(() => {
    const ep = localStorage.getItem(GRAPH_EP_KEY);
    const field = localStorage.getItem(GRAPH_FIELD_KEY);
    if (ep) setEndpoint(ep);
    if (field) setRootField(field);
    else setRootField("logEntries");
  }, []);

  const graphMutation = useMutation({
    mutationFn: async (vars: { endpoint: string; rootField: string }) => {
      const { endpoint: ep, rootField: rf } = vars;
      if (!ep) throw new Error("请填写 GraphQL 查询端点");
      if (!/^https:\/\//i.test(ep)) throw new Error("端点应以 https:// 开头");
      localStorage.setItem(GRAPH_EP_KEY, ep);
      localStorage.setItem(GRAPH_FIELD_KEY, rf);
      const res = await fetch(ep, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: buildGraphQuery(rf) }),
      });
      const json = (await res.json()) as {
        errors?: { message: string }[];
        data?: Record<string, GraphRow[]>;
      };
      if (json.errors?.length) {
        throw new Error(json.errors.map((e) => e.message).join("; "));
      }
      const list = (json.data && json.data[rf]) || [];
      return { rows: list, rootField: rf };
    },
    onMutate: () => {
      setGraphStatus("请求中…");
      setGraphClass("");
      setRows([]);
    },
    onSuccess: ({ rows: list, rootField: rf }) => {
      if (!list.length) {
        setGraphStatus("暂无数据（确认子图已同步且链上曾调用过 log()）");
        setGraphClass("ok");
        setRows([]);
        return;
      }
      setRows(list);
      setGraphStatus(`共 ${list.length} 条（字段 ${rf}）`);
      setGraphClass("ok");
    },
    onError: (e: Error) => {
      setRows([]);
      setGraphStatus(
        e.message ||
          String(e) +
            "（若浏览器拦截跨域，请把本页放到 https 下或用 Studio 内置 Query 试）"
      );
      setGraphClass("err");
    },
  });

  const handleQuery = () => {
    const rf = rootField.trim() || "logEntries";
    graphMutation.mutate({ endpoint: endpoint.trim(), rootField: rf });
  };

  return (
    <section>
      <h2>The Graph · Log 消息列表</h2>
      <p className="hint" style={{ marginTop: 0, marginBottom: "1rem" }}>
        子图只索引合约的 <code>Log</code> 事件（即调用 <code>log()</code> 产生的记录）。需先在
        <code>subgraph/</code> 部署子图到 The Graph Studio，再把下面的「查询端点」换成你在 Studio 里复制的
        GraphQL URL。
      </p>
      <div className="row">
        <label htmlFor="graphEndpoint">GraphQL 查询端点（The Graph Studio → Subgraph → Query）</label>
        <input
          id="graphEndpoint"
          type="text"
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
          placeholder="https://api.studio.thegraph.com/query/.../.../..."
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div className="row">
        <label htmlFor="graphRootField">根查询字段名（与 Playground 左侧 Schema 一致）</label>
        <input
          id="graphRootField"
          type="text"
          value={rootField}
          onChange={(e) => setRootField(e.target.value)}
          placeholder="logEntries 或 logs"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <p className="hint">
        若报 <code>Query has no field logEntries</code>：Studio 生成的实体多为 <code>Log</code>，根字段填
        <code>logs</code>。查询只拉 <code>id / sender / message / blockNumber</code>；交易链接从
        <code>id</code> 前 66 字符解析（Studio 的 <code>id</code> 常为 tx 哈希 + 后缀）。手写子图含
        <code>blockTimestamp</code> 时可在 Playground 自行加字段。
      </p>
      <div className="btns">
        <button type="button" disabled={graphMutation.isPending} onClick={handleQuery}>
          从 The Graph 拉取列表
        </button>
      </div>
      <p className={`status${graphClass ? ` ${graphClass}` : ""}`}>{graphStatus}</p>
      <div className="graph-wrap">
        {rows.length > 0 && (
          <table className="graph-list">
            <thead>
              <tr>
                <th>#</th>
                <th>区块</th>
                <th>时间</th>
                <th>发送者</th>
                <th>message</th>
                <th>tx</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const ts = row.blockTimestamp ? Number(row.blockTimestamp) * 1000 : 0;
                const timeStr = ts ? new Date(ts).toLocaleString() : "—";
                const tx = resolveTxFromRow(row);
                const txShort =
                  tx.length > 20 ? `${tx.slice(0, 10)}…${tx.slice(-8)}` : tx;
                const txFull = tx
                  ? tx.startsWith("0x")
                    ? tx
                    : `0x${tx}`
                  : "";
                const txExplorer =
                  txFull && chainId != null
                    ? explorerTxUrl(chainId, txFull)
                    : null;
                return (
                  <tr key={row.id ?? i}>
                    <td>{i + 1}</td>
                    <td>{row.blockNumber ?? "—"}</td>
                    <td>{timeStr}</td>
                    <td>{row.sender ?? "—"}</td>
                    <td>{row.message ?? "—"}</td>
                    <td>
                      {tx ? (
                        txExplorer ? (
                          <a
                            href={txExplorer}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {txShort}
                          </a>
                        ) : (
                          <span
                            title="本地链或未连接钱包时无公共浏览器链接，哈希仍可对照 Ganache"
                            style={{ cursor: "default" }}
                          >
                            {txShort}
                          </span>
                        )
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
