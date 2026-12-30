"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
    Calendar,
    CalendarOff,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Send,
    XCircle,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import {
    createLeaveApplication,
    fetchLeaveApplications,
    reviewLeaveApplication,
} from "@/lib/leaves-api";
import { fetchMyChildren } from "@/lib/parents-api";
import { isUserRole } from "@/types/dashboard";
import type {
    LeaveApplicationItem,
    LeavePaginationMeta,
    LeaveStatus,
} from "@/types/leave";
import type { LinkedChildSummary } from "@/types/parent";

const STATUS_BADGES: Record<LeaveStatus, string> = {
    pending: "bg-amber-50 text-amber-700",
    approved: "bg-emerald-50 text-emerald-700",
    rejected: "bg-rose-50 text-rose-700",
};

const formatDateKey = (dateKey: string, fallbackIso: string | null): string => {
    const raw = dateKey || fallbackIso || "";
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
    const parsed = match
        ? new Date(`${match[1]}T00:00:00.000Z`)
        : new Date(raw);

    if (Number.isNaN(parsed.getTime())) {
        return raw || "—";
    }

    return parsed.toLocaleDateString("en-US", {
        timeZone: "UTC",
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

export default function LeaveApplicationsPage() {
    const { data: session, isPending } = authClient.useSession();
    const role = isUserRole(session?.user.role) ? session.user.role : null;

    const [children, setChildren] = useState<LinkedChildSummary[]>([]);
    const [hasParentProfile, setHasParentProfile] = useState(true);
    const [isParentActive, setIsParentActive] = useState(true);
    const [isLoadingChildren, setIsLoadingChildren] = useState(true);
    const [childrenError, setChildrenError] = useState<string | null>(null);
    const [childrenRefreshKey, setChildrenRefreshKey] = useState(0);

    const [applications, setApplications] = useState<LeaveApplicationItem[]>([]);
    const [pagination, setPagination] = useState<LeavePaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [isLoadingList, setIsLoadingList] = useState(true);
    const [listError, setListError] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<"all" | LeaveStatus>("all");
    const [childFilter, setChildFilter] = useState("");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    // Submit form state (Parent / Student)
    const [selectedStudentId, setSelectedStudentId] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [reason, setReason] = useState("");
    const [description, setDescription] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Review state (Teacher / Admin)
    const [reviewingId, setReviewingId] = useState<string | null>(null);
    const [reviewRemarks, setReviewRemarks] = useState("");

    useEffect(() => {
        if (isPending || role !== "parent") {
            return;
        }

        let isCancelled = false;

        fetchMyChildren()
            .then((res) => {
                if (isCancelled) return;
                setHasParentProfile(res.hasProfile);
                setIsParentActive(res.isActive);
                setChildren(res.children);
                setChildrenError(null);
                if (res.children.length === 1) {
                    setSelectedStudentId(res.children[0].studentId);
                }
            })
            .catch((err) => {
                if (!isCancelled) {
                    setChildren([]);
                    setChildrenError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load linked children."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoadingChildren(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, role, childrenRefreshKey]);

    useEffect(() => {
        if (
            isPending ||
            !role ||
            (role !== "parent" &&
                role !== "student" &&
                role !== "teacher" &&
                role !== "admin")
        ) {
            return;
        }

        let isCancelled = false;

        fetchLeaveApplications({
            studentId: role === "parent" && childFilter ? childFilter : undefined,
            status: statusFilter,
            page,
            limit: 10,
        })
            .then((res) => {
                if (isCancelled) return;
                setApplications(res.applications);
                setPagination(res.pagination);
                setListError(null);
            })
            .catch((err) => {
                if (isCancelled) return;
                setListError(
                    err instanceof Error
                        ? err.message
                        : "Failed to load leave applications."
                );
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoadingList(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, role, childFilter, statusFilter, page, refreshKey]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setFormError(null);
        setSuccessMessage(null);

        if (role === "parent" && !selectedStudentId) {
            setFormError("Please select a child.");
            return;
        }
        if (!startDate || !endDate) {
            setFormError("Please select both start date and end date.");
            return;
        }
        if (endDate < startDate) {
            setFormError("End date cannot be earlier than start date.");
            return;
        }
        if (!reason.trim()) {
            setFormError("Please enter a leave reason.");
            return;
        }

        try {
            setIsSubmitting(true);
            await createLeaveApplication({
                studentId: role === "parent" ? selectedStudentId : undefined,
                startDate,
                endDate,
                reason: reason.trim(),
                description: description.trim() || undefined,
            });

            setSuccessMessage("Leave application submitted successfully.");
            setStartDate("");
            setEndDate("");
            setReason("");
            setDescription("");
            setIsLoadingList(true);
            setPage(1);
            setRefreshKey((k) => k + 1);
        } catch (err) {
            setFormError(
                err instanceof Error
                    ? err.message
                    : "Failed to submit leave application."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReview = async (
        id: string,
        nextStatus: "approved" | "rejected"
    ) => {
        try {
            setReviewingId(id);
            setSuccessMessage(null);
            await reviewLeaveApplication(id, {
                status: nextStatus,
                reviewerRemarks: reviewRemarks.trim() || undefined,
            });
            setReviewRemarks("");
            setSuccessMessage(`Leave application ${nextStatus}.`);
            setIsLoadingList(true);
            setRefreshKey((k) => k + 1);
        } catch (err) {
            setListError(
                err instanceof Error
                    ? err.message
                    : "Failed to update leave application."
            );
        } finally {
            setReviewingId(null);
        }
    };

    if (isPending) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading session...
            </div>
        );
    }

    if (
        !role ||
        (role !== "parent" &&
            role !== "student" &&
            role !== "teacher" &&
            role !== "admin")
    ) {
        return (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                You do not have permission to access Leave Applications.
            </div>
        );
    }

    const canSubmit = role === "parent" || role === "student";
    const canReview = role === "teacher" || role === "admin";

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    Leave Applications
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    {role === "parent"
                        ? "Submit leave requests for your linked children and track approval status."
                        : role === "student"
                          ? "Submit and track your leave applications."
                          : "Review and respond to student leave applications."}
                </p>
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

            {role === "parent" && !hasParentProfile && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Your parent profile has not been set up yet. Please contact the school administrator to create your profile and link your children.
                </div>
            )}

            {role === "parent" && hasParentProfile && !isParentActive && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    Your parent profile is currently inactive. You cannot submit leave applications until reactivated.
                </div>
            )}

            {/* Submit Leave Application Form */}
            {canSubmit && (
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h3 className="text-base font-semibold text-gray-900">
                        Submit Leave Application
                    </h3>
                    <p className="mt-0.5 text-xs text-gray-500">
                        Fill in the leave dates and reason below.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                        {formError && (
                            <div
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                            >
                                {formError}
                            </div>
                        )}

                        {role === "parent" && childrenError && (
                            <div
                                role="alert"
                                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                            >
                                <span>{childrenError}</span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsLoadingChildren(true);
                                        setChildrenError(null);
                                        setChildrenRefreshKey((k) => k + 1);
                                    }}
                                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                                >
                                    Retry
                                </button>
                            </div>
                        )}

                        {role === "parent" &&
                            !isLoadingChildren &&
                            !childrenError &&
                            children.length === 0 && (
                                <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
                                    No active linked children found for your account. Please contact the school administrator to link your children.
                                </div>
                            )}

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {role === "parent" && (
                                <div>
                                    <label
                                        htmlFor="leave-child"
                                        className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                    >
                                        Select Child *
                                    </label>
                                    <select
                                        id="leave-child"
                                        value={selectedStudentId}
                                        onChange={(e) =>
                                            setSelectedStudentId(e.target.value)
                                        }
                                        disabled={
                                            isLoadingChildren ||
                                            isSubmitting ||
                                            Boolean(childrenError) ||
                                            children.length === 0
                                        }
                                        required
                                        className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-gray-100 disabled:text-gray-500"
                                    >
                                        <option value="">
                                            {isLoadingChildren
                                                ? "Loading linked children..."
                                                : childrenError
                                                  ? "Unable to load children"
                                                  : children.length === 0
                                                    ? "No linked children available"
                                                    : "Select a child"}
                                        </option>
                                        {children.map((child) => (
                                            <option
                                                key={child.studentId}
                                                value={child.studentId}
                                            >
                                                {child.name} (
                                                {child.studentCode || "No ID"})
                                                {child.className
                                                    ? ` • ${child.className}${child.sectionName ? ` - ${child.sectionName}` : ""}`
                                                    : ""}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                                <div>
                                    <label
                                        htmlFor="leave-start-date"
                                        className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                    >
                                        Start Date *
                                    </label>
                                    <input
                                        id="leave-start-date"
                                        type="date"
                                        value={startDate}
                                        onChange={(e) =>
                                            setStartDate(e.target.value)
                                        }
                                        disabled={isSubmitting}
                                        required
                                        className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="leave-end-date"
                                        className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                    >
                                        End Date *
                                    </label>
                                    <input
                                        id="leave-end-date"
                                        type="date"
                                        value={endDate}
                                        min={startDate || undefined}
                                        onChange={(e) =>
                                            setEndDate(e.target.value)
                                        }
                                        disabled={isSubmitting}
                                        required
                                        className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="leave-reason"
                                    className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                >
                                    Leave Reason *
                                </label>
                                <input
                                    id="leave-reason"
                                    type="text"
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    disabled={isSubmitting}
                                    maxLength={300}
                                    required
                                    placeholder="e.g., Medical appointment, Family emergency, Fever"
                                    className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="leave-description"
                                    className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                                >
                                    Additional Description (Optional)
                                </label>
                                <textarea
                                    id="leave-description"
                                    value={description}
                                    onChange={(e) =>
                                        setDescription(e.target.value)
                                    }
                                    disabled={isSubmitting}
                                    maxLength={2000}
                                    rows={3}
                                    placeholder="Provide any extra details for the class teacher..."
                                    className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={
                                        isSubmitting ||
                                        (role === "parent" &&
                                            (!isParentActive ||
                                                isLoadingChildren ||
                                                Boolean(childrenError) ||
                                                children.length === 0))
                                    }
                                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <Send className="h-4 w-4" />
                                    {isSubmitting
                                        ? "Submitting..."
                                        : "Submit Application"}
                                </button>
                            </div>
                        </form>
                </div>
            )}

            {/* Application History */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-6 py-4">
                    <div>
                        <h3 className="text-base font-semibold text-gray-900">
                            Application History
                        </h3>
                        <p className="mt-0.5 text-xs text-gray-500">
                            {role === "parent"
                                ? "All leave applications submitted for your linked children."
                                : "Submitted leave applications ordered by most recent."}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {role === "parent" && children.length > 1 && (
                            <select
                                aria-label="Filter by child"
                                value={childFilter}
                                onChange={(e) => {
                                    setIsLoadingList(true);
                                    setChildFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 outline-none focus:border-blue-500"
                            >
                                <option value="">All Children</option>
                                {children.map((c) => (
                                    <option
                                        key={c.studentId}
                                        value={c.studentId}
                                    >
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        )}

                        <select
                            aria-label="Filter by status"
                            value={statusFilter}
                            onChange={(e) => {
                                setIsLoadingList(true);
                                setStatusFilter(
                                    e.target.value as "all" | LeaveStatus
                                );
                                setPage(1);
                            }}
                            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                </div>

                {listError ? (
                    <div className="flex flex-wrap items-center justify-between gap-4 p-6 text-sm text-red-700">
                        <span>{listError}</span>
                        <button
                            type="button"
                            onClick={() => {
                                setIsLoadingList(true);
                                setListError(null);
                                setRefreshKey((k) => k + 1);
                            }}
                            className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                        >
                            Retry
                        </button>
                    </div>
                ) : isLoadingList ? (
                    <div className="space-y-3 p-6 animate-pulse">
                        {[1, 2, 3].map((item) => (
                            <div
                                key={item}
                                className="h-24 rounded-lg border border-gray-100 bg-gray-50"
                            />
                        ))}
                    </div>
                ) : applications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <CalendarOff className="h-10 w-10 text-gray-300" />
                        <h4 className="mt-3 text-base font-semibold text-gray-900">
                            No leave applications found
                        </h4>
                        <p className="mt-1 max-w-sm text-sm text-gray-500">
                            {role === "parent"
                                ? "Leave applications you submit for your linked children will appear here."
                                : "No leave applications match the current filters."}
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {applications.map((app) => (
                            <li key={app.id} className="p-6">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h4 className="font-semibold text-gray-900">
                                                {app.studentName}
                                            </h4>
                                            {(app.className ||
                                                app.sectionName) && (
                                                <span className="text-xs text-gray-500">
                                                    {app.className ?? ""}
                                                    {app.sectionName
                                                        ? ` - ${app.sectionName}`
                                                        : ""}
                                                </span>
                                            )}
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                                    STATUS_BADGES[app.status]
                                                }`}
                                            >
                                                {app.status === "pending" && (
                                                    <Clock className="h-3 w-3" />
                                                )}
                                                {app.status === "approved" && (
                                                    <CheckCircle2 className="h-3 w-3" />
                                                )}
                                                {app.status === "rejected" && (
                                                    <XCircle className="h-3 w-3" />
                                                )}
                                                {app.status}
                                            </span>
                                        </div>

                                        <p className="mt-1.5 text-sm font-medium text-gray-800">
                                            {app.reason}
                                        </p>

                                        {app.description && (
                                            <p className="mt-1 text-sm text-gray-600">
                                                {app.description}
                                            </p>
                                        )}
                                    </div>

                                    <div className="text-right text-xs text-gray-500">
                                        <p className="inline-flex items-center gap-1 font-medium text-gray-700">
                                            <Calendar className="h-3.5 w-3.5 text-blue-600" />
                                            {formatDateKey(
                                                app.startDateKey,
                                                app.startDate
                                            )}
                                            {app.endDateKey !== app.startDateKey
                                                ? ` – ${formatDateKey(
                                                      app.endDateKey,
                                                      app.endDate
                                                  )}`
                                                : ""}
                                        </p>
                                        {app.createdAt && (
                                            <p className="mt-1">
                                                Applied{" "}
                                                {formatDateKey(
                                                    "",
                                                    app.createdAt
                                                )}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {app.reviewerRemarks && (
                                    <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs text-gray-700">
                                        <span className="font-semibold text-gray-900">
                                            Reviewer Remarks
                                            {app.reviewedByName
                                                ? ` (${app.reviewedByName})`
                                                : ""}
                                            :
                                        </span>{" "}
                                        {app.reviewerRemarks}
                                    </div>
                                )}

                                {canReview && app.status === "pending" && (
                                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                                        <input
                                            type="text"
                                            value={reviewRemarks}
                                            onChange={(e) =>
                                                setReviewRemarks(e.target.value)
                                            }
                                            placeholder="Optional remarks..."
                                            className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-900 outline-none focus:border-blue-500"
                                        />
                                        <button
                                            type="button"
                                            disabled={reviewingId === app.id}
                                            onClick={() =>
                                                void handleReview(
                                                    app.id,
                                                    "approved"
                                                )
                                            }
                                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                        >
                                            Approve
                                        </button>
                                        <button
                                            type="button"
                                            disabled={reviewingId === app.id}
                                            onClick={() =>
                                                void handleReview(
                                                    app.id,
                                                    "rejected"
                                                )
                                            }
                                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                                        >
                                            Reject
                                        </button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {pagination.total > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-6 py-3 text-xs text-gray-600">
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
                                    setIsLoadingList(true);
                                    setPage((p) => Math.max(1, p - 1));
                                }}
                                disabled={pagination.page <= 1}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <ChevronLeft className="h-4 w-4" />
                                Previous
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsLoadingList(true);
                                    setPage((p) =>
                                        Math.min(pagination.totalPages, p + 1)
                                    );
                                }}
                                disabled={pagination.page >= pagination.totalPages}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Next
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
