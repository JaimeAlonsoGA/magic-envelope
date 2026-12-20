"use client";

/**
 * A list of people from a file, as text the paste reader understands (lib/guests.ts parsePeople): a CSV or text file
 * as it is, a spreadsheet as rows separated by tabs. Read here, on the device: the file goes nowhere.
 */
export const IMPORT_ACCEPT = ".csv,.tsv,.txt,.xlsx,text/csv,text/plain,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const MAX = 5_000_000;

export async function fileToText(file: File): Promise<string> {
  if (file.size > MAX) throw new Error("big");
  if (/\.xlsx$/i.test(file.name) || file.type.includes("spreadsheetml")) return sheetToText(await file.arrayBuffer());
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Excel's "CSV" is often in the old Windows encoding, not UTF-8
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  return utf8.includes("�") ? new TextDecoder("windows-1252").decode(bytes) : utf8.replace(/^﻿/, "");
}

/** The first sheet of an .xlsx, one row per line and one cell per tab. */
async function sheetToText(data: ArrayBuffer): Promise<string> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(data);
  const xml = async (path: string) => { const f = zip.file(path); return f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null; };
  const shared = [...((await xml("xl/sharedStrings.xml"))?.getElementsByTagName("si") ?? [])].map((si) => [...si.getElementsByTagName("t")].map((t) => t.textContent ?? "").join(""));
  // the first sheet in the workbook's order, wherever it is kept
  const book = await xml("xl/workbook.xml"), rels = await xml("xl/_rels/workbook.xml.rels");
  const rid = book?.getElementsByTagName("sheet")[0]?.getAttribute("r:id");
  const target = [...(rels?.getElementsByTagName("Relationship") ?? [])].find((r) => r.getAttribute("Id") === rid)?.getAttribute("Target");
  const sheet = await xml(target ? `xl/${target.replace(/^\/?xl\//, "").replace(/^\//, "")}` : "xl/worksheets/sheet1.xml") ?? await xml("xl/worksheets/sheet1.xml");
  if (!sheet) throw new Error("sheet");
  const col = (ref: string) => [...(ref.match(/^[A-Z]+/)?.[0] ?? "A")].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  const lines: string[] = [];
  for (const r of sheet.getElementsByTagName("row")) {
    const cells: string[] = [];
    for (const c of r.getElementsByTagName("c")) {
      const type = c.getAttribute("t"), v = c.getElementsByTagName("v")[0]?.textContent ?? "";
      const text = type === "s" ? shared[Number(v)] ?? "" : type === "inlineStr" ? [...c.getElementsByTagName("t")].map((t) => t.textContent ?? "").join("") : v;
      cells[col(c.getAttribute("r") ?? "")] = text.replace(/[\t\r\n]+/g, " ");
    }
    if (cells.some((x) => x?.trim())) lines.push(Array.from(cells, (x) => x ?? "").join("\t"));
  }
  return lines.join("\n");
}
