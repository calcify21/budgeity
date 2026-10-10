import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import CustomDatePicker from "../components/CustomDatePicker";
import { useData } from "../context/DataContext";
import { Download, FileSpreadsheet, FileText, Table } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { formatDate, cn } from "../utils";
import CustomSelect from "../components/CustomSelect";
import LOGO_BASE64 from "../utils/logoBase64";
import ImportWizard from "../components/ImportWizard";

const ImportExport: React.FC = () => {
  const { t } = useTranslation();
  const { transactions, wallets, categories, currency } = useData();

  // Filters
  const [walletFilter, setWalletFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [importStep, setImportStep] = useState(1);

  const getFilteredData = () => {
    return transactions
      .filter((t) => {
        if (typeFilter !== "all" && t.type !== typeFilter) return false;
        if (walletFilter !== "all") {
          if (t.type === "transfer") {
            if (
              t.fromWalletId !== walletFilter &&
              t.toWalletId !== walletFilter
            )
              return false;
          } else {
            const wId = t.type === "income" ? t.toWalletId : t.fromWalletId;
            if (wId !== walletFilter) return false;
          }
        }
        if (dateFrom && new Date(t.date) < new Date(dateFrom)) return false;
        if (dateTo) {
          const d = new Date(dateTo);
          d.setHours(23, 59, 59);
          if (new Date(t.date) > d) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const getRowData = (t: any) => {
    const cat = categories.find((c) => c.id === t.categoryId);
    const subCat = cat?.subCategories?.find(
      (s) => s.id === t.subCategoryId,
    )?.name;

    const wName = (id: string | null) =>
      wallets.find((w) => w.id === id)?.name || "-";

    let walletStr = "-";
    if (t.type === "income") walletStr = wName(t.toWalletId);
    else if (t.type === "expense") walletStr = wName(t.fromWalletId);
    else walletStr = `${wName(t.fromWalletId)} -> ${wName(t.toWalletId)}`;

    let rawAmount = t.amount;
    if (t.type === "expense") {
      rawAmount = -t.amount;
    } else if (t.type === "transfer" && walletFilter !== "all") {
      if (t.fromWalletId === walletFilter) rawAmount = -t.amount;
    }

    return {
      Date: formatDate(t.date),
      Type: t.type.toUpperCase(),
      Category:
        t.type === "transfer" ? "Transfer" : cat?.name || "Uncategorized",
      Subcategory: subCat || "",
      Wallet: walletStr,
      Note: t.note,
      Amount: t.amount,
      RawAmount: rawAmount,
    };
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    const formatPDFMoney = (amount: number) => {
      const num = new Intl.NumberFormat("en-US", {
        style: "decimal",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount);
      return `${currency} ${num}`;
    };

    const data = getFilteredData();
    const tableData = data.map((t) => {
      const row = getRowData(t);
      return [
        row.Date,
        row.Type,
        row.Category,
        row.Subcategory,
        row.Wallet,
        row.Note,
        formatPDFMoney(t.amount),
      ];
    });

    doc.setFillColor(34, 197, 94);
    doc.rect(0, 0, 210, 20, "F");

    try {
      doc.addImage(LOGO_BASE64, "PNG", 14, 4, 12, 12);
    } catch (e) {
      console.error("Error drawing logo", e);
    }

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("Budgeity", 28, 13);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.text("Transaction Report", 14, 35);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 42);
    if (dateFrom || dateTo)
      doc.text(`Period: ${dateFrom || "Start"} to ${dateTo || "End"}`, 14, 47);

    const income = data
      .filter((t) => t.type === "income")
      .reduce((a, b) => a + b.amount, 0);
    const expense = data
      .filter((t) => t.type === "expense")
      .reduce((a, b) => a + b.amount, 0);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.text(`Total Income: ${formatPDFMoney(income)}`, 14, 58);
    doc.text(`Total Expense: ${formatPDFMoney(expense)}`, 14, 65);
    doc.text(`Net: ${formatPDFMoney(income - expense)}`, 14, 72);

    autoTable(doc, {
      startY: 80,
      head: [
        ["Date", "Type", "Category", "Subcategory", "Wallet", "Note", "Amount"],
      ],
      body: tableData,
      theme: "striped",
      headStyles: {
        fillColor: [34, 197, 94],
        textColor: 255,
        fontStyle: "bold",
      },
      styles: { fontSize: 9, cellPadding: 3 },
      columnStyles: {
        0: { cellWidth: 25 },
        1: { cellWidth: 20 },
        2: { cellWidth: 25 },
        3: { cellWidth: 25 },
        5: { cellWidth: "auto" },
        6: { cellWidth: 30, halign: "right" },
      },
    });

    doc.save("budgeity_report.pdf");
  };

  const exportExcel = () => {
    const data = getFilteredData();
    const rows = data.map((t) => {
      const r = getRowData(t);
      return {
        Date: r.Date,
        Type: r.Type,
        Category: r.Category,
        Subcategory: r.Subcategory,
        Wallet: r.Wallet,
        Note: r.Note,
        Amount: r.RawAmount,
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);

    const max_width = rows.reduce(
      (w, r) => Math.max(w, r.Note?.length || 0),
      10,
    );
    ws["!cols"] = [
      { wch: 15 },
      { wch: 10 },
      { wch: 20 },
      { wch: 20 },
      { wch: 20 },
      { wch: max_width },
      { wch: 15 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    XLSX.writeFile(wb, "budgeity_export.xlsx");
  };

  const exportCSV = () => {
    const data = getFilteredData();
    const rows = data.map((t) => {
      const r = getRowData(t);
      return {
        Date: r.Date,
        Type: r.Type,
        Category: r.Category,
        Subcategory: r.Subcategory,
        Wallet: r.Wallet,
        Note: r.Note,
        Amount: r.RawAmount,
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "budgeity_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="relative space-y-6 pb-32 max-w-7xl mx-auto pl-4 pr-4 lg:pl-0 lg:pr-8">
      {/* Header */}
      <AnimatePresence initial={false}>
        {importStep === 1 && (
          <motion.div
            key="page-header"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-left gap-4 py-4 mb-2">
              <div>
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Import & Export
                </h2>
                <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium mt-1.5">
                  Import transactions from CSV/Excel or export your data in PDF, Excel, or CSV formats.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={cn("grid gap-8 items-start transition-all duration-500 ease-in-out", importStep > 1 ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2")}>
        
        {/* Card 1: Emebedded Inline Import Wizard Box */}
        <div className={cn(
          "bg-white dark:bg-zinc-900 rounded-[2rem] p-8 border border-slate-200 dark:border-zinc-800 shadow-sm flex flex-col justify-between gap-6 transition-all duration-500 ease-in-out",
          importStep > 1 ? "w-full min-h-[600px] flex-1" : "min-h-[430px]"
        )}>
          <ImportWizard
            targetWalletId="all"
            isInline={true}
            onStepChange={setImportStep}
          />
        </div>

        {/* Card 2: Export Tool Box */}
        <AnimatePresence initial={false}>
          {importStep === 1 && (
            <motion.div
              key="export-box"
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="bg-white dark:bg-zinc-900 rounded-[2rem] p-8 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-6 h-full min-h-[430px] flex flex-col justify-between overflow-hidden"
            >
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center">
                    <Download size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-slate-950 dark:text-white">
                      {t("export.title", "Export Data")}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {t("export.description", "Download your transactions in PDF, Excel, or CSV formats with custom filters.")}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-bold text-sm text-slate-400 uppercase tracking-wider">
                    {t("export.reportConfiguration", "Report Configuration")}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <CustomDatePicker
                      value={dateFrom}
                      onChange={setDateFrom}
                      label={t("export.dateFrom")}
                    />
                  </div>
                  <div>
                    <CustomDatePicker
                      value={dateTo}
                      onChange={setDateTo}
                      label={t("export.dateTo")}
                    />
                  </div>
                  <div>
                    <CustomSelect
                      label={t("common.wallet")}
                      value={walletFilter}
                      onChange={setWalletFilter}
                      options={[
                        { value: "all", label: "All Wallets" },
                        ...wallets.map((w) => ({ value: w.id, label: w.name })),
                      ]}
                    />
                  </div>
                  <div>
                    <CustomSelect
                      label={t("export.transactionType")}
                      value={typeFilter}
                      onChange={setTypeFilter}
                      options={[
                        { value: "all", label: "All Types" },
                        { value: "income", label: "Income" },
                        { value: "expense", label: "Expense" },
                        { value: "transfer", label: "Transfer" },
                      ]}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100 dark:border-zinc-800 mt-6">
                <h4 className="font-bold text-sm text-slate-400 uppercase tracking-wider mb-4">
                  {t("export.exportFormat", "Export Format")}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    onClick={exportPDF}
                    className="flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/20 dark:hover:text-rose-400 transition-colors border border-transparent hover:border-rose-200 group"
                  >
                    <FileText
                      size={24}
                      className="mb-2 text-slate-400 group-hover:text-inherit"
                    />
                    <span className="font-bold text-xs">{t("export.pdfDocument", "PDF")}</span>
                  </button>
                  <button
                    onClick={exportExcel}
                    className="flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-400 transition-colors border border-transparent hover:border-emerald-200 group"
                  >
                    <FileSpreadsheet
                      size={24}
                      className="mb-2 text-slate-400 group-hover:text-inherit"
                    />
                    <span className="font-bold text-xs">{t("export.excelXlsx", "Excel")}</span>
                  </button>
                  <button
                    onClick={exportCSV}
                    className="flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/20 dark:hover:text-blue-400 transition-colors border border-transparent hover:border-blue-200 group"
                  >
                    <Table
                      size={24}
                      className="mb-2 text-slate-400 group-hover:text-inherit"
                    />
                    <span className="font-bold text-xs">{t("export.csvFile", "CSV")}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ImportExport;
