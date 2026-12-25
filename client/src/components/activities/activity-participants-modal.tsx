"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Search, X, XCircle } from "lucide-react";

import {
    fetchActivityParticipants,
    markActivityParticipantAttendance,
} from "@/lib/activities-api";
import {
    PARTICIPANT_STATUSES,
    type ActivityItem,
    type ActivityParticipantCounts,
    type ActivityParticipantDetail,
    type ParticipantStatus,
} from "@/types/activities";

interface ActivityParticipantsModalProps {
    activity: ActivityItem | null;
    onClose: () => void;
    onUpdated: () => void;
}

const STATUS_BADGES: Record<ParticipantStatus, string> = {
    registered: "bg-blue-50 text-blue-700",
    cancelled: "bg-gray-100 text-gray-600",
    attended: "bg-emerald-50 text-emerald-700",
    absent: "bg-rose-50 text-rose-700",
};

export default function ActivityParticipantsModal({
    activity,
    onClose,
    onUpdated,
}: ActivityParticipantsModalProps) {
    const [participants, setParticipants] = useState<
        ActivityParticipantDetail[]
    >([]);
    const [counts, setCounts] = useState<ActivityParticipantCounts>({
        registered: 0,
        cancelled: 0,
        attended: 0,
        absent: 0,
        total: 0,
    });
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | ParticipantStatus>(
        "all"
    );
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [markingId, setMarkingId] = useState<string | null>(null);
    const [refreshTick, setRefreshTick] = useState(0);

    useEffect(() => {
        if (!activity) return;
        let isCancelled = false;

        fetchActivityParticipants(activity.id, {
            search: search.trim() || undefined,
            status: statusFilter,
            page,
            limit: 10,
        })
            .then((res) => {
                if (!isCancelled) {
                    setParticipants(res.participants);
                    setCounts(res.counts);
                    setTotalPages(res.pagination.totalPages);
                    setError(null);
                }
            })
            .catch((err) => {
                if (!isCancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load participants."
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
    }, [activity, search, statusFilter, page, refreshTick]);

    if (!activity) return null;

    const canMarkAttendance =
        activity.status !== "draft" && activity.status !== "cancelled";

    const handleMark = async (
        participant: ActivityParticipantDetail,
        status: "attended" | "absent"
    ) => {
        try {
            setMarkingId(participant.id);
            setError(null);
            await markActivityParticipantAttendance(
                activity.id,
                participant.id,
                status
            );
            setFeedback(
                `Marked ${participant.studentName} as ${status}.`
            );
            setRefreshTick((t) => t + 1);
            onUpdated();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to update attendance."
            );
        } finally {
            setMarkingId(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">
                            Participants: {activity.title}
                        </h3>
                        <p className="text-xs text-gray-500">
                            {activity.eventDateKey} • {activity.startTime} –{" "}
                            {activity.endTime} • {activity.venue}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Counts */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-lg bg-blue-50 p-3 text-xs">
                        <p className="font-medium text-blue-700">Registered</p>
                        <p className="mt-1 text-lg font-bold text-blue-900">
                            {counts.registered}
                        </p>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-3 text-xs">
                        <p className="font-medium text-emerald-700">Attended</p>
                        <p className="mt-1 text-lg font-bold text-emerald-900">
                            {counts.attended}
                        </p>
                    </div>
                    <div className="rounded-lg bg-rose-50 p-3 text-xs">
                        <p className="font-medium text-rose-700">Absent</p>
                        <p className="mt-1 text-lg font-bold text-rose-900">
                            {counts.absent}
                        </p>
                    </div>
                    <div className="rounded-lg bg-gray-100 p-3 text-xs">
                        <p className="font-medium text-gray-600">Cancelled</p>
                        <p className="mt-1 text-lg font-bold text-gray-900">
                            {counts.cancelled}
                        </p>
                    </div>
                </div>

                {/* Filters */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="relative sm:col-span-2">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search student name or ID..."
                            value={search}
                            onChange={(e) => {
                                setIsLoading(true);
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>
                    <select
                        aria-label="Filter participants by status"
                        value={statusFilter}
                        onChange={(e) => {
                            setIsLoading(true);
                            setStatusFilter(
                                e.target.value as "all" | ParticipantStatus
                            );
                            setPage(1);
                        }}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                    >
                        <option value="all">All Statuses</option>
                        {PARTICIPANT_STATUSES.map((st) => (
                            <option key={st} value={st}>
                                {st.charAt(0).toUpperCase() + st.slice(1)}
                            </option>
                        ))}
                    </select>
                </div>

                {feedback && (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-700">
                        {feedback}
                    </div>
                )}

                {error && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                        {error}
                    </div>
                )}

                {isLoading ? (
                    <div className="p-8 text-center text-sm text-gray-500">
                        Loading participants...
                    </div>
                ) : participants.length === 0 ? (
                    <div className="p-8 text-center text-sm text-gray-500">
                        No participants match the current filters.
                    </div>
                ) : (
                    <ul className="mt-4 divide-y divide-gray-100">
                        {participants.map((p) => (
                            <li
                                key={p.id}
                                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                            >
                                <div>
                                    <p className="text-sm font-semibold text-gray-900">
                                        {p.studentName}{" "}
                                        <span className="font-mono text-xs font-normal text-gray-500">
                                            ({p.studentCode} • Roll #
                                            {p.rollNumber})
                                        </span>
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {p.className ?? "Class"}
                                        {p.sectionName
                                            ? ` - ${p.sectionName}`
                                            : ""}
                                        {p.registeredAt &&
                                            ` • Registered ${new Date(
                                                p.registeredAt
                                            ).toLocaleDateString()}`}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                            STATUS_BADGES[p.status]
                                        }`}
                                    >
                                        {p.status}
                                    </span>

                                    {canMarkAttendance &&
                                        p.status !== "cancelled" && (
                                            <>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        markingId === p.id ||
                                                        p.status === "attended"
                                                    }
                                                    onClick={() =>
                                                        void handleMark(
                                                            p,
                                                            "attended"
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                                                >
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    Attended
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        markingId === p.id ||
                                                        p.status === "absent"
                                                    }
                                                    onClick={() =>
                                                        void handleMark(
                                                            p,
                                                            "absent"
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                                >
                                                    <XCircle className="h-3.5 w-3.5" />
                                                    Absent
                                                </button>
                                            </>
                                        )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                {totalPages > 1 && (
                    <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-3 text-xs text-gray-600">
                        <span>
                            Page {page} of {totalPages}
                        </span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => {
                                    setIsLoading(true);
                                    setPage((p) => p - 1);
                                }}
                                className="rounded-lg border border-gray-200 px-3 py-1 font-medium hover:bg-gray-50 disabled:opacity-50"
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
                                className="rounded-lg border border-gray-200 px-3 py-1 font-medium hover:bg-gray-50 disabled:opacity-50"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
