"use client";

import { useEffect, useState } from "react";
import {
    Calendar,
    CheckCircle2,
    Clock,
    Eye,
    MapPin,
    Pencil,
    Plus,
    Search,
    Sparkles,
    Trash2,
    Users,
    XCircle,
} from "lucide-react";

import {
    cancelActivity,
    cancelActivityRegistration,
    fetchActivitiesList,
    fetchActivityFormOptions,
    publishActivity,
    registerForActivity,
} from "@/lib/activities-api";
import {
    ACTIVITY_STATUSES,
    ACTIVITY_TYPES,
    ACTIVITY_TYPE_LABELS,
    TARGET_AUDIENCE_LABELS,
    type ActivityClassSummary,
    type ActivityItem,
    type ListActivitiesParams,
} from "@/types/activities";
import type { UserRole } from "@/types/dashboard";
import ActivityDeleteDialog from "./activity-delete-dialog";
import ActivityDetailsModal from "./activity-details-modal";
import ActivityFormModal from "./activity-form-modal";
import ActivityParticipantsModal from "./activity-participants-modal";

interface ActivitiesWorkspaceProps {
    userRole: UserRole;
}

const STATUS_BADGES: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700",
    published: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-rose-50 text-rose-700",
    completed: "bg-blue-50 text-blue-700",
};

