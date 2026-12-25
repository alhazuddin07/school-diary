"use client";

import { useEffect, useState } from "react";
import {
    Archive,
    Calendar,
    CheckCircle2,
    Eye,
    Megaphone,
    Pencil,
    Plus,
    Search,
    Trash2,
} from "lucide-react";

import {
    archiveNotice,
    fetchNoticeFormOptions,
    fetchNoticesList,
    publishNotice,
} from "@/lib/notices-api";
import {
    NOTICE_AUDIENCES,
    NOTICE_AUDIENCE_LABELS,
    NOTICE_CATEGORIES,
    NOTICE_CATEGORY_LABELS,
    NOTICE_STATUSES,
    type ListNoticesParams,
    type NoticeClassSummary,
    type NoticeItem,
} from "@/types/notices";
import type { UserRole } from "@/types/dashboard";
import NoticeDeleteDialog from "./notice-delete-dialog";
import NoticeDetailsModal from "./notice-details-modal";
import NoticeFormModal from "./notice-form-modal";

interface NoticesWorkspaceProps {
    userRole: UserRole;
}

const STATUS_BADGES: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700",
    published: "bg-emerald-50 text-emerald-700",
    archived: "bg-amber-50 text-amber-800",
};

export default function NoticesWorkspace({ userRole }: NoticesWorkspaceProps) {
    const canManage =
        userRole === "admin" || userRole === "activityCoordinator";

    const [notices, setNotices] = useState<NoticeItem[]>([]);
    const [classes, setClasses] = useState<NoticeClassSummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    const [search, setSearch] = useState("");
    const [category, setCategory] =
        useState<ListNoticesParams["category"]>("all");
    const [targetAudience, setTargetAudience] =
        useState<ListNoticesParams["targetAudience"]>("all");
    const [statusFilter, setStatusFilter] =
        useState<ListNoticesParams["status"]>("all");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [total, setTotal] = useState(0);
    const [refreshTick, setRefreshTick] = useState(0);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingNotice, setEditingNotice] = useState<NoticeItem | null>(null);
    const [detailsTarget, setDetailsTarget] = useState<NoticeItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<NoticeItem | null>(null);

    useEffect(() => {
        let isCancelled = false;

        fetchNoticesList({
            search: search.trim() || undefined,
            category,
            targetAudience: canManage ? targetAudience : "all",
            status: canManage ? statusFilter : "all",
            page,
            limit: 10,
            sortBy: "publishAt",
            sortOrder: "desc",
        })
            .then((res) => {
                if (!isCancelled) {
                    setNotices(res.notices);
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
                            : "Failed to load notices."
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
        category,
        targetAudience,
        statusFilter,
        page,
        canManage,
        refreshTick,
    ]);

    useEffect(() => {
        if (!canManage) return;
        fetchNoticeFormOptions()
            .then((opts) => setClasses(opts.classes))
            .catch(() => {
                // Non-blocking
            });
    }, [canManage]);

    const handleSuccess = (message: string) => {
        setFeedback(message);
        setIsLoading(true);
        setRefreshTick((t) => t + 1);
    };

    const handlePublish = async (item: NoticeItem) => {
        try {
            await publishNotice(item.id);
            handleSuccess(`Published "${item.title}".`);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to publish notice."
            );
        }
    };

    const handleArchive = async (item: NoticeItem) => {
        try {
            await archiveNotice(item.id);
            handleSuccess(`Archived "${item.title}".`);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to archive notice."
            );
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        Notices & Announcements
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        {canManage
                            ? "Create, publish, and manage school notices and announcements."
                            : "Read official notices and announcements relevant to you."}
                    </p>
                </div>

                {canManage && (
                    <button
                        type="button"
                        onClick={() => {
                            setFormMode("create");
                            setEditingNotice(null);
                            setIsFormOpen(true);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                    >
                        <Plus className="h-4 w-4" />
                        Create Notice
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
                    <div className="relative md:col-span-5">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search notice title or content..."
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
                            aria-label="Filter by category"
                            value={category}
                            onChange={(e) => {
                                setIsLoading(true);
                                setCategory(
                                    e.target
                                        .value as ListNoticesParams["category"]
                                );
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Categories</option>
                            {NOTICE_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {NOTICE_CATEGORY_LABELS[cat]}
                                </option>
                            ))}
                        </select>
                    </div>

                    {canManage && (
                        <>
                            <div className="md:col-span-3">
                                <select
                                    aria-label="Filter by audience"
                                    value={targetAudience}
                                    onChange={(e) => {
                                        setIsLoading(true);
                                        setTargetAudience(
                                            e.target
                                                .value as ListNoticesParams["targetAudience"]
                                        );
                                        setPage(1);
                                    }}
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="all">All Audiences</option>
                                    {NOTICE_AUDIENCES.map((aud) => (
                                        <option key={aud} value={aud}>
                                            {NOTICE_AUDIENCE_LABELS[aud]}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="md:col-span-2">
                                <select
                                    aria-label="Filter by status"
                                    value={statusFilter}
                                    onChange={(e) => {
                                        setIsLoading(true);
                                        setStatusFilter(
                                            e.target
                                                .value as ListNoticesParams["status"]
                                        );
                                        setPage(1);
                                    }}
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="all">All Status</option>
                                    {NOTICE_STATUSES.map((st) => (
                                        <option key={st} value={st}>
                                            {st.charAt(0).toUpperCase() +
                                                st.slice(1)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Notices List */}
            {isLoading ? (
                <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
                    Loading notices...
                </div>
            ) : notices.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                    <Megaphone className="h-10 w-10 text-gray-300" />
                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                        No notices found
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-gray-500">
                        No announcements match your current filters.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {notices.map((item) => (
                        <article
                            key={item.id}
                            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                            {
                                                NOTICE_CATEGORY_LABELS[
                                                    item.category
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
                                                NOTICE_AUDIENCE_LABELS[
                                                    item.targetAudience
                                                ]
                                            }
                                        </span>
                                        {item.isExpired && (
                                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                                                Expired
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="mt-2 text-lg font-semibold text-gray-900">
                                        {item.title}
                                    </h3>

                                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                        {item.publishAtKey && (
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="h-3.5 w-3.5" />
                                                Published: {item.publishAtKey}
                                            </span>
                                        )}
                                        {item.expiryDateKey && (
                                            <span>
                                                Expires: {item.expiryDateKey}
                                            </span>
                                        )}
                                        {item.createdByName && (
                                            <span>
                                                By: {item.createdByName}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setDetailsTarget(item)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                    >
                                        <Eye className="h-3.5 w-3.5" />
                                        View
                                    </button>

                                    {canManage && (
                                        <>
                                            {item.status !== "published" && (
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
                                            {item.status !== "archived" && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handleArchive(item)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                                                >
                                                    <Archive className="h-3.5 w-3.5" />
                                                    Archive
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setFormMode("edit");
                                                    setEditingNotice(item);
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
                                {item.content}
                            </p>
                        </article>
                    ))}
                </div>
            )}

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

            <NoticeFormModal
                isOpen={isFormOpen}
                mode={formMode}
                notice={editingNotice}
                classes={classes}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleSuccess}
            />

            <NoticeDetailsModal
                notice={detailsTarget}
                onClose={() => setDetailsTarget(null)}
            />

            <NoticeDeleteDialog
                notice={deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onSuccess={handleSuccess}
            />
        </div>
    );
}
