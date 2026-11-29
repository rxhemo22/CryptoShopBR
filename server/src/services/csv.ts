export interface CsvProduct {
  name: string;
  description: string;
  priceCents: number;
  stock: number;
  visible: boolean;
}

export function parseCsv(input: string): CsvProduct[] {
  const lines = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter(Boolean);
  if (lines.length < 2) throw new Error("CSV must have a header row and at least one data row.");
  const header = lines[0].toLowerCase().split(",").map((h) => h.trim());
  const idx = (col: string) => {
    const i = header.indexOf(col);
    if (i === -1) throw new Error(`CSV is missing the "${col}" column.`);
    return i;
  };
  const nameIdx = idx("name");
  const descIdx = header.indexOf("description");
  const priceIdx = idx("pricecents");
  const stockIdx = idx("stock");
  const visibleIdx = header.indexOf("visible");

  const results: CsvProduct[] = [];
  for (let row = 1; row < lines.length; row++) {
    const cols = lines[row].split(",");
    const name = cols[nameIdx]?.trim() ?? "";
    if (!name) throw new Error(`Row ${row + 1}: name is required.`);
    const priceCents = parseInt(cols[priceIdx] ?? "", 10);
    if (!Number.isInteger(priceCents) || priceCents < 0) throw new Error(`Row ${row + 1}: priceCents must be a non-negative integer.`);
    const stock = parseInt(cols[stockIdx] ?? "", 10);
    if (!Number.isInteger(stock) || stock < 0) throw new Error(`Row ${row + 1}: stock must be a non-negative integer.`);
    results.push({
      name,
      description: descIdx >= 0 ? (cols[descIdx]?.trim() ?? "") : "",
      priceCents,
      stock,
      visible: visibleIdx >= 0 ? cols[visibleIdx]?.trim().toLowerCase() !== "false" : true,
    });
  }
  return results;
}
