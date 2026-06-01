import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { useData } from "../context/DataContext";
import { X, Upload, Check, AlertCircle, Download } from "lucide-react";
import { cn, generateId, parseExcelDate } from "../utils";
import CustomSelect from "./CustomSelect";
import { useTranslation } from "react-i18next";
import { Transaction, Wallet, Category } from "../types";

interface Props {
  onClose?: () => void;
  targetWalletId: string; // can be 'all'
  isInline?: boolean; // If true, rendering embedded in a page box instead of modal overlay
}

const ImportWizard: React.FC<Props> = ({ onClose, targetWalletId, isInline = false }) => {
  const { importData, categories, wallets, formatAmount } =
    useData();
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawData, setRawData] = useState<any[][]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState({
    date: "",
    amount: "",
    description: "",
    type: "",
    category: "",
    subCategory: "",
    wallet: "",
  });
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [walletsToCreate, setWalletsToCreate] = useState<string[]>([]);
  const [categoriesToCreate, setCategoriesToCreate] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");

  const resetWizard = () => {
    setStep(1);
    setRawData([]);
    setHeaders([]);
    setMapping({
      date: "",
      amount: "",
      description: "",
      type: "",
      category: "",
      subCategory: "",
      wallet: "",
    });
    setPreviewData([]);
    setWalletsToCreate([]);
    setCategoriesToCreate([]);
    setFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Step 1: File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

      if (data.length > 0) {
        const detectedHeaders = data[0].map((h: any) => String(h));
        setHeaders(detectedHeaders);
        const rawRows = data.slice(1);
        setRawData(rawRows);

        // Smart Mapping Logic
        const newMapping = { ...mapping };

        const findMatch = (keywords: string[]) => {
          return (
            detectedHeaders.find((h) =>
              keywords.some((k) => h.toLowerCase().includes(k)),
            ) || ""
          );
        };

        // Date
        newMapping.date = findMatch(["date", "time", "day", "when"]);

        // Amount
        newMapping.amount = findMatch([
          "amount",
          "value",
          "sum",
          "cost",
          "price",
          "total",
        ]);

        // Description
        newMapping.description = findMatch([
          "desc",
          "note",
          "memo",
          "detail",
          "narrat",
          "particular",
          "ref",
        ]);

        // Category
        newMapping.category = findMatch(["cat", "group"]);

        // SubCategory
        newMapping.subCategory = findMatch(["sub", "detail"]);

        // Type
        newMapping.type = findMatch(["type", "drcr", "crdr", "kind"]);

        // Wallet
        newMapping.wallet = findMatch(["wallet", "account", "bank", "source"]);

        setMapping(newMapping);
        setStep(2);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleMappingChange = (field: keyof typeof mapping, value: string) => {
    setMapping((prev) => ({ ...prev, [field]: value }));
  };

  const processImport = () => {
    if (!mapping.date || !mapping.amount) return;

    const dateIdx = headers.indexOf(mapping.date);
    const amountIdx = headers.indexOf(mapping.amount);
    const descIdx = headers.indexOf(mapping.description);
    const typeIdx = headers.indexOf(mapping.type);
    const catIdx = headers.indexOf(mapping.category);
    const subCatIdx = headers.indexOf(mapping.subCategory);
    const walletIdx = headers.indexOf(mapping.wallet);

    let defaultWallet = wallets[0]?.id || "";
    if (targetWalletId !== "all") defaultWallet = targetWalletId;

    const newWalletNames = new Set<string>();

    const processed = rawData
      .map((row) => {
        if (!row[dateIdx] || row[amountIdx] === undefined) return null;

        let amount = parseFloat(row[amountIdx]);
        if (isNaN(amount)) return null;

        let type: "income" | "expense" = "expense";
        const desc = row[descIdx] ? String(row[descIdx]) : "";

        let walletNameFromRow = "";
        if (walletIdx !== -1 && row[walletIdx]) {
          walletNameFromRow = String(row[walletIdx]).trim();
        }

        // Check Type
        if (typeIdx !== -1 && row[typeIdx]) {
          const tStr = String(row[typeIdx]).toLowerCase();
          if (
            tStr.includes("inc") ||
            tStr.includes("dep") ||
            tStr.includes("add") ||
            tStr.includes("credit")
          )
            type = "income";
          else if (
            tStr.includes("exp") ||
            tStr.includes("pay") ||
            tStr.includes("withd") ||
            tStr.includes("debit")
          )
            type = "expense";
          else if (tStr.includes("transf")) type = "transfer" as any;
        }

        // Auto-detect type based on sign if not explicit
        if (amount < 0 && type !== ("transfer" as any)) {
          type = "expense";
          amount = Math.abs(amount);
        }

        // Category Matching Logic
        let finalCategoryId = categories[0]?.id || "uncategorized";
        let finalSubCategoryId: string | undefined = undefined;

        // Helper to match category
        const matchCategory = (catInput: string, subInput?: string) => {
          const mainStr = catInput.trim().toLowerCase();
          const subStr = subInput?.trim().toLowerCase();

          // 1. Try to find main category
          let mainCat = categories.find(
            (c) => c.name.toLowerCase() === mainStr,
          );

          // Fallback: If no subInput but mainStr has parentheses, parse it (backward compatibility)
          if (
            !mainCat &&
            !subStr &&
            mainStr.includes("(") &&
            mainStr.includes(")")
          ) {
            const parts = mainStr.match(/^([^(]+)\s*\(([^)]+)\)$/);
            if (parts) {
              const pMain = parts[1].trim();
              const pSub = parts[2].trim();
              mainCat = categories.find((c) => c.name.toLowerCase() === pMain);
              if (mainCat) {
                const sub = mainCat.subCategories?.find(
                  (s) => s.name.toLowerCase() === pSub,
                );
                if (sub) return { catId: mainCat.id, subId: sub.id };
                return { catId: mainCat.id, createSub: pSub };
              }
              return { createMain: pMain, createSub: pSub };
            }
          }

          if (mainCat) {
            if (subStr) {
              const sub = mainCat.subCategories?.find(
                (s) => s.name.toLowerCase() === subStr,
              );
              if (sub) return { catId: mainCat.id, subId: sub.id };
              return { catId: mainCat.id, createSub: subStr };
            }
            return { catId: mainCat.id };
          }

          // Fuzzy Match as fallback
          const fuzzyMatch = categories.find(
            (c) =>
              c.name.toLowerCase().includes(mainStr) ||
              mainStr.includes(c.name.toLowerCase()),
          );
          if (fuzzyMatch) return { catId: fuzzyMatch.id };

          return { createMain: catInput, createSub: subInput };
        };

        const catVal = catIdx !== -1 ? String(row[catIdx] || "") : "";
        const subCatVal = subCatIdx !== -1 ? String(row[subCatIdx] || "") : "";

        if (catVal) {
          const res = matchCategory(catVal, subCatVal);
          if (res) {
            if (res.createMain) {
              const uniqueKey = res.createSub
                ? `${res.createMain}|${res.createSub}`
                : res.createMain;
              finalCategoryId = `NEW_CAT:${uniqueKey}`;
            } else if (res.createSub) {
              // Main exists, sub doesn't
              const mainCatName = categories.find(
                (c) => c.id === res.catId,
              )?.name;
              finalCategoryId = `NEW_CAT:${mainCatName}|${res.createSub}`;
            } else {
              finalCategoryId = res.catId!;
              finalSubCategoryId = res.subId;
            }
          }
        } else if (descIdx !== -1) {
          const res = matchCategory(desc);
          if (res && !res.createMain) {
            finalCategoryId = res.catId!;
            finalSubCategoryId = res.subId;
          }
        }

        // Determine Wallet Logic
        let finalWalletId = defaultWallet;
        let finalToWalletId: string | null = null;

        if (walletNameFromRow) {
          // Check for "From -> To" format for transfers
          if (walletNameFromRow.includes("->")) {
            const [fromStr, toStr] = walletNameFromRow
              .split("->")
              .map((s) => s.trim());

            // Find From Wallet
            const fromW = wallets.find(
              (w) => w.name.toLowerCase() === fromStr.toLowerCase(),
            );
            if (fromW) finalWalletId = fromW.id;
            else if (targetWalletId === "all") {
              newWalletNames.add(fromStr); // newWalletNames is a Set
              finalWalletId = `NEW:${fromStr}`;
            }

            // Find To Wallet
            const toW = wallets.find(
              (w) => w.name.toLowerCase() === toStr.toLowerCase(),
            );
            if (toW) finalToWalletId = toW.id;
            else if (targetWalletId === "all") {
              newWalletNames.add(toStr);
              finalToWalletId = `NEW:${toStr}`;
            }

            if (type !== "income" && type !== "expense")
              type = "transfer" as any;
          } else {
            // Standard Single Wallet
            if (targetWalletId !== "all") {
              finalWalletId = targetWalletId;
            } else {
              const existing = wallets.find(
                (w) => w.name.toLowerCase() === walletNameFromRow.toLowerCase(),
              );
              if (existing) {
                finalWalletId = existing.id;
              } else if (targetWalletId === "all") {
                newWalletNames.add(walletNameFromRow);
                finalWalletId = `NEW:${walletNameFromRow}`;
              }
            }
          }
        }

        // Date Parsing using helper
        const dateStr = parseExcelDate(row[dateIdx]);

        // Construct Result
        if ((type as any) === "transfer") {
          return {
            amount: Math.abs(amount),
            type: "transfer",
            date: dateStr,
            note: desc,
            fromWalletId: finalWalletId, // In "From -> To", first is From
            toWalletId: finalToWalletId || defaultWallet, // Fallback if parsing failed but type is transfer
            categoryId: "cat_transfer",
            subCategoryId: undefined,
            _tempCat: undefined, // Helper prop
          };
        }

        return {
          amount: Math.abs(amount),
          type,
          date: dateStr,
          note: desc,
          fromWalletId: type === "expense" ? finalWalletId : null,
          toWalletId: type === "income" ? finalWalletId : null,
          categoryId: finalCategoryId,
          subCategoryId: finalSubCategoryId,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    // Extract New Wallets to Create
    const newWallets = new Set<string>();
    processed.forEach((p) => {
      if (p.fromWalletId?.startsWith("NEW:"))
        newWallets.add(p.fromWalletId.replace("NEW:", ""));
      if (p.toWalletId?.startsWith("NEW:"))
        newWallets.add(p.toWalletId.replace("NEW:", ""));
    });
    setWalletsToCreate(Array.from(newWallets));

    // Extract New Categories to Create
    const newCats = new Set<string>();
    processed.forEach((p) => {
      if (p.categoryId?.startsWith("NEW_CAT:"))
        newCats.add(p.categoryId.replace("NEW_CAT:", ""));
    });
    setCategoriesToCreate(Array.from(newCats));

    setPreviewData(processed);
    setStep(3);
  };

  const confirmImport = () => {
    // 1. Prepare new wallets with actual IDs
    const newWalletsMap = new Map<string, Wallet>();
    const newWalletsList: Wallet[] = [];

    walletsToCreate.forEach((name) => {
      const newId = generateId();
      const w: Wallet = {
        id: newId,
        name,
        type: "cash",
        balance: 0, // Balance will be calculated by importData logic
        color: "#64748b",
        createdAt: new Date().toISOString(),
      };
      newWalletsMap.set(name, w);
      newWalletsList.push(w);
    });

    // 2. Prepare New Categories
    const newCatsMap = new Map<string, string>(); // 'Main|Sub' -> ID
    const newCatsList: Category[] = [];

    // We need to group by Main Category to handle subcategories correctly
    const catGroups = new Map<string, Set<string>>(); // MainName -> Set<SubName>

    categoriesToCreate.forEach((key) => {
      const [main, sub] = key.split("|");
      if (!catGroups.has(main)) catGroups.set(main, new Set());
      if (sub) catGroups.get(main)?.add(sub);
    });

    catGroups.forEach((subSet, mainName) => {
      // Check if main category already exists (it shouldn't if we're here, but double check)
      // Actually it might exist if we are adding a NEW SUB-category to an EXISTING Main
      let mainCat = categories.find(
        (c) => c.name.toLowerCase() === mainName.toLowerCase(),
      );

      if (!mainCat) {
        // Create New Main Category
        mainCat = {
          id: generateId(),
          name: mainName,
          type: "expense", // Default
          icon: "Circle",
          color: "#94a3b8",
          subCategories: [],
        };
        // Add to list to be created
        newCatsList.push(mainCat);
      }

      // Add subcategories
      subSet.forEach((subName) => {
        const subId = generateId();
        if (!mainCat!.subCategories) mainCat!.subCategories = [];
        mainCat!.subCategories.push({ id: subId, name: subName });

        // Map for transaction lookup
        newCatsMap.set(`${mainName}|${subName}`, `${mainCat!.id}|${subId}`);
      });

      // Map for main category lookup
      newCatsMap.set(mainName, mainCat!.id);
    });

    // 3. Fix temp IDs in processed transaction data
    const finalTransactions: Transaction[] = previewData.map((t, i) => {
      let from = t.fromWalletId;
      let to = t.toWalletId;
      let cat = t.categoryId;
      let subCat = t.subCategoryId;

      // Wallets
      if (from && from.startsWith("NEW:")) {
        const name = from.replace("NEW:", "");
        from = newWalletsMap.get(name)?.id || wallets[0].id;
      }
      if (to && to.startsWith("NEW:")) {
        const name = to.replace("NEW:", "");
        to = newWalletsMap.get(name)?.id || wallets[0].id;
      }

      // Categories
      if (cat && cat.startsWith("NEW_CAT:")) {
        const key = cat.replace("NEW_CAT:", "");
        const [main, sub] = key.split("|");

        if (sub) {
          // Mapped as "MainId|SubId"
          const ids = newCatsMap.get(key);
          if (ids) {
            const [mId, sId] = ids.split("|");
            cat = mId;
            subCat = sId;
          }
        } else {
          cat = newCatsMap.get(main) || categories[0].id;
        }
      }

      return {
        ...t,
        id: `${Date.now()}-${i}`,
        fromWalletId: from,
        toWalletId: to,
        categoryId: cat,
        subCategoryId: subCat,
        createdBy: "Import",
      };
    });

    // 4. Update Global State
    importData(newWalletsList, finalTransactions, newCatsList);
    if (onClose) onClose();
    else resetWizard();
  };

  // Convert headers to SelectOptions
  const headerOptions = [
    { value: "", label: "Select Column..." },
    ...headers.map((h) => ({ value: h, label: h })),
  ];

  const handleDownloadTemplate = () => {
    const templateHeaders = [
      "Date",
      "Amount",
      "Description",
      "Category",
      "Subcategory",
      "Type (income/expense)",
      "Wallet",
    ];
    const examples = [
      ["2024-02-15", "50.00", "Grocery Shopping", "Food", "Groceries", "expense", "Cash"],
      ["2024-02-16", "1200.00", "Salary", "Salary", "", "income", "Bank"],
      ["2024-02-17", "15.50", "Coffee with friends", "Entertainment", "Dining Out", "expense", "Cash"],
    ];

    const csvRows = [templateHeaders.join(",")];
    examples.forEach((row) => csvRows.push(row.join(",")));

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "budgeity_import_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const mainWizardContent = (
    <div className={cn("flex flex-col h-full justify-between gap-6", isInline ? "" : "p-2")}>
      {/* Wizard Header (Only show if modal or has steps) */}
      <div className={cn("flex justify-between items-center", isInline ? "pb-0" : "mb-6 pb-4 border-b border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-black/50 -mx-6 -mt-6 p-6 rounded-t-2xl")}>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center">
            <Upload size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {targetWalletId !== "all" && wallets.find((w) => w.id === targetWalletId)
                ? (t as any)("wallets.importIntoWallet", { name: wallets.find((w) => w.id === targetWalletId)?.name })
                : (t as any)("wallets.importTransactions")}
            </h2>
            {fileName && <p className="text-[11px] font-bold text-brand-500 mt-0.5">Active file: {fileName}</p>}
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {step > 1 && (
            <button
              onClick={resetWizard}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 rounded-full"
            >
              <X size={12} />
              <span>Start Over</span>
            </button>
          )}

          {!isInline && onClose && (
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors">
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Steps Indicator */}
      <div className="flex items-center justify-start text-xs pt-1">
        <div className={cn("flex items-center gap-1.5", step >= 1 ? "text-brand-600 font-bold" : "text-slate-400")}>
          <div className="w-5 h-5 rounded-full border flex items-center justify-center border-current text-[10px]">1</div>
          Upload
        </div>
        <div className="w-6 h-0.5 bg-slate-200 dark:bg-zinc-800 mx-1.5" />
        <div className={cn("flex items-center gap-1.5", step >= 2 ? "text-brand-600 font-bold" : "text-slate-400")}>
          <div className="w-5 h-5 rounded-full border flex items-center justify-center border-current text-[10px]">2</div>
          Map
        </div>
        <div className="w-6 h-0.5 bg-slate-200 dark:bg-zinc-800 mx-1.5" />
        <div className={cn("flex items-center gap-1.5", step >= 3 ? "text-brand-600 font-bold" : "text-slate-400")}>
          <div className="w-5 h-5 rounded-full border flex items-center justify-center border-current text-[10px]">3</div>
          Confirm
        </div>
      </div>

      {/* Step View Switcher */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-1">
        {step === 1 && (
          <div className="space-y-6">
            <div
              className="text-center py-10 border-2 border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={36} className="mx-auto text-slate-400 mb-3" />
              <p className="font-semibold text-sm">Click to upload CSV or Excel</p>
              <p className="text-[11px] text-slate-400 mt-1">Supports .csv, .xlsx, .xls</p>
              <input
                type="file"
                ref={fileInputRef}
                hidden
                accept=".csv, .xlsx, .xls"
                onChange={handleFileUpload}
              />
            </div>

            <div className="flex justify-center">
              <button
                onClick={handleDownloadTemplate}
                className="text-xs text-brand-600 font-medium hover:underline flex items-center gap-1.5"
              >
                <Download size={14} /> Download CSV Template
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <p className="text-[11px] text-slate-400">
              Select matching column headers. Date, Amount, and Wallet fields are required.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Date *", key: "date" },
                { label: "Amount *", key: "amount" },
                { label: "Description", key: "description" },
                { label: "Category", key: "category" },
                { label: "Subcategory", key: "subCategory" },
                { label: "Type (Inc/Exp)", key: "type" },
                { label: "Wallet Name *", key: "wallet" },
              ].map((field) => (
                <div key={field.key} className="text-xs">
                  <CustomSelect
                    label={field.label}
                    value={mapping[field.key as keyof typeof mapping]}
                    onChange={(val) => handleMappingChange(field.key as keyof typeof mapping, val)}
                    options={headerOptions}
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-4">
              <button
                onClick={resetWizard}
                className="flex-1 py-3 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all active:scale-95"
              >
                Start Over
              </button>
              <button
                onClick={processImport}
                disabled={!mapping.date || !mapping.amount || !mapping.wallet}
                className="flex-[2] py-3 bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold hover:bg-brand-700 active:scale-95 transition-all shadow-md"
              >
                Preview Import
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h4 className="font-semibold text-xs text-slate-800 dark:text-zinc-300">
              Import Preview ({previewData.length} records found)
            </h4>

            {walletsToCreate.length > 0 && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 text-[11px] rounded-xl border border-emerald-100 dark:border-emerald-950/40">
                <strong>{walletsToCreate.length} new wallets</strong> will be created: {walletsToCreate.join(", ")}
              </div>
            )}

            {categoriesToCreate.length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 text-[11px] rounded-xl border border-blue-100 dark:border-blue-950/40">
                <strong>{categoriesToCreate.length} new categories</strong> will be created:{" "}
                {categoriesToCreate.map((c) => c.replace("|", " > ")).join(", ")}
              </div>
            )}

            <div className="max-h-48 overflow-y-auto border border-slate-100 dark:border-zinc-800 rounded-xl text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-zinc-800 sticky top-0 font-bold text-slate-500">
                  <tr>
                    <th className="p-2">Date</th>
                    <th className="p-2">Note</th>
                    <th className="p-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.slice(0, 10).map((row, i) => {
                    return (
                      <tr key={i} className="border-t border-slate-50 dark:border-zinc-800">
                        <td className="p-2 whitespace-nowrap">{new Date(row.date).toLocaleDateString()}</td>
                        <td className="p-2 truncate max-w-[120px]">{row.note || "-"}</td>
                        <td className={cn("p-2 font-semibold", row.type === "income" ? "text-emerald-600" : "text-rose-600")}>
                          {formatAmount(row.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {previewData.length > 10 && (
                <p className="text-[10px] text-slate-400 text-center py-2 border-t border-slate-50 dark:border-zinc-800">
                  Showing first 10 of {previewData.length} records.
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={resetWizard}
                className="flex-1 py-3 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={confirmImport}
                className="flex-[2] py-3 bg-brand-600 text-white rounded-xl text-xs font-bold hover:bg-brand-700 flex items-center justify-center gap-1.5 shadow-md shadow-brand-500/25 active:scale-95 transition-all"
              >
                <Check size={16} />{" "}
                {targetWalletId !== "all" && wallets.find((w) => w.id === targetWalletId)
                  ? (t as any)("wallets.importIntoWallet", { name: wallets.find((w) => w.id === targetWalletId)?.name })
                  : (t as any)("wallets.confirmImport")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Render inline card or overlay modal wrapper
  if (isInline) {
    return mainWizardContent;
  }

  return (
    <div className="fixed inset-0 z-[55] overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />

        <div className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-2xl relative z-10 p-6 shadow-2xl flex flex-col max-h-[90vh]">
          {mainWizardContent}
        </div>
      </div>
    </div>
  );
};

export default ImportWizard;
