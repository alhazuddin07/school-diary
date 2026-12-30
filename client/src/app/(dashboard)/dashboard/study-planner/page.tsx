"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
    BookOpen,
    Calendar,
    CalendarClock,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Pencil,
    Plus,
    Trash2,
    X,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import {
    createStudyPlan,
    deleteStudyPlan,
    fetchStudyPlanFormOptions,
    fetchStudyPlans,
    updateStudyPlan,
    updateStudyPlanStatus,
} from "@/lib/study-plans-api";
import { isUserRole } from "@/types/dashboard";
import type {
    StudyPlanItem,
    StudyPlanPaginationMeta,
    StudyPlanPriority,
    StudyPlanStatus,
    StudyPlanSubjectOption,
    StudyPlanSummary,
} from "@/types/study-plan";

const PRIORITY_BADGES: Record<StudyPlanPriority, string> = {
    low: "bg-gray-100 text-gray-700",
    medium: "bg-blue-50 text-blue-700",
    high: "bg-rose-50 text-rose-700",
};

const formatDateLabel = (dateKey: string): string => {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(dateKey);
    if (!match) return dateKey || "—";
    const parsed = new Date(`${match[1]}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) return dateKey;

    return parsed.toLocaleDateString("en-US", {
        timeZone: "UTC",
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

export default function StudyPlannerPage() {
    const { data: session, isPending } = authClient.useSession();
    const role = isUserRole(session?.user.role) ? session.user.role : null;

    const [hasProfile, setHasProfile] = useState(true);
    const [isProfileActive, setIsProfileActive] = useState(true);
    const [subjects, setSubjects] = useState<StudyPlanSubjectOption[]>([]);

    const [plans, setPlans] = useState<StudyPlanItem[]>([]);
    const [summary, setSummary] = useState<StudyPlanSummary>({
        total: 0,
        pending: 0,
        completed: 0,
    });
    const [pagination, setPagination] = useState<StudyPlanPaginationMeta>({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Filters
    const [dateFilter, setDateFilter] = useState("");
    const [subjectFilter, setSubjectFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | StudyPlanStatus>(
        "all"
    );
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    // Create/Edit Modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState<StudyPlanItem | null>(null);
    const [title, setTitle] = useState("");
    const [subjectId, setSubjectId] = useState("");
    const [date, setDate] = useState("");
    const [startTime, setStartTime] = useState("16:00");
    const [endTime, setEndTime] = useState("17:00");
    const [priority, setPriority] = useState<StudyPlanPriority>("medium");
    const [description, setDescription] = useState("");
    const [formError, setFormError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // Status toggle / Delete state
    const [togglingId, setTogglingId] = useState<string | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<StudyPlanItem | null>(
        null
    );
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    useEffect(() => {
        if (isPending || role !== "student") {
            return;
        }

        let isCancelled = false;

        fetchStudyPlanFormOptions()
            .then((res) => {
                if (isCancelled) return;
                setHasProfile(res.hasProfile);
                setIsProfileActive(res.isActive);
                setSubjects(res.subjects);
            })
            .catch(() => {
                // Handled gracefully if subjects fail
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, role]);

    useEffect(() => {
        if (isPending || role !== "student") {
            return;
        }

        let isCancelled = false;

        fetchStudyPlans({
            date: dateFilter || undefined,
            subjectId: subjectFilter || undefined,
            status: statusFilter,
            page,
            limit: 20,
        })
            .then((res) => {
                if (isCancelled) return;
                setPlans(res.plans);
                setSummary(res.summary);
                setPagination(res.pagination);
                setErrorMessage(null);
            })
            .catch((err) => {
                if (isCancelled) return;
                setErrorMessage(
                    err instanceof Error
                        ? err.message
                        : "Failed to load study plans."
                );
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, role, dateFilter, subjectFilter, statusFilter, page, refreshKey]);

    const groupedByDate = useMemo(() => {
        const groups = new Map<string, StudyPlanItem[]>();
        for (const plan of plans) {
            const key = plan.dateKey || "Unscheduled";
            const list = groups.get(key);
            if (list) {
                list.push(plan);
            } else {
                groups.set(key, [plan]);
            }
        }
        return Array.from(groups.entries());
    }, [plans]);

    const openCreateModal = () => {
        setEditingPlan(null);
        setTitle("");
        setSubjectId(subjects[0]?.id ?? "");
        setDate(new Date().toISOString().slice(0, 10));
        setStartTime("16:00");
        setEndTime("17:00");
        setPriority("medium");
        setDescription("");
        setFormError(null);
        setIsModalOpen(true);
    };

    const openEditModal = (plan: StudyPlanItem) => {
        setEditingPlan(plan);
        setTitle(plan.title);
        setSubjectId(plan.subjectId);
        setDate(plan.dateKey);
        setStartTime(plan.startTime);
        setEndTime(plan.endTime);
        setPriority(plan.priority);
        setDescription(plan.description ?? "");
        setFormError(null);
        setIsModalOpen(true);
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setFormError(null);

        if (!title.trim()) {
            setFormError("Study plan title is required.");
            return;
        }
        if (!subjectId) {
            setFormError("Please select a subject.");
            return;
        }
        if (!date) {
            setFormError("Please select a study date.");
            return;
        }
        if (!startTime || !endTime) {
            setFormError("Please enter start and end times.");
            return;
        }
        if (endTime <= startTime) {
            setFormError("End time must be later than start time.");
            return;
        }

        try {
            setIsSaving(true);
            if (editingPlan) {
                await updateStudyPlan(editingPlan.id, {
                    title: title.trim(),
                    subjectId,
                    date,
                    startTime,
                    endTime,
                    priority,
                    description: description.trim(),
                });
                setSuccessMessage("Study plan updated successfully.");
            } else {
                await createStudyPlan({
                    title: title.trim(),
                    subjectId,
                    date,
                    startTime,
                    endTime,
                    priority,
                    description: description.trim() || undefined,
                });
                setSuccessMessage("Study plan created successfully.");
            }

            setIsModalOpen(false);
            setIsLoading(true);
            setRefreshKey((k) => k + 1);
        } catch (err) {
            setFormError(
                err instanceof Error
                    ? err.message
                    : "Failed to save study plan."
            );
        } finally {
            setIsSaving(false);
        }
    };

    const handleToggleStatus = async (plan: StudyPlanItem) => {
        const nextStatus: StudyPlanStatus =
            plan.status === "completed" ? "pending" : "completed";
        try {
            setTogglingId(plan.id);
            setSuccessMessage(null);
            await updateStudyPlanStatus(plan.id, nextStatus);
            setSuccessMessage(`Marked "${plan.title}" as ${nextStatus}.`);
            setIsLoading(true);
            setRefreshKey((k) => k + 1);
        } catch (err) {
            setErrorMessage(
                err instanceof Error
                    ? err.message
                    : "Failed to update study plan status."
            );
        } finally {
            setTogglingId(null);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!deleteTarget) return;
        try {
            setIsDeleting(true);
            setDeleteError(null);
            await deleteStudyPlan(deleteTarget.id);
            setSuccessMessage(
                `Deleted study plan "${deleteTarget.title}".`
            );
            setDeleteTarget(null);
            setIsLoading(true);
            setRefreshKey((k) => k + 1);
        } catch (err) {
            setDeleteError(
                err instanceof Error
                    ? err.message
                    : "Failed to delete study plan."
            );
        } finally {
            setIsDeleting(false);
        }
    };

    if (isPending) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading session...
            </div>
        );
    }

    if (role !== "student") {
        return (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                Only students can access the Study Planner.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        Study Planner
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Organize your personal study sessions, track progress, and manage daily goals.
                    </p>
                </div>

                <button
                    type="button"
                    disabled={!hasProfile || !isProfileActive}
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <Plus className="h-4 w-4" />
                    Add Study Plan
                </button>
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

            {!hasProfile && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Your student profile has not been set up yet. Please contact your school administrator to complete enrollment.
                </div>
            )}

            {hasProfile && !isProfileActive && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    Your student profile is currently inactive. Study planner actions are disabled.
                </div>
            )}

            {/* Summary Stat Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-500">
                        <span>Total Study Plans</span>
                        <CalendarClock className="h-4 w-4 text-blue-600" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {summary.total}
                    </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-500">
                        <span>Pending</span>
                        <Clock className="h-4 w-4 text-amber-600" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-amber-700">
                        {summary.pending}
                    </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-500">
                        <span>Completed</span>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-emerald-700">
                        {summary.completed}
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                        <label
                            htmlFor="filter-date"
                            className="block text-xs font-medium text-gray-500"
                        >
                            Filter by Date
                        </label>
                        <input
                            id="filter-date"
                            type="date"
                            value={dateFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setDateFilter(e.target.value);
                                setPage(1);
                            }}
                            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="filter-subject"
                            className="block text-xs font-medium text-gray-500"
                        >
                            Filter by Subject
                        </label>
                        <select
                            id="filter-subject"
                            value={subjectFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setSubjectFilter(e.target.value);
                                setPage(1);
                            }}
                            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="">All Subjects</option>
                            {subjects.map((sub) => (
                                <option key={sub.id} value={sub.id}>
                                    {sub.name} ({sub.code})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="filter-status"
                            className="block text-xs font-medium text-gray-500"
                        >
                            Completion Status
                        </label>
                        <select
                            id="filter-status"
                            value={statusFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setStatusFilter(
                                    e.target.value as "all" | StudyPlanStatus
                                );
                                setPage(1);
                            }}
                            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="completed">Completed</option>
                        </select>
                    </div>

                    <div className="flex items-end">
                        <button
                            type="button"
                            onClick={() => {
                                setIsLoading(true);
                                setDateFilter("");
                                setSubjectFilter("");
                                setStatusFilter("all");
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Reset Filters
                        </button>
                    </div>
                </div>
            </div>

            {/* Study Plans List / Date Schedule */}
            {errorMessage ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                    <span>{errorMessage}</span>
                    <button
                        type="button"
                        onClick={() => {
                            setIsLoading(true);
                            setErrorMessage(null);
                            setRefreshKey((k) => k + 1);
                        }}
                        className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                    >
                        Retry
                    </button>
                </div>
            ) : isLoading ? (
                <div className="space-y-4 animate-pulse">
                    {[1, 2, 3].map((item) => (
                        <div
                            key={item}
                            className="h-28 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                        />
                    ))}
                </div>
            ) : groupedByDate.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-sm">
                    <BookOpen className="h-10 w-10 text-gray-300" />
                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                        No study plans found
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-gray-500">
                        Create a personal study plan to schedule your revision sessions and track completion.
                    </p>
                </div>
            ) : (
                <div className="space-y-5">
                    {groupedByDate.map(([dateKey, dayPlans]) => (
                        <div
                            key={dateKey}
                            className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                        >
                            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-5 py-3">
                                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                                    <Calendar className="h-4 w-4 text-blue-600" />
                                    {formatDateLabel(dateKey)}
                                </div>
                                <span className="text-xs font-medium text-gray-500">
                                    {dayPlans.length}{" "}
                                    {dayPlans.length === 1 ? "session" : "sessions"}
                                </span>
                            </div>

                            <ul className="divide-y divide-gray-100">
                                {dayPlans.map((plan) => (
                                    <li key={plan.id} className="p-5">
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                                                        {plan.subjectName}
                                                        {plan.subjectCode
                                                            ? ` (${plan.subjectCode})`
                                                            : ""}
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                                            PRIORITY_BADGES[
                                                                plan.priority
                                                            ]
                                                        }`}
                                                    >
                                                        {plan.priority} priority
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                                            plan.status ===
                                                            "completed"
                                                                ? "bg-emerald-50 text-emerald-700"
                                                                : "bg-amber-50 text-amber-700"
                                                        }`}
                                                    >
                                                        {plan.status}
                                                    </span>
                                                </div>

                                                <h4
                                                    className={`text-base font-semibold ${
                                                        plan.status ===
                                                        "completed"
                                                            ? "text-gray-500 line-through"
                                                            : "text-gray-900"
                                                    }`}
                                                >
                                                    {plan.title}
                                                </h4>

                                                {plan.description && (
                                                    <p className="text-sm text-gray-600">
                                                        {plan.description}
                                                    </p>
                                                )}

                                                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500">
                                                    <Clock className="h-3.5 w-3.5" />
                                                    {plan.startTime} –{" "}
                                                    {plan.endTime}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={
                                                        togglingId === plan.id
                                                    }
                                                    onClick={() =>
                                                        void handleToggleStatus(
                                                            plan
                                                        )
                                                    }
                                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                                                        plan.status ===
                                                        "completed"
                                                            ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                                            : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                                    }`}
                                                >
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    {plan.status === "completed"
                                                        ? "Mark Pending"
                                                        : "Mark Completed"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openEditModal(plan)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setDeleteError(null);
                                                        setDeleteTarget(plan);
                                                    }}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}

                    {pagination.total > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-5 py-3 text-xs text-gray-600 shadow-sm">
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
                                            Math.min(
                                                pagination.totalPages,
                                                p + 1
                                            )
                                        );
                                    }}
                                    disabled={
                                        pagination.page >= pagination.totalPages
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                                >
                                    Next
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Create / Edit Study Plan Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                            <h3 className="text-lg font-semibold text-gray-900">
                                {editingPlan
                                    ? "Edit Study Plan"
                                    : "Create Study Plan"}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                disabled={isSaving}
                                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="mt-4 space-y-4">
                            {formError && (
                                <div
                                    role="alert"
                                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                >
                                    {formError}
                                </div>
                            )}

                            <div>
                                <label
                                    htmlFor="plan-title"
                                    className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                >
                                    Title *
                                </label>
                                <input
                                    id="plan-title"
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    maxLength={150}
                                    required
                                    placeholder="e.g., Chapter 4 Algebra Revision"
                                    className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="plan-subject"
                                        className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                    >
                                        Subject *
                                    </label>
                                    <select
                                        id="plan-subject"
                                        value={subjectId}
                                        onChange={(e) =>
                                            setSubjectId(e.target.value)
                                        }
                                        required
                                        className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                    >
                                        <option value="">Select subject</option>
                                        {subjects.map((sub) => (
                                            <option key={sub.id} value={sub.id}>
                                                {sub.name} ({sub.code})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label
                                        htmlFor="plan-priority"
                                        className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                    >
                                        Priority *
                                    </label>
                                    <select
                                        id="plan-priority"
                                        value={priority}
                                        onChange={(e) =>
                                            setPriority(
                                                e.target
                                                    .value as StudyPlanPriority
                                            )
                                        }
                                        className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                    <label
                                        htmlFor="plan-date"
                                        className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                    >
                                        Study Date *
                                    </label>
                                    <input
                                        id="plan-date"
                                        type="date"
                                        value={date}
                                        onChange={(e) =>
                                            setDate(e.target.value)
                                        }
                                        required
                                        className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="plan-start"
                                        className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                    >
                                        Start Time *
                                    </label>
                                    <input
                                        id="plan-start"
                                        type="time"
                                        value={startTime}
                                        onChange={(e) =>
                                            setStartTime(e.target.value)
                                        }
                                        required
                                        className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="plan-end"
                                        className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                    >
                                        End Time *
                                    </label>
                                    <input
                                        id="plan-end"
                                        type="time"
                                        value={endTime}
                                        onChange={(e) =>
                                            setEndTime(e.target.value)
                                        }
                                        required
                                        className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="plan-description"
                                    className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                >
                                    Description (Optional)
                                </label>
                                <textarea
                                    id="plan-description"
                                    value={description}
                                    onChange={(e) =>
                                        setDescription(e.target.value)
                                    }
                                    rows={3}
                                    maxLength={1000}
                                    placeholder="Topics to cover, pages, or practice exercises..."
                                    className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    disabled={isSaving}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                                >
                                    {isSaving
                                        ? "Saving..."
                                        : editingPlan
                                          ? "Save Changes"
                                          : "Create Plan"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-semibold text-gray-900">
                            Delete Study Plan
                        </h3>
                        <p className="mt-1.5 text-sm text-gray-600">
                            Are you sure you want to delete{" "}
                            <span className="font-semibold text-gray-900">
                                {deleteTarget.title}
                            </span>
                            ?
                        </p>

                        {deleteError && (
                            <div
                                role="alert"
                                className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                            >
                                {deleteError}
                            </div>
                        )}

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(null)}
                                disabled={isDeleting}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleDeleteConfirm()}
                                disabled={isDeleting}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                            >
                                {isDeleting ? "Deleting..." : "Confirm Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
