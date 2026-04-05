import { useState } from "react";
import { hexToStringUtf8, stringToHexUtf8 } from "../lib/hexString";

export function HexEncodeSection() {
  const [plain, setPlain] = useState("");
  const [hexOut, setHexOut] = useState("");
  const [hexIn, setHexIn] = useState("");
  const [plainOut, setPlainOut] = useState("");
  const [status, setStatus] = useState("");
  const [statusClass, setStatusClass] = useState<"" | "ok" | "err">("");

  const toHex = () => {
    try {
      setHexOut(stringToHexUtf8(plain));
      setStatus("已按 UTF-8 转为十六进制");
      setStatusClass("ok");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
      setStatusClass("err");
    }
  };

  const fromHex = () => {
    try {
      setPlainOut(hexToStringUtf8(hexIn));
      setStatus("已解码为 UTF-8 字符串");
      setStatusClass("ok");
    } catch (e) {
      setPlainOut("");
      setStatus(e instanceof Error ? e.message : String(e));
      setStatusClass("err");
    }
  };

  return (
    <section>
      <h2>字符串 ↔ 十六进制</h2>
      <p className="hint" style={{ marginTop: 0, marginBottom: "1rem" }}>
        按 <strong>UTF-8 字节</strong>编码为连续 hex（非 AES 等密码学加密）。解码时可带 <code>0x</code> 前缀或空格。
      </p>
      <div className="row">
        <label htmlFor="hexPlain">原文</label>
        <textarea
          id="hexPlain"
          value={plain}
          onChange={(e) => setPlain(e.target.value)}
          placeholder="例如：hello 中文"
          rows={3}
          spellCheck={false}
        />
      </div>
      <div className="btns">
        <button type="button" onClick={toHex}>
          转为十六进制
        </button>
      </div>
      <div className="row">
        <label htmlFor="hexResult">十六进制输出</label>
        <textarea
          id="hexResult"
          value={hexOut}
          readOnly
          placeholder="（点击上方按钮生成）"
          rows={3}
          spellCheck={false}
        />
      </div>
      <div className="row">
        <label htmlFor="hexInput">十六进制输入</label>
        <textarea
          id="hexInput"
          value={hexIn}
          onChange={(e) => setHexIn(e.target.value)}
          placeholder="例如：68656c6c6f 或 0x68656c6c6f"
          rows={3}
          spellCheck={false}
        />
      </div>
      <div className="btns">
        <button type="button" className="secondary" onClick={fromHex}>
          解码为字符串
        </button>
      </div>
      <div className="row">
        <label htmlFor="hexDecoded">解码结果</label>
        <textarea
          id="hexDecoded"
          value={plainOut}
          readOnly
          placeholder="（点击解码为字符串）"
          rows={3}
          spellCheck={false}
        />
      </div>
      {status ? (
        <p className={`status${statusClass ? ` ${statusClass}` : ""}`}>{status}</p>
      ) : null}
    </section>
  );
}
