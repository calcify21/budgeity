import React, { useState, useEffect, useRef } from "react";
import { X, Plus, Trash2, AlertCircle, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Category, SubCategory } from "../types";
import { cn, getCategoryIcon, ICON_MAP, generateId } from "../utils";
import { useData } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import { COLORS } from "../constants";
import IconPicker from "./IconPicker";
import { useScrollToError } from "../hooks/useScrollToError";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";

const MotionDiv = motion.div as any;

interface Props {
  onClose: () => void;
  categoryToEdit?: Category;
  initialType?: "income" | "expense";
}

const CategoryModal: React.FC<Props> = ({
  onClose,
  categoryToEdit,
  initialType = "expense",
}) => {
  const { addCategory, updateCategory } = useData();
  const { t } = useTranslation();

  // Wizard state
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(0);

  const [name, setName] = useState("");
  const [type, setType] = useState<"income" | "expense" | "transfer">(
    initialType,
  );
  const [color, setColor] = useState(COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState("Circle");
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [newSubCatName, setNewSubCatName] = useState("");

  useEffect(() => {
    setStep(1);
    setDirection(0);
    if (categoryToEdit) {
      setName(categoryToEdit.name);
      setType(categoryToEdit.type);
      setColor(categoryToEdit.color);
      setSelectedIcon(categoryToEdit.icon);
      setSubCategories(categoryToEdit.subCategories || []);
    }
  }, [categoryToEdit]);

  const { success, error: toastError } = useToast();
  const [error, setError] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  useScrollToError(error, scrollRef);
  useEscapeKey(true, onClose);

  const handleNext = () => {
    setError("");
    if (!name.trim()) {
      setError(t("categoryModal.errNoName"));
      return;
    }
    setDirection(1);
    setStep(2);
  };

  const handleBack = () => {
    setError("");
    setDirection(-1);
    setStep(1);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");

    if (step === 1) {
      handleNext();
      return;
    }

    if (!name.trim()) {
      setError(t("categoryModal.errNoName"));
      return;
    }

    try {
      if (categoryToEdit) {
        updateCategory({
          ...categoryToEdit,
          name,
          type,
          color,
          icon: selectedIcon,
          subCategories,
        });
        success(t("categoryModal.categoryUpdated"));
      } else {
        addCategory({
          id: generateId(),
          name,
          type,
          color,
          icon: selectedIcon,
          subCategories,
        });
        success(t("categoryModal.categoryCreated"));
      }
      onClose();
    } catch (err: any) {
      toastError(err.message || t("categoryModal.errSave"));
    }
  };

  const handleAddSubCat = () => {
    if (!newSubCatName.trim()) return;
    setSubCategories([
      ...subCategories,
      { id: generateId(), name: newSubCatName.trim() },
    ]);
    setNewSubCatName("");
  };

  const handleDeleteSubCat = (id: string) => {
    setSubCategories(subCategories.filter((sc) => sc.id !== id));
  };

  const IconComponent = getCategoryIcon(selectedIcon);

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            {/* Name */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                {t("categoryModal.categoryName")}
              </label>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                placeholder={t("categoryModal.categoryNamePlaceholder")}
                className={cn(
                  "w-full p-4 bg-slate-50 dark:bg-zinc-800 border rounded-2xl outline-none font-medium text-slate-900 dark:text-white transition-all",
                  error && !name
                    ? "border-rose-300 dark:border-rose-900 focus:ring-rose-500"
                    : "border-slate-200 dark:border-zinc-700 focus:ring-2 focus:ring-brand-500",
                )}
                autoFocus
              />
            </div>

            {/* Type */}
            {!categoryToEdit && (
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {t("categoryModal.typeLabel")}
                </label>
                <div className="flex bg-slate-100 dark:bg-zinc-800 p-1.5 rounded-2xl">
                  {(["expense", "income"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={cn(
                        "flex-1 py-2.5 rounded-xl text-sm font-bold transition-all capitalize",
                        type === t
                          ? "bg-white dark:bg-zinc-700 shadow-sm text-slate-900 dark:text-white"
                          : "text-slate-500 dark:text-slate-400",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sub Categories */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                {t("categoryModal.subCategories")}
              </label>
              <div className="bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3">
                <div className="flex gap-2">
                  <input
                    value={newSubCatName}
                    onChange={(e) => setNewSubCatName(e.target.value)}
                    placeholder={t("categoryModal.addSubPlaceholder")}
                    className="flex-1 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 dark:text-white"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddSubCat();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddSubCat}
                    className="p-2 bg-brand-500 text-white rounded-xl hover:bg-brand-600 transition-colors"
                  >
                    <Plus size={20} />
                  </button>
                </div>

                {subCategories.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {subCategories.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center gap-1 pl-3 pr-1 py-1 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-sm text-slate-800 dark:text-zinc-200 group"
                      >
                        <span>{sub.name}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubCat(sub.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 rounded-md transition-colors"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            {/* Colors */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                {t("categoryModal.colorLabel")}
              </label>
              <div className="grid grid-cols-6 gap-3">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={cn(
                      "w-full aspect-square rounded-full transition-transform hover:scale-110",
                      color === c
                        ? "ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-zinc-900 scale-110"
                        : "",
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* Icons */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                {t("categoryModal.iconLabel")}
              </label>
              <IconPicker
                selectedIcon={selectedIcon}
                onSelect={setSelectedIcon}
              />
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[55] overflow-y-auto">
      <div className="flex min-h-full items-end justify-center p-0 sm:items-center sm:p-4">
        <MotionDiv
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-md"
          onClick={onClose}
        />

        <MotionDiv
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className="relative scale-100 sm:rounded-3xl rounded-t-[2.5rem] bg-white dark:bg-zinc-900 text-left shadow-2xl sm:w-full sm:max-w-md w-full border border-slate-100 dark:border-zinc-800 flex flex-col max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/80 dark:bg-zinc-800/50 backdrop-blur-sm z-10 shrink-0">
            <div className="flex items-center gap-3">
              {step > 1 && (
                <button
                  onClick={handleBack}
                  className="p-2 -ml-2 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded-full transition-colors text-slate-600 dark:text-zinc-300"
                >
                  <ArrowLeft size={20} />
                </button>
              )}
              <div>
                <h2 className="text-lg font-bold leading-tight">
                  {categoryToEdit
                    ? t("categoryModal.editCategory")
                    : t("categoryModal.newCategory")}
                </h2>
                <div className="flex gap-1 mt-1">
                  {[1, 2].map((s) => (
                    <div
                      key={s}
                      className={cn(
                        "h-1 rounded-full transition-all duration-300",
                        step === s
                          ? "w-6 bg-brand-500"
                          : s < step
                          ? "w-3 bg-brand-500/50"
                          : "w-3 bg-slate-200 dark:bg-zinc-800"
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div
            ref={scrollRef}
            className="p-6 overflow-y-auto custom-scrollbar flex-1"
          >
            {/* Preview */}
            <div className="flex justify-center mb-4">
              <div className="flex flex-col items-center gap-3">
                <div
                  className="w-20 h-20 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-slate-200 dark:shadow-none transition-all duration-300"
                  style={{ backgroundColor: color }}
                >
                  <IconComponent size={40} />
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-sm font-medium rounded-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2 mb-6">
                <AlertCircle size={18} /> {error}
              </div>
            )}

            <form
              id="cat-form"
              onSubmit={handleSubmit}
              className="space-y-6 pb-6 pt-2 h-full"
            >
              <AnimatePresence mode="wait" custom={direction}>
                <MotionDiv
                  key={step}
                  custom={direction}
                  initial={{ x: direction * 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: direction * -20, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="h-full"
                >
                  {renderStepContent()}
                </MotionDiv>
              </AnimatePresence>
            </form>
          </div>

          {/* Footer */}
          <div className="p-5 border-t border-slate-100 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 shrink-0 flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-4 bg-white dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-200 dark:border-zinc-700 rounded-2xl font-bold hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors"
            >
              {t("common.cancel")}
            </button>
            {step < 2 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex-[2] py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold shadow-xl shadow-brand-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                {t("transactionModal.next")} <ArrowRight size={20} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="flex-[2] py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold shadow-xl shadow-brand-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <Check size={20} />
                {categoryToEdit
                  ? t("categoryModal.saveChanges")
                  : t("categoryModal.createCategory")}
              </button>
            )}
          </div>
        </MotionDiv>
      </div>
    </div>
  );
};

export default CategoryModal;
