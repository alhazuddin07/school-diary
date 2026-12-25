"use client";

import { useEffect, useState } from "react";
import {
    CalendarClock,
    Clock,
    MapPin,
    Pencil,
    Plus,
    Trash2,
} from "lucide-react";

import {
    deleteTimetableEntry,
    fetchTimetableFormOptions,
    fetchTimetableList,
} from "@/lib/timetable-api";
import {
    DAYS_OF_WEEK,
    DAY_LABELS,
    type DayOfWeek,
    type TimetableEntryItem,
    type TimetableFormOptions,
} from "@/types/timetable";
import type { UserRole } from "@/types/dashboard";
import TimetableFormModal from "./timetable-form-modal";

interface TimetableWorkspaceProps {
    userRole: UserRole;
}

export default function TimetableWorkspace({
    userRole,
}: TimetableWorkspaceProps) {
    const isAdmin = userRole === "admin";
    const isParent = userRole === "parent";

    const [entries, setEntries] = useState<TimetableEntryItem[]>([]);
    const [options, setOptions] = useState<TimetableFormOptions>({
        classes: [],
        sections: [],
        subjects: [],
        teachers: [],
        assignments: [],
        children: [],
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    const [classFilter, setClassFilter] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");
    const [studentFilter, setStudentFilter] = useState("");
    const [dayFilter, setDayFilter] = useState<"all" | DayOfWeek>("all");
    const [refreshTick, setRefreshTick] = useState(0);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingEntry, setEditingEntry] = useState<TimetableEntryItem | null>(
        null
    );

    useEffect(() => {
        if (!isAdmin && !isParent) return;
        fetchTimetableFormOptions()
            .then(setOptions)
            .catch(() => {
                // Non-blocking
            });
    }, [isAdmin, isParent]);

    useEffect(() => {
        let isCancelled = false;

        fetchTimetableList({
            classId: isAdmin && classFilter ? classFilter : undefined,
            sectionId: isAdmin && sectionFilter ? sectionFilter : undefined,
            studentId: isParent && studentFilter ? studentFilter : undefined,
            dayOfWeek: dayFilter,
        })
            .then((data) => {
                if (!isCancelled) {
                    setEntries(data);
                    setError(null);
                }
            })
            .catch((err) => {
                if (!isCancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load timetable."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) setIsLoading(false);
            });

        return () => {
            isCancelled = true;
        };
    }, [
        isAdmin,
        isParent,
        classFilter,
        sectionFilter,
        studentFilter,
        dayFilter,
        refreshTick,
    ]);

    const handleSuccess = (message: string) => {
        setFeedback(message);
        setIsLoading(true);
        setRefreshTick((t) => t + 1);
    };

    const handleDelete = async (entry: TimetableEntryItem) => {
        try {
            await deleteTimetableEntry(entry.id);
            handleSuccess("Timetable period removed.");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to delete timetable entry."
            );
        }
    };

    const filterSections = classFilter
        ? options.sections.filter((s) => s.classId === classFilter)
        : options.sections;

    const groupedByDay = DAYS_OF_WEEK.map((day) => ({
        day,
        label: DAY_LABELS[day],
        items: entries.filter((e) => e.dayOfWeek === day),
    })).filter((g) => dayFilter === "all" || g.day === dayFilter);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        {isAdmin
                            ? "Timetable Management"
                            : userRole === "teacher"
                              ? "My Teaching Timetable"
                              : isParent
                                ? "Children's Class Timetable"
                                : "My Weekly Timetable"}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        {isAdmin
                            ? "Manage weekly class routines with automatic teacher and class conflict checks."
                            : "View your weekly schedule organized by day and period."}
                    </p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={() => {
                            setFormMode("create");
                            setEditingEntry(null);
                            setIsFormOpen(true);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                    >
                        <Plus className="h-4 w-4" />
                        Add Period
                    </button>
                )}
            </div>

            {feedback && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    <span>{feedback}</span>
                    <button
                        type="button"
                        onClick={() => setFeedback(null)}
                        className="text-xs font-semibold underline"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Filters */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                        <select
                            aria-label="Filter by day"
                            value={dayFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setDayFilter(
                                    e.target.value as "all" | DayOfWeek
                                );
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Days</option>
                            {DAYS_OF_WEEK.map((d) => (
                                <option key={d} value={d}>
                                    {DAY_LABELS[d]}
                                </option>
                            ))}
                        </select>
                    </div>

                    {isAdmin && (
                        <>
                            <div>
                                <select
                                    aria-label="Filter by class"
                                    value={classFilter}
                                    onChange={(e) => {
                                        setIsLoading(true);
                                        setClassFilter(e.target.value);
                                        setSectionFilter("");
                                    }}
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="">All Classes</option>
                                    {options.classes.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <select
                                    aria-label="Filter by section"
                                    value={sectionFilter}
                                    onChange={(e) => {
                                        setIsLoading(true);
                                        setSectionFilter(e.target.value);
                                    }}
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="">All Sections</option>
                                    {filterSections.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </>
                    )}

                    {isParent && options.children.length > 0 && (
                        <div>
                            <select
                                aria-label="Filter by child"
                                value={studentFilter}
                                onChange={(e) => {
                                    setIsLoading(true);
                                    setStudentFilter(e.target.value);
                                }}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="">All Linked Children</option>
                                {options.children.map((c) => (
                                    <option
                                        key={c.studentId}
                                        value={c.studentId}
                                    >
                                        {c.name} ({c.className} -{" "}
                                        {c.sectionName})
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
            </div>

            {isLoading ? (
                <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
                    Loading timetable...
                </div>
            ) : entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                    <CalendarClock className="h-10 w-10 text-gray-300" />
                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                        No timetable periods scheduled
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-gray-500">
                        No weekly schedule entries match your current selection.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {groupedByDay
                        .filter((g) => g.items.length > 0)
                        .map((group) => (
                            <section
                                key={group.day}
                                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                            >
                                <h3 className="border-b border-gray-100 pb-3 text-base font-bold text-gray-900">
                                    {group.label}
                                </h3>
                                <div className="mt-3 divide-y divide-gray-100">
                                    {group.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                                        <Clock className="h-3 w-3" />
                                                        {item.startTime} –{" "}
                                                        {item.endTime}
                                                    </span>
                                                    <span className="font-semibold text-gray-900">
                                                        {item.subjectName}
                                                        {item.subjectCode
                                                            ? ` (${item.subjectCode})`
                                                            : ""}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-500">
                                                    {item.className}
                                                    {item.sectionName
                                                        ? ` - ${item.sectionName}`
                                                        : ""}
                                                    {item.teacherName
                                                        ? ` • Teacher: ${item.teacherName}`
                                                        : ""}
                                                    {item.room && (
                                                        <span className="ml-2 inline-flex items-center gap-1">
                                                            <MapPin className="h-3 w-3" />
                                                            {item.room}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>

                                            {isAdmin && (
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setFormMode("edit");
                                                            setEditingEntry(
                                                                item
                                                            );
                                                            setIsFormOpen(true);
                                                        }}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            void handleDelete(
                                                                item
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                        Delete
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </section>
                        ))}
                </div>
            )}

            <TimetableFormModal
                isOpen={isFormOpen}
                mode={formMode}
                entry={editingEntry}
                options={options}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleSuccess}
            />
        </div>
    );
}