export default function ActivitiesWorkspace({
    userRole,
}: ActivitiesWorkspaceProps) {
    const canManage =
        userRole === "admin" || userRole === "activityCoordinator";

    const [activities, setActivities] = useState<ActivityItem[]>([]);
    const [classes, setClasses] = useState<ActivityClassSummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    const [search, setSearch] = useState("");
    const [activityType, setActivityType] =
        useState<ListActivitiesParams["activityType"]>("all");
    const [statusFilter, setStatusFilter] =
        useState<ListActivitiesParams["status"]>("all");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [total, setTotal] = useState(0);

    const [refreshTick, setRefreshTick] = useState(0);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingActivity, setEditingActivity] =
        useState<ActivityItem | null>(null);
    const [detailsTarget, setDetailsTarget] = useState<ActivityItem | null>(
        null
    );
    const [participantsTarget, setParticipantsTarget] =
        useState<ActivityItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ActivityItem | null>(
        null
    );

    useEffect(() => {
        let isCancelled = false;

        fetchActivitiesList({
            search: search.trim() || undefined,
            activityType,
            status: canManage ? statusFilter : "all",
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page,
            limit: 10,
            sortBy: "eventDate",
            sortOrder: "asc",
        })
            .then((res) => {
                if (!isCancelled) {
                    setActivities(res.activities);
                    setTotal(res.pagination.total);
                    setTotalPages(res.pagination.totalPages);
                    setError(null);
                }
            })
            .catch((err) => {
                if (!isCancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load activities."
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
        search,
        activityType,
        statusFilter,
        startDate,
        endDate,
        page,
        canManage,
        refreshTick,
    ]);

    useEffect(() => {
        if (!canManage) return;
        fetchActivityFormOptions()
            .then((opts) => setClasses(opts.classes))
            .catch(() => {
                // Non-blocking: class list will just be empty
            });
    }, [canManage]);

    const handleSuccess = (message: string) => {
        setFeedback(message);
        setIsLoading(true);
        setRefreshTick((t) => t + 1);
    };

    const handlePublish = async (item: ActivityItem) => {
        try {
            await publishActivity(item.id);
            handleSuccess(`Published "${item.title}".`);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to publish activity."
            );
        }
    };

    const handleCancel = async (item: ActivityItem) => {
        try {
            await cancelActivity(item.id);
            handleSuccess(`Cancelled "${item.title}".`);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to cancel activity."
            );
        }
    };

    const handleStudentRegister = async (item: ActivityItem) => {
        try {
            await registerForActivity(item.id);
            handleSuccess(`Registered for "${item.title}".`);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to register."
            );
        }
    };

    const handleStudentCancelReg = async (item: ActivityItem) => {
        try {
            await cancelActivityRegistration(item.id);
            handleSuccess(`Cancelled registration for "${item.title}".`);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to cancel registration."
            );
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        School Events & Activities
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        {canManage
                            ? "Create, publish, and manage school events and co-curricular activities."
                            : "Browse published school events and class activities."}
                    </p>
                </div>

                {canManage && (
                    <button
                        type="button"
                        onClick={() => {
                            setFormMode("create");
                            setEditingActivity(null);
                            setIsFormOpen(true);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                    >
                        <Plus className="h-4 w-4" />
                        Create Activity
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
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="relative md:col-span-4">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search title, description, or venue..."
                            value={search}
                            onChange={(e) => {
                                setIsLoading(true);
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <select
                            aria-label="Filter by activity type"
                            value={activityType}
                            onChange={(e) => {
                                setIsLoading(true);
                                setActivityType(
                                    e.target
                                        .value as ListActivitiesParams["activityType"]
                                );
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Types</option>
                            {ACTIVITY_TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {ACTIVITY_TYPE_LABELS[t]}
                                </option>
                            ))}
                        </select>
                    </div>

                    {canManage && (
                        <div className="md:col-span-2">
                            <select
                                aria-label="Filter by status"
                                value={statusFilter}
                                onChange={(e) => {
                                    setIsLoading(true);
                                    setStatusFilter(
                                        e.target
                                            .value as ListActivitiesParams["status"]
                                    );
                                    setPage(1);
                                }}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="all">All Status</option>
                                {ACTIVITY_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                        {st.charAt(0).toUpperCase() +
                                            st.slice(1)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="md:col-span-2">
                        <input
                            type="date"
                            aria-label="From date"
                            value={startDate}
                            onChange={(e) => {
                                setIsLoading(true);
                                setStartDate(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <input
                            type="date"
                            aria-label="To date"
                            value={endDate}
                            onChange={(e) => {
                                setIsLoading(true);
                                setEndDate(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>
                </div>
            </div>

            {/* Activities List */}
            {isLoading ? (
                <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
                    Loading activities...
                </div>
            ) : activities.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                    <Sparkles className="h-10 w-10 text-gray-300" />
                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                        No activities found
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-gray-500">
                        No events or activities match your current filters.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {activities.map((item) => (
                        <article
                            key={item.id}
                            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                            {
                                                ACTIVITY_TYPE_LABELS[
                                                    item.activityType
                                                ]
                                            }
                                        </span>
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                                                STATUS_BADGES[item.status] ??
                                                "bg-gray-100 text-gray-700"
                                            }`}
                                        >
                                            {item.status}
                                        </span>
                                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                                            {
                                                TARGET_AUDIENCE_LABELS[
                                                    item.targetAudience
                                                ]
                                            }
                                        </span>
                                        {userRole === "student" &&
                                            item.myRegistration && (
                                                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-blue-800">
                                                    {
                                                        item.myRegistration
                                                            .status
                                                    }
                                                </span>
                                            )}
                                    </div>

                                    <h3 className="mt-2 text-lg font-semibold text-gray-900">
                                        {item.title}
                                    </h3>

                                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="h-3.5 w-3.5" />
                                            {item.eventDateKey}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="h-3.5 w-3.5" />
                                            {item.startTime} – {item.endTime}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <MapPin className="h-3.5 w-3.5" />
                                            {item.venue}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setDetailsTarget(item)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                    >
                                        <Eye className="h-3.5 w-3.5" />
                                        Details
                                    </button>

                                    {userRole === "student" &&
                                        item.status === "published" &&
                                        item.eventDateKey >=
                                            new Date()
                                                .toISOString()
                                                .slice(0, 10) &&
                                        (item.myRegistration === null ||
                                        item.myRegistration === undefined ||
                                        item.myRegistration.status ===
                                            "cancelled" ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleStudentRegister(
                                                        item
                                                    )
                                                }
                                                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                                            >
                                                {item.myRegistration?.status ===
                                                "cancelled"
                                                    ? "Re-register"
                                                    : "Register"}
                                            </button>
                                        ) : item.myRegistration.status ===
                                          "registered" ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleStudentCancelReg(
                                                        item
                                                    )
                                                }
                                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                                            >
                                                Cancel Registration
                                            </button>
                                        ) : null)}

                                    {canManage && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setParticipantsTarget(item)
                                                }
                                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                                            >
                                                <Users className="h-3.5 w-3.5" />
                                                Participants (
                                                {item.participantCounts
                                                    ?.registered ?? 0}
                                                )
                                            </button>
                                            {item.status === "draft" && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handlePublish(item)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                                                >
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    Publish
                                                </button>
                                            )}
                                            {item.status !== "cancelled" &&
                                                item.status !== "completed" && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            void handleCancel(
                                                                item
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                                                    >
                                                        <XCircle className="h-3.5 w-3.5" />
                                                        Cancel
                                                    </button>
                                                )}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setFormMode("edit");
                                                    setEditingActivity(item);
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
                                                    setDeleteTarget(item)
                                                }
                                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                Delete
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                            <p className="mt-3 line-clamp-2 text-sm text-gray-600">
                                {item.description}
                            </p>
                        </article>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs text-gray-600">
                    <span>
                        Page {page} of {totalPages} ({total} total)
                    </span>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => {
                                setIsLoading(true);
                                setPage((p) => p - 1);
                            }}
                            className="rounded-lg border border-gray-200 px-3 py-1.5 font-medium hover:bg-gray-50 disabled:opacity-50"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            disabled={page >= totalPages}
                            onClick={() => {
                                setIsLoading(true);
                                setPage((p) => p + 1);
                            }}
                            className="rounded-lg border border-gray-200 px-3 py-1.5 font-medium hover:bg-gray-50 disabled:opacity-50"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            <ActivityFormModal
                isOpen={isFormOpen}
                mode={formMode}
                activity={editingActivity}
                classes={classes}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleSuccess}
            />

            <ActivityDetailsModal
                activity={detailsTarget}
                userRole={userRole}
                onClose={() => setDetailsTarget(null)}
                onRegistrationUpdated={handleSuccess}
            />

            <ActivityParticipantsModal
                activity={participantsTarget}
                onClose={() => setParticipantsTarget(null)}
                onUpdated={() => setRefreshTick((t) => t + 1)}
            />

            <ActivityDeleteDialog
                activity={deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onSuccess={handleSuccess}
            />
        </div>
    );
}
