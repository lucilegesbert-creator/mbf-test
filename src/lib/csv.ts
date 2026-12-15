export type Cell = string | number | null | undefined | { raw: string };

export const raw = (s: string): Cell => ({ raw: s });

export const euros = (cents: number | null | undefined): Cell =>
  cents === null || cents === undefined
    ? ""
    : raw((Number(cents) / 100).toFixed(2).replace(".", ","));

function format(c: Cell): string {
  if (c === null || c === undefined) return "";
  if (typeof c === "number") return String(c);
  if (typeof c === "object") return c.raw;
  let s = String(c);
  if (/^(?:[=@\t\r]|[+\-](?![\d\s().]))/.test(s)) {
    s = "'" + s;
  }
  return s;
}

function escape(s: string): string {
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csvResponse(
  filename: string,
  headers: string[],
  rows: Cell[][]
): Response {
  const lines = [headers, ...rows].map((r) =>
    r.map((c) => escape(format(c))).join(";")
  );
  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
