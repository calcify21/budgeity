import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "../utils";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { useClickOutside } from "../hooks/useClickOutside";

interface Props {
  value: string; // ISO date string YYYY-MM-DD
  onChange: (date: string) => void;
  label?: string;
  className?: string;
  maxDate?: string;
  minDate?: string;
  mode?: "date" | "month" | "year";
  compact?: boolean;
}

const DAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const CustomDatePicker: React.FC<Props> = ({
  value,
  onChange,
  label,
  className,
  maxDate,
  minDate,
  mode = "date",
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"days" | "months" | "years">("days");
  const containerRef = useRef<HTMLDivElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  // Parse initial value or default to today
  const initialDate = value ? new Date(value) : new Date();
  const [viewDate, setViewDate] = useState(initialDate);

  // Reset view when opening
  useEffect(() => {
    if (isOpen) {
      setViewDate(value ? new Date(value) : new Date());
      setViewMode(
        mode === "year" ? "years" : mode === "month" ? "months" : "days",
      );
      updatePosition();
    }
  }, [isOpen, value, mode]);

  const updatePosition = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const calendarWidth = Math.min(320, window.innerWidth - 32);
      const calendarHeight = 400; // Estimated max height
      const padding = 16;
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;

      let left = rect.left;
      if (left + calendarWidth > windowWidth - padding) {
        left = windowWidth - padding - calendarWidth;
      }
      if (left < padding) left = padding;

      let top = rect.bottom + 8;
      if (top + calendarHeight > windowHeight - padding) {
        if (rect.top > calendarHeight + 8 + padding) {
          top = rect.top - calendarHeight - 8;
        } else {
          top = Math.max(padding, windowHeight - padding - calendarHeight);
        }
      }

      setCoords({ top, left });
    }
  };

  useEffect(() => {
    const handleResize = () => {
      if (isOpen) updatePosition();
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleResize, true);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleResize, true);
    };
  }, [isOpen]);

  // Dismissal logic
  useEscapeKey(isOpen, () => setIsOpen(false));
  useClickOutside([containerRef as any, calendarRef as any], () => setIsOpen(false), isOpen);

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const changeMonth = (delta: number) => {
    const newDate = new Date(viewDate);
    newDate.setMonth(newDate.getMonth() + delta);
    setViewDate(newDate);
  };

  const changeYear = (delta: number) => {
    const newDate = new Date(viewDate);
    newDate.setFullYear(newDate.getFullYear() + delta);
    setViewDate(newDate);
  };

  const handleDayClick = (day: number) => {
    const newDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);

    // Check constraints
    if (maxDate && newDate > new Date(maxDate)) return;
    if (minDate && newDate < new Date(minDate)) return;

    const offset = newDate.getTimezoneOffset();
    const adjustedDate = new Date(newDate.getTime() - offset * 60 * 1000);
    onChange(adjustedDate.toISOString().split("T")[0]);
    setIsOpen(false);
  };

  const handleMonthClick = (monthIdx: number) => {
    const newDate = new Date(viewDate);
    newDate.setMonth(monthIdx);
    setViewDate(newDate);

    if (mode === "month") {
      newDate.setDate(1); // Set to 1st to prevent rollover
      const offset = newDate.getTimezoneOffset();
      const adjustedDate = new Date(newDate.getTime() - offset * 60 * 1000);
      onChange(adjustedDate.toISOString().split("T")[0]);
      setIsOpen(false);
    } else {
      setViewMode("days");
    }
  };

  const handleYearClick = (year: number) => {
    const newDate = new Date(viewDate);
    newDate.setFullYear(year);
    setViewDate(newDate);

    if (mode === "year") {
      newDate.setMonth(0);
      newDate.setDate(1);
      const offset = newDate.getTimezoneOffset();
      const adjustedDate = new Date(newDate.getTime() - offset * 60 * 1000);
      onChange(adjustedDate.toISOString().split("T")[0]);
      setIsOpen(false);
    } else {
      setViewMode(mode === "month" ? "months" : "months");
    }
  };

  const handleTodayClick = () => {
    const today = new Date();
    if (maxDate && today > new Date(maxDate)) return;
    if (minDate && today < new Date(minDate)) return;

    if (mode === "month") today.setDate(1);
    if (mode === "year") {
      today.setMonth(0);
      today.setDate(1);
    }

    const offset = today.getTimezoneOffset();
    const adjustedDate = new Date(today.getTime() - offset * 60 * 1000);
    onChange(adjustedDate.toISOString().split("T")[0]);
    setIsOpen(false);
  };

  const handleShortcutClick = (offsetDays: number) => {
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);

    if (maxDate && target > new Date(maxDate)) return;
    if (minDate && target < new Date(minDate)) return;

    if (mode === "month") target.setDate(1);
    if (mode === "year") {
      target.setMonth(0);
      target.setDate(1);
    }

    const offset = target.getTimezoneOffset();
    const adjustedDate = new Date(target.getTime() - offset * 60 * 1000);
    onChange(adjustedDate.toISOString().split("T")[0]);
    setIsOpen(false);
  };

  const formatDateDisplay = (isoDate: string) => {
    if (!isoDate) return "Select Date";
    const date = new Date(isoDate);

    if (mode === "year") return date.getFullYear().toString();
    if (mode === "month") {
      return date.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      });
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const daysInMonth = getDaysInMonth(viewDate);
  const firstDay = getFirstDayOfMonth(viewDate);
  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  // Generate Year range (e.g., current view - 100 to +20)
  const currentYear = viewDate.getFullYear();
  const years: number[] = [];
  for (let i = currentYear - 50; i <= currentYear + 50; i++) {
    years.push(i);
  }

  const portalRoot = typeof document !== "undefined" ? document.body : null;

  const isDateDisabled = (day: number) => {
    const d = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    if (maxDate && d > new Date(maxDate)) return true;
    if (minDate && d < new Date(minDate)) return true;
    return false;
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      {label && mode === "date" && (
        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
          <CalendarIcon size={12} /> {label}
        </label>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-full bg-white dark:bg-zinc-900 border font-semibold transition-all flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-brand-500/20",
          compact ? "px-2.5 py-1.5 text-xs rounded-xl" : "px-4 py-3 text-sm rounded-2xl",
          isOpen
            ? "border-brand-500 ring-2 ring-brand-500/20 bg-white dark:bg-zinc-900"
            : "border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700",
          className,
        )}
      >
        <CalendarIcon size={compact ? 12 : 16} className="text-brand-500 dark:text-brand-400 shrink-0" />
        <span
          className={cn(
            "flex-1 text-left truncate",
            compact ? "text-xs" : (mode === "date" ? "text-sm" : "text-xs"),
            value
              ? "text-slate-800 dark:text-zinc-100 font-bold"
              : "text-slate-400 dark:text-zinc-500 font-medium",
          )}
        >
          {formatDateDisplay(value)}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={cn(
            "text-slate-400 dark:text-zinc-500 transition-transform duration-200 shrink-0",
            compact ? "w-3 h-3" : "w-4 h-4",
            isOpen && "rotate-180 text-brand-500 dark:text-brand-400"
          )}
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {portalRoot &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                key="datepicker-dropdown"
                ref={calendarRef}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                style={{ top: coords.top, left: coords.left }}
                className="fixed z-[9999] p-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-3xl shadow-xl w-[340px] max-w-[calc(100vw-32px)]"
                onMouseDown={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <button
                    type="button"
                    onClick={() => {
                      if (viewMode === "days") changeMonth(-1);
                      else if (viewMode === "months") changeYear(-1);
                    }}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full text-slate-500"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <div className="flex items-center gap-1 font-bold text-slate-900 dark:text-white text-lg">
                    {mode !== "year" && (
                      <button
                        type="button"
                        onClick={() =>
                          setViewMode(
                            viewMode === "months"
                              ? mode === "month"
                                ? "months"
                                : "days"
                              : "months",
                          )
                        }
                        className="px-2 py-1 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                      >
                        {MONTHS[viewDate.getMonth()]}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setViewMode(
                          viewMode === "years"
                            ? mode === "month"
                              ? "months"
                              : mode === "year"
                                ? "years"
                                : "days"
                            : "years",
                        )
                      }
                      className="px-2 py-1 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                    >
                      {viewDate.getFullYear()}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (viewMode === "days") changeMonth(1);
                      else if (viewMode === "months") changeYear(1);
                    }}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full text-slate-500"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>

                <div className="relative overflow-hidden min-h-[240px]">
                  <AnimatePresence mode="wait">
                    {viewMode === "days" && (
                      <motion.div
                        key="days-view"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                      >
                        <div className="grid grid-cols-7 mb-2">
                          {DAYS.map((d, i) => (
                            <div
                              key={i}
                              className="text-center text-xs font-bold text-slate-400 uppercase"
                            >
                              {d}
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                          {days.map((day, idx) => {
                            if (day === null)
                              return <div key={`empty-${idx}`} />;
                            const isSelected =
                              value &&
                              new Date(value).getDate() === day &&
                              new Date(value).getMonth() ===
                                viewDate.getMonth() &&
                              new Date(value).getFullYear() ===
                                viewDate.getFullYear();
                            const isToday =
                              new Date().getDate() === day &&
                              new Date().getMonth() === viewDate.getMonth() &&
                              new Date().getFullYear() ===
                                viewDate.getFullYear();
                            const disabled = isDateDisabled(day);

                            return (
                              <button
                                key={day}
                                type="button"
                                disabled={disabled}
                                onClick={() => handleDayClick(day)}
                                className={cn(
                                  "h-10 w-10 rounded-full flex items-center justify-center text-sm font-medium transition-colors",
                                  isSelected
                                    ? "bg-brand-500 text-white shadow-md shadow-brand-500/20"
                                    : isToday
                                      ? "bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400"
                                      : "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-slate-300",
                                  disabled && "opacity-20 cursor-not-allowed",
                                )}
                              >
                                {day}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}

                    {viewMode === "months" && (
                      <motion.div
                        key="months-view"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="grid grid-cols-3 gap-2 py-2"
                      >
                        {MONTHS.map((m, idx) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => handleMonthClick(idx)}
                            className={cn(
                              "py-3 px-2 rounded-xl text-sm font-bold transition-all",
                              viewDate.getMonth() === idx
                                ? "bg-brand-500 text-white shadow-lg"
                                : "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-slate-400",
                            )}
                          >
                            {m.slice(0, 3)}
                          </button>
                        ))}
                      </motion.div>
                    )}

                    {viewMode === "years" && (
                      <motion.div
                        key="years-view"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="grid grid-cols-4 gap-2 max-h-[240px] overflow-y-auto custom-scrollbar pr-1"
                      >
                        {years.map((y) => (
                          <button
                            key={y}
                            type="button"
                            onClick={() => handleYearClick(y)}
                            className={cn(
                              "py-3 rounded-xl text-sm font-bold transition-all",
                              viewDate.getFullYear() === y
                                ? "bg-brand-500 text-white shadow-lg"
                                : "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-slate-400",
                            )}
                          >
                            {y}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Footer */}
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-zinc-800 flex justify-center items-center gap-3">
                  {mode === "date" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleShortcutClick(0)}
                        className="text-sm font-bold text-brand-600 dark:text-brand-400 hover:underline"
                      >
                        Today
                      </button>
                      <span className="text-slate-200 dark:text-zinc-800 text-xs">|</span>
                      <button
                        type="button"
                        onClick={() => handleShortcutClick(-1)}
                        className="text-sm font-bold text-slate-500 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-300 hover:underline"
                      >
                        Yesterday
                      </button>
                      {(!maxDate || new Date(new Date().setDate(new Date().getDate() + 1)) <= new Date(maxDate)) && (
                        <>
                          <span className="text-slate-200 dark:text-zinc-800 text-xs">|</span>
                          <button
                            type="button"
                            onClick={() => handleShortcutClick(1)}
                            className="text-sm font-bold text-slate-500 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-300 hover:underline"
                          >
                            Tomorrow
                          </button>
                        </>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={handleTodayClick}
                      className="text-sm font-bold text-brand-600 dark:text-brand-400 hover:underline"
                    >
                      {mode === "month" ? "This Month" : "This Year"}
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          portalRoot,
        )}
    </div>
  );
};

export default CustomDatePicker;
