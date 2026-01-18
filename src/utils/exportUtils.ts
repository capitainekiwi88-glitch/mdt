/**
 * Utilitaires pour l'export de données (PDF, Excel, CSV)
 */

export interface ExportOptions {
  filename?: string;
  includeHeaders?: boolean;
  dateFormat?: string;
}

/**
 * Exporte des données en CSV
 */
export const exportToCSV = (data: any[], options: ExportOptions = {}) => {
  const { filename = "export", includeHeaders = true } = options;

  if (data.length === 0) {
    throw new Error("Aucune donnée à exporter");
  }

  const headers = includeHeaders ? Object.keys(data[0]).join(",") + "\n" : "";
  const rows = data.map((row) => Object.values(row).join(",")).join("\n");
  const csv = headers + rows;

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);

  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Exporte des données en JSON
 */
export const exportToJSON = (data: any[], options: ExportOptions = {}) => {
  const { filename = "export" } = options;

  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);

  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}.json`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Format une date pour l'export
 */
export const formatDateForExport = (date: string | Date, format: string = "DD/MM/YYYY"): string => {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");

  return format
    .replace("DD", day)
    .replace("MM", month)
    .replace("YYYY", String(year))
    .replace("HH", hours)
    .replace("mm", minutes);
};

/**
 * Génère un tableau HTML pour l'export PDF
 */
export const generateTableHTML = (
  data: any[],
  columns: Array<{ key: string; label: string; format?: (value: any) => string }>
): string => {
  const headerRow = `<tr>${columns.map((col) => `<th>${col.label}</th>`).join("")}</tr>`;
  const dataRows = data
    .map(
      (row) =>
        `<tr>${columns
          .map((col) => {
            const value = row[col.key];
            const formatted = col.format ? col.format(value) : value ?? "";
            return `<td>${formatted}</td>`;
          })
          .join("")}</tr>`
    )
    .join("");

  return `
    <table style="width: 100%; border-collapse: collapse;">
      <thead style="background-color: #1a1a1a; color: white;">
        ${headerRow}
      </thead>
      <tbody>
        ${dataRows}
      </tbody>
    </table>
  `;
};

/**
 * Exporte en PDF (nécessite une bibliothèque externe comme jsPDF ou html2pdf)
 * Cette fonction est un placeholder - l'implémentation réelle nécessiterait une bibliothèque
 */
export const exportToPDF = async (
  title: string,
  content: string,
  options: ExportOptions = {}
): Promise<void> => {
  // Placeholder - nécessiterait jsPDF ou html2pdf
  console.warn("Export PDF non implémenté - nécessite une bibliothèque externe");
  throw new Error("Export PDF non implémenté");
};
