import ExcelJS from "exceljs";

export async function GET() {
  const rows = [
    { id: 1, name: "Alice", date: new Date("2026-01-03"), amount: 120.5 },
    { id: 2, name: "Bob", date: new Date("2026-01-04"), amount: 80 },
    { id: 3, name: "Carol", date: new Date("2026-01-05"), amount: 200 },
  ];

  const wb = new ExcelJS.Workbook();
  wb.creator = "My App";
  const ws = wb.addWorksheet("Report");

  // Columns: keys + widths only. No headers here, because we write
  // our own header row below the title (row 4).
  ws.columns = [
    { key: "id", width: 8 },
    { key: "name", width: 20 },
    { key: "date", width: 14, style: { numFmt: "yyyy-mm-dd" } },
    { key: "amount", width: 14, style: { numFmt: "#,##0.00" } },
  ];

  // Title (row 1) and subtitle (row 2), merged across A:D
  ws.mergeCells("A1:D1");
  const title = ws.getCell("A1");
  title.value = "Sales Report";
  title.font = { size: 16, bold: true };
  title.alignment = { horizontal: "center" };

  ws.mergeCells("A2:D2");
  const sub = ws.getCell("A2");
  sub.value = `Generated ${new Date().toISOString().slice(0, 10)}`;
  sub.font = { italic: true, color: { argb: "FF666666" } };
  sub.alignment = { horizontal: "center" };

  // Header (row 4)
  const header = ws.getRow(4);
  header.values = ["ID", "Name", "Date", "Amount"];
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2F5597" },
  };
  header.alignment = { horizontal: "center" };

  // Data (starts at row 5, since addRows appends after the last used row)
  ws.addRows(rows);
  const firstDataRow = 5;
  const lastDataRow = 4 + rows.length;

  // Total row with a real Excel formula
  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  const totalRow = ws.addRow({ name: "Total" });
  totalRow.getCell("amount").value = {
    formula: `SUM(D${firstDataRow}:D${lastDataRow})`,
    result: total, // cached value for viewers that don't recalculate
  };
  totalRow.font = { bold: true };

  // Borders on the table (header, data, total)
  ws.eachRow((row, rowNumber) => {
    if (rowNumber < 4) return;
    row.eachCell((cell) => {
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };
    });
  });

  // Freeze everything above the data, and add filter dropdowns
  ws.views = [{ state: "frozen", ySplit: 4 }];
  ws.autoFilter = `A4:D${lastDataRow}`;

  const buffer = await wb.xlsx.writeBuffer();

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="report.xlsx"',
    },
  });
} 