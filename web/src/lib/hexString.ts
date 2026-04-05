/** UTF-8 字节 → 连续十六进制字符串（小写，无 0x 前缀） */
export function stringToHexUtf8(s: string): string {
  const bytes = new TextEncoder().encode(s);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** 十六进制字符串 → UTF-8 文本；可含空格，可带 0x 前缀 */
export function hexToStringUtf8(hex: string): string {
  const cleaned = hex.replace(/\s+/g, "").replace(/^0x/i, "");
  if (cleaned.length % 2 !== 0) {
    throw new Error("十六进制长度须为偶数");
  }
  if (!/^[0-9a-fA-F]*$/.test(cleaned)) {
    throw new Error("含非法十六进制字符");
  }
  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}
