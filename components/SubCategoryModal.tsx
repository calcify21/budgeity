import React, { useState, useEffect, useRef } from "react";
import { X, Plus, Trash2, Pencil, Check, AlertCircle } from "lucide-react";
import { Category, SubCategory } from "../types";
import { cn, getCategoryIcon, generateId } from "../utils";
import { useData } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import { useScrollToError } from "../hooks/useScrollToError";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ConfirmModal } from "./ConfirmModal";

const MotionDiv = motion.div as any;

interface Props {
  onClose: () => void;
  category: Category;
}

const SubCategoryModal: React.FC<Props> = ({ onClose, category }) => {
  const { updateCategory } = useData();
  const { t } = useTranslation();
  const { success, error: toastError } = useToast();

  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [newSubCatName, setNewSubCatName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [error, setError] = useState("");
  const [subToDelete, setSubToDelete] = useState<SubCategory | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  useScrollToError(error, scrollRef);
  useEscapeKey(true, onClose);

  useEffect(() => {
    if (category) {
      setSubCategories(category.subCategories || []);
    }
  }, [category]);

  const handleAddSubCat = () => {
    setError("");
    const trimmed = newSubCatName.trim();
    if (!trimmed) return;

    // Check duplicates
    if (
      subCategories.some(
        (sc) => sc.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setError(t("subCategoryModal.errDuplicate"));
      return;
    }

    setSubCategories([
      ...subCategories,
      { id: generateId(), name: trimmed },
    ]);
    setNewSubCatName("");
  };

  const handleDeleteSubCat = (id: string) => {
    setError("");
    setSubCategories(subCategories.filter((sc) => sc.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setEditingName("");
    }
    setSubToDelete(null);
  };

  const startEditing = (sub: SubCategory) => {
    setError("");
    setEditingId(sub.id);
    setEditingName(sub.name);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingName("");
  };

  const saveInlineEdit = (id: string) => {
    setError("");
    const trimmed = editingName.trim();
    if (!trimmed) return;

    // Check duplicates (excluding current editing one)
    if (
      subCategories.some(
        (sc) => sc.id !== id && sc.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setError(t("subCategoryModal.errDuplicate"));
      return;
    }

    setSubCategories(
      subCategories.map((sc) => (sc.id === id ? { ...sc, name: trimmed } : sc))
    );
    setEditingId(null);
    setEditingName("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      updateCategory({
        ...category,
        subCategories,
      });
      success(t("subCategoryModal.subCategoriesUpdated"));
      onClose();
    } catch (err: any) {
      toastError(err.message || t("categoryModal.errSave"));
    }
  };

  const IconComponent = getCategoryIcon(category.icon);

  return (
    <>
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
            <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/80 dark:bg-zinc-800/50 backdrop-blur-sm z-10 shrink-0">
              <div className="flex items-center gap-3 text-left">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-md"
                  style={{ backgroundColor: category.color }}
                >
                  <IconComponent size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                    {t("subCategoryModal.title")}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {category.name}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded-full transition-colors text-slate-500 dark:text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            <div
              ref={scrollRef}
              className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6"
            >
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-sm font-medium rounded-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
                  <AlertCircle size={18} /> {error}
                </div>
              )}

              {/* Add Sub Category Form */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {t("categoryModal.subCategories")}
                </label>
                <div className="flex gap-2">
                  <input
                    value={newSubCatName}
                    onChange={(e) => {
                      setNewSubCatName(e.target.value);
                      setError("");
                    }}
                    placeholder={t("subCategoryModal.addSubPlaceholder")}
                    className="flex-1 px-4 py-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl text-sm focus:ring-2 focus:ring-brand-500 outline-none font-medium dark:text-white"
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
                    className="p-3 bg-brand-500 text-white rounded-2xl hover:bg-brand-600 transition-colors shadow-lg shadow-brand-500/20"
                  >
                    <Plus size={20} />
                  </button>
                </div>
              </div>

              {/* List of Subcategories */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {t("common.active_items", "Active Items")}
                </span>
                {subCategories.length === 0 ? (
                  <div className="text-center py-8 text-sm text-slate-400 dark:text-zinc-500 italic">
                    {t("subCategoryModal.noSubCategories")}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
                    {subCategories.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between p-3.5 bg-slate-50/70 dark:bg-zinc-800/40 hover:bg-slate-100/70 dark:hover:bg-zinc-800/80 rounded-2xl border border-slate-100 dark:border-zinc-800/60 transition-colors group"
                      >
                        {editingId === sub.id ? (
                          <div className="flex items-center gap-2 flex-1">
                            <input
                              value={editingName}
                              onChange={(e) => {
                                setNewSubCatName(""); // prevent conflict
                                setEditingName(e.target.value);
                                setError("");
                              }}
                              className="flex-1 px-3 py-1.5 bg-white dark:bg-zinc-900 border border-brand-300 dark:border-brand-900 rounded-xl text-sm focus:outline-none dark:text-white font-medium"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  saveInlineEdit(sub.id);
                                } else if (e.key === "Escape") {
                                  cancelEditing();
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => saveInlineEdit(sub.id)}
                              className="p-1.5 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors shrink-0"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditing}
                              className="p-1.5 bg-slate-200 dark:bg-zinc-700 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-300 transition-colors shrink-0"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-3">
                              <div
                                className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                                style={{ backgroundColor: category.color }}
                              />
                              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 pr-2">
                                {sub.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEditing(sub)}
                                className="p-2 text-slate-400 dark:text-slate-500 hover:text-brand-500 dark:hover:text-brand-400 hover:bg-white dark:hover:bg-zinc-800 rounded-xl transition-all border border-slate-200/50 dark:border-zinc-700/50 shadow-sm shrink-0"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSubToDelete(sub)}
                                className="p-2 text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-white dark:hover:bg-zinc-800 rounded-xl transition-all border border-slate-200/50 dark:border-zinc-700/50 shadow-sm shrink-0"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 shrink-0">
              <button
                onClick={handleSubmit}
                type="button"
                className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-2xl shadow-lg shadow-brand-500/30 transition-all active:scale-[0.98]"
              >
                {t("subCategoryModal.saveChanges")}
              </button>
            </div>
          </MotionDiv>
        </div>
      </div>

      <ConfirmModal
        isOpen={!!subToDelete}
        onClose={() => setSubToDelete(null)}
        onConfirm={() => {
          if (subToDelete) {
            handleDeleteSubCat(subToDelete.id);
          }
        }}
        title={t("categories.deleteCategory", "Delete Item")}
        message={
          <span>
            Are you sure you want to delete the sub-category{" "}
            <strong>{subToDelete?.name}</strong>?
          </span>
        }
        confirmText={t("common.delete", "Delete")}
        isDestructive
      />
    </>
  );
};

export default SubCategoryModal;
