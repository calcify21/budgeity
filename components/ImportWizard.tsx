import React, { useState, useRef, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import * as XLSX from "xlsx";
import { useData } from "../context/DataContext";
import { X, Upload, Check, AlertCircle, Download } from "lucide-react";
import { cn, generateId, parseExcelDate } from "../utils";
import CustomSelect from "./CustomSelect";
import CustomDatePicker from "./CustomDatePicker";
import WalletModal from "./WalletModal";
import CategoryModal from "./CategoryModal";
import SubCategoryModal from "./SubCategoryModal";
import { useTranslation } from "react-i18next";
import { Transaction, Wallet, Category } from "../types";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  onClose?: () => void;
  targetWalletId: string; // can be 'all'
  isInline?: boolean; // If true, rendering embedded in a page box instead of modal overlay
  onStepChange?: (step: number) => void;
}

const ImportWizard: React.FC<Props> = ({ onClose, targetWalletId, isInline = false, onStepChange }) => {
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
  const [originalPreviewData, setOriginalPreviewData] = useState<any[]>([]);
  const [fileName, setFileName] = useState("");
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddSubCategory, setShowAddSubCategory] = useState(false);
  const [showAddWallet, setShowAddWallet] = useState(false);
  const [addingRowIndex, setAddingRowIndex] = useState<number | null>(null);

  const walletsToCreate = useMemo(() => {
    const newWallets = new Set<string>();
    previewData.forEach((p) => {
      if (p.fromWalletId?.startsWith("NEW:"))
        newWallets.add(p.fromWalletId.replace("NEW:", ""));
      if (p.toWalletId?.startsWith("NEW:"))
        newWallets.add(p.toWalletId.replace("NEW:", ""));
    });
    return Array.from(newWallets);
  }, [previewData]);

  const categoriesToCreate = useMemo(() => {
    const newCats = new Set<string>();
    previewData.forEach((p) => {
      if (p.categoryId?.startsWith("NEW_CAT:"))
        newCats.add(p.categoryId.replace("NEW_CAT:", ""));
    });
    return Array.from(newCats);
  }, [previewData]);

  const updatePreviewRow = (idx: number, field: string, value: any) => {
    setPreviewData((prev) => {
      const next = [...prev];
      const updatedRow = { ...next[idx], [field]: value };
      
      // If type changes, auto-update fromWalletId / toWalletId and categoryId
      if (field === "type") {
        const t = value as "income" | "expense";
        const currentWallet = next[idx].type === "expense" ? next[idx].fromWalletId : next[idx].toWalletId;
        updatedRow.fromWalletId = t === "expense" ? currentWallet : null;
        updatedRow.toWalletId = t === "income" ? currentWallet : null;
        
        const firstCat = categories.find((c) => c.type === t);
        if (firstCat) {
          updatedRow.categoryId = firstCat.id;
          updatedRow.subCategoryId = undefined;
        }
      }
      
      // If categoryId changes, reset subcategory
      if (field === "categoryId") {
        updatedRow.subCategoryId = undefined;
      }
      
      next[idx] = updatedRow;
      return next;
    });
  };

  useEffect(() => {
    if (onStepChange) {
      onStepChange(step);
    }
  }, [step, onStepChange]);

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
            (c) => c.name.trim().toLowerCase() === mainStr && c.type === type,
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
              mainCat = categories.find((c) => c.name.trim().toLowerCase() === pMain && c.type === type);
              if (mainCat) {
                const sub = mainCat.subCategories?.find(
                  (s) => s.name.trim().toLowerCase() === pSub,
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
                (s) => s.name.trim().toLowerCase() === subStr,
              );
              if (sub) return { catId: mainCat.id, subId: sub.id };
              return { catId: mainCat.id, createSub: subStr };
            }
            return { catId: mainCat.id };
          }

          return { createMain: catInput, createSub: subInput };
        };

        const catVal = catIdx !== -1 ? String(row[catIdx] || "") : "";
        const subCatVal = subCatIdx !== -1 ? String(row[subCatIdx] || "") : "";

        if (catVal) {
          const res = matchCategory(catVal, subCatVal);
          if (res) {
            if (res.createMain) {
              const uniqueKey = res.createSub
                ? `${type}:${res.createMain}|${res.createSub}`
                : `${type}:${res.createMain}`;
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

    setPreviewData(processed);
    setOriginalPreviewData(JSON.parse(JSON.stringify(processed)));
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
    const catTypes = new Map<string, "income" | "expense">(); // MainName -> type

    categoriesToCreate.forEach((key) => {
      let type: "income" | "expense" = "expense";
      let main = "";
      let sub = "";

      if (key.startsWith("income:") || key.startsWith("expense:")) {
        const colonIdx = key.indexOf(":");
        type = key.substring(0, colonIdx) as "income" | "expense";
        const rest = key.substring(colonIdx + 1);
        const parts = rest.split("|");
        main = parts[0];
        sub = parts[1] || "";
      } else {
        const parts = key.split("|");
        main = parts[0];
        sub = parts[1] || "";
      }

      if (!catGroups.has(main)) catGroups.set(main, new Set());
      if (sub) catGroups.get(main)?.add(sub);
      if (type) catTypes.set(main, type);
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
          type: catTypes.get(mainName) || "expense",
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
        let cleanKey = key;
        if (key.startsWith("income:") || key.startsWith("expense:")) {
          cleanKey = key.substring(key.indexOf(":") + 1);
        }
        const [main, sub] = cleanKey.split("|");

        if (sub) {
          // Mapped as "MainId|SubId"
          const ids = newCatsMap.get(key) || newCatsMap.get(cleanKey) || newCatsMap.get(`${main}|${sub}`);
          if (ids) {
            const [mId, sId] = ids.split("|");
            cat = mId;
            subCat = sId;
          }
        } else {
          cat = newCatsMap.get(cleanKey) || categories[0].id;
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

  const templateHeaders = [
    "Date",
    "Amount",
    "Description",
    "Category",
    "Subcategory",
    "Type (income/expense/transfer)",
    "Wallet",
  ];
  const examples = [
    ["2026-07-20", "50.00", "Weekly Groceries", "Food", "Groceries", "expense", "Cash"],
    ["2026-07-21", "2500.00", "Monthly Paycheck", "Salary", "", "income", "Bank Account"],
    ["2026-07-22", "300.00", "Moved to savings", "Transfer", "", "transfer", "Bank Account -> Savings"],
    ["2026-07-23", "12.50", "Coffee (Auto-creates 'Pocket Money' wallet)", "Food", "Dining Out", "expense", "Pocket Money"],
    ["2026-07-24", "85.00", "Electric Bill (Auto-creates 'Home Bills' category)", "Home Bills", "Electricity", "expense", "Bank Account"],
  ];

  const handleDownloadTemplate = () => {
    const csvRows = [templateHeaders.join(",")];
    examples.forEach((row) => csvRows.push(row.map(val => `"${val.replace(/"/g, '""')}"`).join(",")));

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "budgeity_import_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadExcelTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([templateHeaders, ...examples]);
    
    // Set column widths
    ws["!cols"] = [
      { wch: 12 }, // Date
      { wch: 10 }, // Amount
      { wch: 45 }, // Description
      { wch: 20 }, // Category
      { wch: 15 }, // Subcategory
      { wch: 25 }, // Type
      { wch: 25 }, // Wallet
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Budgeity Import Template");
    XLSX.writeFile(wb, "budgeity_import_template.xlsx");
  };

  const mainWizardContent = (
    <div className={cn("flex flex-col h-full justify-between gap-6", isInline ? "" : "p-6 md:p-8 max-w-6xl mx-auto w-full h-full overflow-hidden")}>
      {/* Wizard Header (Only show if modal or has steps) */}
      <div className={cn("flex justify-between items-center", isInline ? "pb-0" : "pb-4 border-b border-slate-200 dark:border-zinc-800/80")}>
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
            <p className="text-xs text-slate-400 mt-1">
              Upload a CSV or Excel file to bulk import transactions into your wallets.
            </p>
            {fileName && <p className="text-[11px] font-bold text-brand-500 mt-1">Active file: {fileName}</p>}
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {step > 1 ? (
            <button 
              onClick={resetWizard} 
              className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              title="Start Over"
            >
              <X size={20} />
            </button>
          ) : (
            !isInline && onClose && (
              <button 
                onClick={onClose} 
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={20} />
              </button>
            )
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
      <div className={cn("flex-1 p-1 pb-6", isInline ? "" : "overflow-y-auto custom-scrollbar")}>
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

            <div className="flex justify-center gap-6">
              <button
                onClick={handleDownloadTemplate}
                className="text-xs text-brand-600 font-bold hover:underline flex items-center gap-1.5"
              >
                <Download size={14} /> Download CSV Template
              </button>
              <button
                onClick={handleDownloadExcelTemplate}
                className="text-xs text-emerald-600 font-bold hover:underline flex items-center gap-1.5"
              >
                <Download size={14} /> Download Excel Template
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
            <div className="flex gap-3 mt-5">
              <button
                onClick={resetWizard}
                className="flex-1 py-4 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 rounded-2xl text-sm font-bold hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all hover:scale-[1.01] active:scale-95"
              >
                Start Over
              </button>
              <button
                onClick={processImport}
                disabled={!mapping.date || !mapping.amount || !mapping.wallet}
                className="flex-[2] py-4 bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl text-sm font-bold hover:bg-brand-700 hover:scale-[1.01] active:scale-95 transition-all shadow-xl shadow-brand-500/20"
              >
                Preview Import
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-semibold text-xs text-slate-800 dark:text-zinc-300">
                Import Preview ({previewData.length} records found)
              </h4>
              {previewData.length > 0 && (
                <button
                  onClick={() => setPreviewData(JSON.parse(JSON.stringify(originalPreviewData)))}
                  className="text-[10px] text-brand-600 font-bold hover:underline flex items-center gap-1 bg-brand-50 dark:bg-brand-500/10 px-2.5 py-1 rounded-lg hover:bg-brand-100 transition-colors"
                >
                  Reset to Original
                </button>
              )}
            </div>

            {walletsToCreate.length > 0 && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 text-[11px] rounded-xl border border-emerald-100 dark:border-emerald-950/40">
                <strong>{walletsToCreate.length} new wallets</strong> will be created: {walletsToCreate.join(", ")}
              </div>
            )}

            {categoriesToCreate.length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 text-[11px] rounded-xl border border-blue-100 dark:border-blue-950/40">
                <strong>{categoriesToCreate.length} new categories</strong> will be created:{" "}
                {categoriesToCreate.map((c) => {
                  let clean = c;
                  if (c.startsWith("income:") || c.startsWith("expense:")) {
                    clean = c.substring(c.indexOf(":") + 1);
                  }
                  return clean.replace("|", " > ");
                }).join(", ")}
              </div>
            )}

            {(() => {
              const mismatched = categoriesToCreate
                .map((key) => {
                  let type = "expense";
                  let main = "";
                  if (key.startsWith("income:") || key.startsWith("expense:")) {
                    const colonIdx = key.indexOf(":");
                    type = key.substring(0, colonIdx);
                    main = key.substring(colonIdx + 1).split("|")[0];
                  } else {
                    main = key.split("|")[0];
                  }
                  return { name: main, type };
                })
                .filter((newCat) => {
                  const oppositeType = newCat.type === "income" ? "expense" : "income";
                  return categories.some(
                    (c) =>
                      c.name.trim().toLowerCase() === newCat.name.trim().toLowerCase() &&
                      c.type === oppositeType
                  );
                });

              if (mismatched.length === 0) return null;

              return (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-400 text-[11px] rounded-xl border border-amber-100 dark:border-amber-950/40 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle size={14} className="text-amber-600 dark:text-amber-400" />
                    Warning: Potential Category Mismatch
                  </div>
                  <p>
                    The following categories already exist in your system with a different type (e.g. as income instead of expense). Importing them will create duplicates:
                  </p>
                  <ul className="list-disc pl-4 mt-1 font-semibold">
                    {mismatched.map((m, idx) => (
                      <li key={idx}>
                        &ldquo;{m.name}&rdquo; (importing as {m.type}, already exists as {m.type === "income" ? "expense" : "income"})
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            <div className="border border-slate-100 dark:border-zinc-800 rounded-2xl text-xs bg-white dark:bg-zinc-900 shadow-inner overflow-visible">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 dark:bg-zinc-800 sticky top-0 font-bold text-slate-500 z-10">
                  <tr>
                    <th className="p-3 border-b border-slate-100 dark:border-zinc-800">Date</th>
                    <th className="p-3 border-b border-slate-100 dark:border-zinc-800">Type</th>
                    <th className="p-3 border-b border-slate-100 dark:border-zinc-800">Wallet</th>
                    <th className="p-3 border-b border-slate-100 dark:border-zinc-800">Category</th>
                    <th className="p-3 border-b border-slate-100 dark:border-zinc-800">Subcategory</th>
                    <th className="p-3 border-b border-slate-100 dark:border-zinc-800">Note</th>
                    <th className="p-3 border-b border-slate-100 dark:border-zinc-800 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/50">
                  {previewData.map((row, i) => {
                    const matchedCat = categories.find((c) => c.id === row.categoryId);
                    const subCats = matchedCat?.subCategories || [];

                    // Extract display category name for NEW_CAT:
                    let displayCatName = "";
                    if (row.categoryId?.startsWith("NEW_CAT:")) {
                      const key = row.categoryId.replace("NEW_CAT:", "");
                      displayCatName = key.startsWith("income:") || key.startsWith("expense:")
                        ? key.substring(key.indexOf(":") + 1).split("|")[0]
                        : key.split("|")[0];
                    }

                    return (
                      <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/20 transition-colors">
                        {/* Date Cell */}
                        <td className="p-2 min-w-[140px]">
                          <CustomDatePicker
                            compact={true}
                            value={row.date ? new Date(row.date).toISOString().split("T")[0] : ""}
                            onChange={(dateStr) => updatePreviewRow(i, "date", dateStr)}
                            className="bg-transparent border-0"
                          />
                        </td>

                        {/* Type Cell */}
                        <td className="p-2 min-w-[110px]">
                          <CustomSelect
                            compact={true}
                            value={row.type}
                            onChange={(val) => updatePreviewRow(i, "type", val as "income" | "expense" | "transfer")}
                            options={[
                              { value: "expense", label: "Expense" },
                              { value: "income", label: "Income" },
                              { value: "transfer", label: "Transfer" },
                            ]}
                          />
                        </td>

                        {/* Wallet Cell */}
                        <td className="p-2 min-w-[170px]" colSpan={row.type === "transfer" ? 3 : 1}>
                          {row.type === "transfer" ? (
                            <div className="flex items-center gap-4 w-full">
                              <div className="flex items-center gap-1.5 flex-1">
                                <span className="text-[10px] font-bold text-slate-400">From:</span>
                                <CustomSelect
                                  compact={true}
                                  value={row.fromWalletId || ""}
                                  onChange={(val) => updatePreviewRow(i, "fromWalletId", val)}
                                  onAddNew={() => {
                                    setAddingRowIndex(i);
                                    setShowAddWallet(true);
                                  }}
                                  options={[
                                    ...wallets.map((w) => ({ value: w.id, label: w.name })),
                                    ...(row.fromWalletId?.startsWith("NEW:") ? [{ value: row.fromWalletId, label: row.fromWalletId.replace("NEW:", "") }] : []),
                                  ]}
                                />
                              </div>
                              <div className="flex items-center gap-1.5 flex-1">
                                <span className="text-[10px] font-bold text-slate-400">To:</span>
                                <CustomSelect
                                  compact={true}
                                  value={row.toWalletId || ""}
                                  onChange={(val) => updatePreviewRow(i, "toWalletId", val)}
                                  onAddNew={() => {
                                    setAddingRowIndex(i);
                                    setShowAddWallet(true);
                                  }}
                                  options={[
                                    ...wallets.map((w) => ({ value: w.id, label: w.name })),
                                    ...(row.toWalletId?.startsWith("NEW:") ? [{ value: row.toWalletId, label: row.toWalletId.replace("NEW:", "") }] : []),
                                  ]}
                                />
                              </div>
                            </div>
                          ) : (
                            <CustomSelect
                              compact={true}
                              value={row.type === "income" ? (row.toWalletId || "") : (row.fromWalletId || "")}
                              onChange={(val) => {
                                if (row.type === "income") {
                                  updatePreviewRow(i, "toWalletId", val);
                                } else {
                                  updatePreviewRow(i, "fromWalletId", val);
                                }
                              }}
                              onAddNew={() => {
                                setAddingRowIndex(i);
                                setShowAddWallet(true);
                              }}
                              options={[
                                ...wallets.map((w) => ({ value: w.id, label: w.name })),
                                ...(row.type === "income" && row.toWalletId?.startsWith("NEW:") ? [{ value: row.toWalletId, label: row.toWalletId.replace("NEW:", "") }] : []),
                                ...(row.type !== "income" && row.fromWalletId?.startsWith("NEW:") ? [{ value: row.fromWalletId, label: row.fromWalletId.replace("NEW:", "") }] : []),
                              ]}
                            />
                          )}
                        </td>

                        {/* Category Cell */}
                        {row.type !== "transfer" && (
                          <td className="p-2 min-w-[140px]">
                            <CustomSelect
                              compact={true}
                              value={row.categoryId}
                              onChange={(val) => updatePreviewRow(i, "categoryId", val)}
                              onAddNew={() => {
                                setAddingRowIndex(i);
                                setShowAddCategory(true);
                              }}
                              options={[
                                ...categories
                                  .filter((c) => c.type === row.type)
                                  .map((c) => ({ value: c.id, label: c.name })),
                                ...(row.categoryId?.startsWith("NEW_CAT:")
                                  ? [{ value: row.categoryId, label: displayCatName }]
                                  : []),
                              ]}
                            />
                          </td>
                        )}

                        {/* Subcategory Cell */}
                        {row.type !== "transfer" && (
                          <td className="p-2 min-w-[140px]">
                            <CustomSelect
                              compact={true}
                              value={row.subCategoryId || ""}
                              onChange={(val) => updatePreviewRow(i, "subCategoryId", val || undefined)}
                              onAddNew={matchedCat ? () => {
                                setAddingRowIndex(i);
                                setShowAddSubCategory(true);
                              } : undefined}
                              options={[
                                { value: "", label: "No Subcategory" },
                                ...subCats.map((sc) => ({ value: sc.id, label: sc.name })),
                              ]}
                              placeholder="No Subcategory"
                            />
                          </td>
                        )}

                        {/* Note Cell */}
                        <td className="p-2 min-w-[160px]">
                          <input
                            type="text"
                            value={row.note || ""}
                            onChange={(e) => updatePreviewRow(i, "note", e.target.value)}
                            placeholder="Add description..."
                            className="w-full bg-transparent border-0 focus:ring-1 focus:ring-brand-500 rounded-lg p-1 text-slate-800 dark:text-zinc-200 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none"
                          />
                        </td>

                        {/* Amount Cell */}
                        <td className="p-2 min-w-[100px] text-right">
                          <input
                            type="number"
                            step="any"
                            value={row.amount}
                            onChange={(e) => updatePreviewRow(i, "amount", parseFloat(e.target.value) || 0)}
                            className={cn(
                              "w-full bg-transparent border-0 focus:ring-1 focus:ring-brand-500 rounded-lg p-1 text-right font-semibold focus:bg-white dark:focus:bg-zinc-800 focus:outline-none",
                              row.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600"
                            )}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex gap-3 mt-4">
              <button
                onClick={resetWizard}
                className="flex-1 py-4 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 rounded-2xl text-sm font-bold hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all hover:scale-[1.01] active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={confirmImport}
                className="flex-[2] py-4 bg-brand-600 text-white rounded-2xl text-sm font-bold hover:bg-brand-700 flex items-center justify-center gap-1.5 hover:scale-[1.01] active:scale-95 transition-all"
              >
                <Check size={16} />{" "}
                {targetWalletId !== "all" && wallets.find((w) => w.id === targetWalletId)
                  ? (t as any)("wallets.importIntoWallet", { name: wallets.find((w) => w.id === targetWalletId)?.name })
                  : (t as any)("wallets.confirmImport")}
              </button>
            </div>
          </div>
        )}

        {/* Creation Modals */}
        <AnimatePresence>
          {showAddCategory && addingRowIndex !== null && (
            <CategoryModal
              onClose={() => {
                setShowAddCategory(false);
                setAddingRowIndex(null);
              }}
              initialType={previewData[addingRowIndex]?.type || "expense"}
            />
          )}
          {showAddSubCategory && addingRowIndex !== null && (() => {
            const row = previewData[addingRowIndex];
            const cat = categories.find((c) => c.id === row?.categoryId);
            return cat ? (
              <SubCategoryModal
                onClose={() => {
                  setShowAddSubCategory(false);
                  setAddingRowIndex(null);
                }}
                category={cat}
              />
            ) : null;
          })()}
          {showAddWallet && (
            <WalletModal
              onClose={() => {
                setShowAddWallet(false);
                setAddingRowIndex(null);
              }}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  // Render inline card or overlay modal wrapper
  if (isInline) {
    return mainWizardContent;
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 overflow-hidden">
      {/* Semi-transparent backdrop overlay to block mouse clicks behind it */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm z-0" onClick={step > 1 ? resetWizard : onClose} />

      <motion.div
        initial={{ y: "100%", scale: 0.95 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: "100%", scale: 0.95 }}
        transition={{ type: "spring", damping: 28, stiffness: 200 }}
        className="w-full max-w-6xl h-[85vh] bg-white dark:bg-zinc-900 rounded-3xl flex flex-col shadow-2xl relative z-10 overflow-hidden"
      >
        {mainWizardContent}
      </motion.div>
    </div>,
    document.body
  );
};

export default ImportWizard;
