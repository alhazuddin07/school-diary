"use client";

import { useEffect, useState } from "react";
import {
    BookText,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Pencil,
    Plus,
    Search,
    Trash2,
    User,
} from "lucide-react";

import DiaryDeleteDialog from "@/components/daily-diaries/diary-delete-dialog";
import DiaryFormModal from "@/components/daily-diaries/diary-form-modal";
import { authClient } from "@/lib/auth-client";
import {
    fetchDailyDiaries,
    fetchDailyDiaryFormOptions,
} from "@/lib/daily-diaries-api";
import type {
    DailyDiaryFormOptions,
    DailyDiaryItem,
    DailyDiaryPaginationMeta,
    ListDailyDiariesParams,
} from "@/types/daily-diary";
import { isUserRole } from "@/types/dashboard";

const EMPTY_OPTIONS: DailyDiaryFormOptions = {
    classes: [],
    sections: [],
    subjects: [],
    teachers: [],
    assignments: [],
    children: [],
};

export default function DailyDiaryWorkspace() {
    const { data: session } = authClient.useSession();
    const userRole = isUserRole(session?.user.role) ? session.user.role : null;
    const isAdmin = userRole === "admin";
    const canManage = userRole === "admin" || userRole === "teacher";

    const [entries, setEntries] = useState<DailyDiaryItem[]>([]);
    const [pagination, setPagination] = useState<DailyDiaryPaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [options, setOptions] = useState<DailyDiaryFormOptions>(EMPTY_OPTIONS);

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [classFilter, setClassFilter] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");
    const [subjectFilter, setSubjectFilter] = useState("");
    const [teacherFilter, setTeacherFilter] = useState("");
    const [studentFilter, setStudentFilter] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [sortBy, setSortBy] = useState<ListDailyDiariesParams["sortBy"]>("date");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingEntry, setEditingEntry] = useState<DailyDiaryItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<DailyDiaryItem | null>(null);

    useEffect(() => {
        let isCancelled = false;

        fetchDailyDiaryFormOptions()
            .then((data) => {
                if (!isCancelled) {
                    setOptions(data);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load diary options."
                    );
                }
            });

        return () => {
            isCancelled = true;
        };
    }, []);

    useEffect(() => {
        let isCancelled = false;

        fetchDailyDiaries({
            search: appliedSearch || undefined,
            classId: classFilter || undefined,
            sectionId: sectionFilter || undefined,
            subjectId: subjectFilter || undefined,
            teacherId: teacherFilter || undefined,
            studentId: studentFilter || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page,
            limit: 10,
            sortBy,
            sortOrder,
        })
            .then((result) => {
                if (!isCancelled) {
                    setEntries(result.entries);
                    setPagination(result.pagination);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load daily diary entries."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [
        appliedSearch,
        classFilter,
        sectionFilter,
        subjectFilter,
        teacherFilter,
        studentFilter,
        startDate,
        endDate,
        page,
        sortBy,
        sortOrder,
        refreshKey,
    ]);

    const filterSections = classFilter
        ? options.sections.filter((s) => s.classId === classFilter)
        : options.sections;

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setPage(1);
        setAppliedSearch(searchInput.trim());
    };

    const handleOpenCreate = () => {
        setFormMode("create");
        setEditingEntry(null);
        setIsFormOpen(true);
    };

    const handleOpenEdit = (entry: DailyDiaryItem) => {
        setFormMode("edit");
        setEditingEntry(entry);
        setIsFormOpen(true);
    };

    const handleMutationSuccess = (message: string) => {
        setSuccessMessage(message);
        setIsLoading(true);
        setRefreshKey((k) => k + 1);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        Daily Diary
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        {canManage
                            ? "Create and manage daily classroom lessons, classwork, and homework instructions."
                            : "View daily lessons, classwork, and homework instructions."}
                    </p>
                </div>

                {canManage && (
                    <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                        <Plus className="h-4 w-4" />
                        Add Diary Entry
                    </button>
                )}
            </div>

            {successMessage && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    <span>{successMessage}</span>
                    <button
                        type="button"
                        onClick={() => setSuccessMessage(null)}
                        className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {errorMessage && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {errorMessage}
                </div>
            )}

            {/* Search & Filters */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="grid gap-3 md:grid-cols-12">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex gap-2 md:col-span-4"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search title, lesson, classwork..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 py-2 pr-3 pl-9 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>
                        <button
                            type="submit"
                            className="rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800"
                        >
                            Search
                        </button>
                    </form>

                    {userRole === "parent" && options.children.length > 0 && (
                        <div className="md:col-span-3">
                            <select
                                aria-label="Filter by child"
                                value={studentFilter}
                                onChange={(e) => {
                                    setIsLoading(true);
                                    setStudentFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="">All Linked Children</option>
                                {options.children.map((child) => (
                                    <option
                                        key={child.studentId}
                                        value={child.studentId}
                                    >
                                        {child.name} (
                                        {child.className ?? "Class"}
                                        {child.sectionName
                                            ? ` - ${child.sectionName}`
                                            : ""}
                                        )
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {canManage && (
                        <>
                            <div className="md:col-span-2">
                                <select
                                    aria-label="Filter by class"
                                    value={classFilter}
                                    onChange={(e) => {
                                        setIsLoading(true);
                                        setClassFilter(e.target.value);
                                        setSectionFilter("");
                                        setPage(1);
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

                            <div className="md:col-span-2">
                                <select
                                    aria-label="Filter by section"
                                    value={sectionFilter}
                                    onChange={(e) => {
                                        setIsLoading(true);
                                        setSectionFilter(e.target.value);
                                        setPage(1);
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

                            <div className="md:col-span-2">
                                <select
                                    aria-label="Filter by subject"
                                    value={subjectFilter}
                                    onChange={(e) => {
                                        setIsLoading(true);
                                        setSubjectFilter(e.target.value);
                                        setPage(1);
                                    }}
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="">All Subjects</option>
                                    {options.subjects.map((sub) => (
                                        <option key={sub.id} value={sub.id}>
                                            {sub.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {isAdmin && (
                                <div className="md:col-span-2">
                                    <select
                                        aria-label="Filter by teacher"
                                        value={teacherFilter}
                                        onChange={(e) => {
                                            setIsLoading(true);
                                            setTeacherFilter(e.target.value);
                                            setPage(1);
                                        }}
                                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                    >
                                        <option value="">All Teachers</option>
                                        {options.teachers.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                            <Calendar className="h-4 w-4 text-gray-400" />
                            <span>From:</span>
                            <input
                                type="date"
                                aria-label="Start date"
                                value={startDate}
                                onChange={(e) => {
                                    setIsLoading(true);
                                    setStartDate(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-900"
                            />
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                            <span>To:</span>
                            <input
                                type="date"
                                aria-label="End date"
                                value={endDate}
                                onChange={(e) => {
                                    setIsLoading(true);
                                    setEndDate(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-900"
                            />
                        </div>
                    </div>

                    <select
                        aria-label="Sort diary entries"
                        value={`${sortBy}:${sortOrder}`}
                        onChange={(e) => {
                            const [field, order] = e.target.value.split(":");
                            setIsLoading(true);
                            setSortBy(
                                field as ListDailyDiariesParams["sortBy"]
                            );
                            setSortOrder(order as "asc" | "desc");
                            setPage(1);
                        }}
                        className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 outline-none focus:border-blue-500"
                    >
                        <option value="date:desc">Date (Newest)</option>
                        <option value="date:asc">Date (Oldest)</option>
                        <option value="title:asc">Title (A-Z)</option>
                    </select>
                </div>
            </div>

            {/* Diary Entries List */}
            {isLoading ? (
                <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
                    Loading daily diary entries...
                </div>
            ) : entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                    <BookText className="h-10 w-10 text-gray-300" />
                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                        No diary entries found
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-gray-500">
                        No daily diary entries match your current filters.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {entries.map((entry) => (
                        <article
                            key={entry.id}
                            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {entry.subjectName && (
                                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                                {entry.subjectName}
                                                {entry.subjectCode
                                                    ? ` (${entry.subjectCode})`
                                                    : ""}
                                            </span>
                                        )}
                                        {entry.className && (
                                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                                                {entry.className}
                                                {entry.sectionName
                                                    ? ` - ${entry.sectionName}`
                                                    : ""}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                            <Calendar className="h-3.5 w-3.5" />
                                            {entry.dateKey}
                                        </span>
                                    </div>
                                    <h3 className="mt-2 text-lg font-semibold text-gray-900">
                                        {entry.title}
                                    </h3>
                                    {entry.teacherName && (
                                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-gray-500">
                                            <User className="h-3.5 w-3.5" />
                                            {entry.teacherName}
                                        </p>
                                    )}
                                </div>

                                {canManage && (
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleOpenEdit(entry)
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setDeleteTarget(entry)
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Delete
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="mt-4 space-y-3 border-t border-gray-100 pt-3 text-sm text-gray-700">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                        Lesson Summary
                                    </p>
                                    <p className="mt-1 whitespace-pre-line">
                                        {entry.content}
                                    </p>
                                </div>

                                {entry.classwork && (
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                            Classwork
                                        </p>
                                        <p className="mt-1 whitespace-pre-line">
                                            {entry.classwork}
                                        </p>
                                    </div>
                                )}

                                {entry.homeworkInstructions && (
                                    <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                                            Homework Instructions
                                        </p>
                                        <p className="mt-1 whitespace-pre-line text-gray-800">
                                            {entry.homeworkInstructions}
                                        </p>
                                    </div>
                                )}

                                {entry.notes && (
                                    <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Notes
                                        </p>
                                        <p className="mt-1 whitespace-pre-line text-gray-700">
                                            {entry.notes}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {pagination.total > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs text-gray-600 shadow-sm">
                    <p>
                        Showing page{" "}
                        <span className="font-semibold text-gray-900">
                            {pagination.page}
                        </span>{" "}
                        of{" "}
                        <span className="font-semibold text-gray-900">
                            {pagination.totalPages}
                        </span>{" "}
                        ({pagination.total} total)
                    </p>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setIsLoading(true);
                                setPage((p) => Math.max(1, p - 1));
                            }}
                            disabled={pagination.page <= 1}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                        >
                            <ChevronLeft className="h-4 w-4" />
                            Previous
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setIsLoading(true);
                                setPage((p) =>
                                    Math.min(pagination.totalPages, p + 1)
                                );
                            }}
                            disabled={pagination.page >= pagination.totalPages}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                        >
                            Next
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            <DiaryFormModal
                isOpen={isFormOpen}
                mode={formMode}
                isAdmin={isAdmin}
                options={options}
                initialEntry={editingEntry}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleMutationSuccess}
            />

            <DiaryDeleteDialog
                entry={deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onSuccess={handleMutationSuccess}
            />
        </div>
    );
}
