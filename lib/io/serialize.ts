import * as XLSX from "xlsx";

export type Sheet = { headers: string[]; rows: (string | number)[][] };

/** Serialize a sheet to csv or xlsx. Returns a Buffer + content-type + extension. */
export function serialize(format: string, sheet: Sheet, name = "export") {
  if (format === "csv") {
    const esc = (v: string | number) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [sheet.headers.map(esc).join(","), ...sheet.rows.map((r) => r.map(esc).join(","))];
    return { buffer: Buffer.from(lines.join("\n"), "utf8"), contentType: "text/csv", ext: "csv" };
  }
  // xlsx
  const ws = XLSX.utils.aoa_to_sheet([sheet.headers, ...sheet.rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return { buffer, contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ext: "xlsx" };
}
