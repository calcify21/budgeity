import React from "react";
import { Check, Plus, Wallet as DefaultWalletIcon } from "lucide-react";
import { cn, getCategoryIcon } from "../utils";

export interface RadioOption {
  value: string;
  label: string;
  subLabel?: string;
  color?: string;
  icon?: any;
  isHeader?: boolean;
}

interface CustomRadioGroupProps {
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  excludeValue?: string;
  onAddNew?: () => void;
  addNewLabel?: string;
  className?: string;
}

export const CustomRadioGroup: React.FC<CustomRadioGroupProps> = ({
  options,
  value,
  onChange,
  excludeValue,
  onAddNew,
  addNewLabel,
  className,
}) => {
  return (
    <div className={cn("space-y-2", className)}>
      {options
        .filter((opt) => !opt.isHeader && opt.value !== excludeValue)
        .map((opt) => {
          const isSelected = value === opt.value;
          const IconComp =
            typeof opt.icon === "string"
              ? getCategoryIcon(opt.icon)
              : opt.icon || DefaultWalletIcon;

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={cn(
                "w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left group",
                isSelected
                  ? "bg-brand-50/80 dark:bg-brand-900/20 border-brand-500 text-slate-900 dark:text-white shadow-sm"
                  : "bg-slate-50/60 dark:bg-zinc-800/40 border-slate-200/80 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-slate-200"
              )}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm font-bold"
                  style={{ backgroundColor: opt.color || "#6366f1" }}
                >
                  <IconComp size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{opt.label}</div>
                  {opt.subLabel && (
                    <div className="text-xs font-semibold text-slate-400 dark:text-slate-400">
                      {opt.subLabel}
                    </div>
                  )}
                </div>
              </div>

              {/* Radio indicator */}
              <div
                className={cn(
                  "w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ml-3",
                  isSelected
                    ? "border-brand-500 bg-brand-500 text-white shadow-sm"
                    : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 group-hover:border-slate-400"
                )}
              >
                {isSelected && <Check size={14} strokeWidth={3} />}
              </div>
            </button>
          );
        })}

      {onAddNew && (
        <button
          type="button"
          onClick={() => onAddNew()}
          className="w-full flex items-center justify-center gap-2 p-3.5 rounded-2xl border border-dashed border-slate-300 dark:border-zinc-700 text-slate-500 hover:text-brand-600 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-zinc-800/50 text-xs font-bold transition-all mt-3"
        >
          <Plus size={16} />
          {addNewLabel || "Add New"}
        </button>
      )}
    </div>
  );
};

export default CustomRadioGroup;
