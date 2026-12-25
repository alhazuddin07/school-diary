"use client";

import { useEffect, useState } from "react";
import {
    Award,
    Calendar,
    CheckCircle2,
    FileSpreadsheet,
    Pencil,
    Plus,
    Search,
    Trash2,
} from "lucide-react";

import {
    deleteExam,
    fetchExamFormOptions,
    fetchExamsList,
    publishExam,
} from "@/lib/exams-api";
import {
    EXAM_STATUSES,
    EXAM_TYPES,
    EXAM_TYPE_LABELS,
    type ExamFormOptions,
    type ExamItem,
    type ListExamsParams,
} from "@/types/exams";
import type { UserRole } from "@/types/dashboard";
import ExamFormModal from "./exam-form-modal";
import ExamMarksModal from "./exam-marks-modal";

interface ExamsWorkspaceProps {
    userRole: UserRole;
}

const STATUS_BADGES: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700",
    scheduled: "bg-blue-50 text-blue-700",
    published: "bg-emerald-50 text-emerald-700",
};

export default function ExamsWorkspace({ userRole }: ExamsWorkspaceProps) {
    const isAdmin = userRole === "admin";
    const canEnterMarks = userRole === "admin" || userRole === "teacher";

    const [exams, setExams] = useState<ExamItem[]>([]);
    const [options, setOptions] = useState<ExamFormOptions>({
        classes: [],
        sections: [],
        subjects: [],
        children: [],
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    const [search, setSearch] = useState("");
    const [examType, setExamType] =
        useState<ListExamsParams["examType"]>("all");
    const [statusFilter, setStatusFilter] =
        useState<ListExamsParams["status"]>("all");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [total, setTotal] = useState(0);
    const [refreshTick, setRefreshTick] = useState(0);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingExam, setEditingExam] = useState<ExamItem | null>(null);
    const [marksTarget, setMarksTarget] = useState<ExamItem | null>(null);

    useEffect(() => {
        let isCancelled = false;

        fetchExamsList({
            search: search.trim() || undefined,
            examType,
            status: statusFilter,
            page,
            limit: 10,
            sortBy: "examDate",
            sortOrder: "asc",
        })
            .then((res) => {
                if (!isCancelled) {
                    setExams(res.exams);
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
                            : "Failed to load exams."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) setIsLoading(false);
            });

        return () => {
            isCancelled = true;
        };
    }, [search, examType, statusFilter, page, refreshTick]);

    useEffect(() => {
        if (!canEnterMarks) return;
        fetchExamFormOptions()
            .then(setOptions)
            .catch(() => {
                // Non-blocking
            });
    }, [canEnterMarks]);

    const handleSuccess = (message: string) => {
        setFeedback(message);
        setIsLoading(true);
        setRefreshTick((t) => t + 1);
    };

    const handlePublish = async (exam: ExamItem) => {
        try {
            await publishExam(exam.id);
            handleSuccess(`Published results for "${exam.title}".`);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to publish exam."
            );
        }
    };

    const handleDelete = async (exam: ExamItem) => {
        try {
            await deleteExam(exam.id);
            handleSuccess(`Deleted "${exam.title}".`);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to delete exam."
            );
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        Exam & Result Management
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        {isAdmin
                            ? "Create exams, assign subjects, enter marks, and publish results."
                            : canEnterMarks
                              ? "View assigned exams and enter student marks."
                              : "View scheduled and published exams for your class."}
                    </p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={() => {
                            setFormMode("create");
                            setEditingExam(null);
                            setIsFormOpen(true);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                    >
                        <Plus className="h-4 w-4" />
                        Create Exam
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
                    <div className="relative md:col-span-6">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search exam title..."
                            value={search}
                            onChange={(e) => {
                                setIsLoading(true);
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>
                    <div className="md:col-span-3">
                        <select
                            aria-label="Filter by exam type"
                            value={examType}
                            onChange={(e) => {
                                setIsLoading(true);
                                setExamType(
                                    e.target.value as ListExamsParams["examType"]
                                );
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Types</option>
                            {EXAM_TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {EXAM_TYPE_LABELS[t]}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="md:col-span-3">
                        <select
                            aria-label="Filter by status"
                            value={statusFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setStatusFilter(
                                    e.target.value as ListExamsParams["status"]
                                );
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Status</option>
                            {EXAM_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                    {st.charAt(0).toUpperCase() + st.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
                    Loading exams...
                </div>
            ) : exams.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                    <Award className="h-10 w-10 text-gray-300" />
                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                        No exams found
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-gray-500">
                        No exams match your current filters.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {exams.map((exam) => (
                        <article
                            key={exam.id}
                            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
                                            {EXAM_TYPE_LABELS[exam.examType]}
                                        </span>
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                                                STATUS_BADGES[exam.status] ??
                                                "bg-gray-100 text-gray-700"
                                            }`}
                                        >
                                            {exam.status}
                                        </span>
                                        {exam.className && (
                                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                                                {exam.className}
                                                {exam.sectionName
                                                    ? ` - ${exam.sectionName}`
                                                    : ""}
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="mt-2 text-lg font-semibold text-gray-900">
                                        {exam.title}
                                    </h3>

                                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="h-3.5 w-3.5" />
                                            Date: {exam.examDateKey}
                                        </span>
                                        <span>
                                            Total: {exam.totalMarks} • Pass:{" "}
                                            {exam.passMarks}
                                        </span>
                                        <span>
                                            Results Recorded: {exam.resultsCount}
                                        </span>
                                    </div>

                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        {exam.subjects.map((sub) => (
                                            <span
                                                key={sub.id}
                                                className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700"
                                            >
                                                {sub.name} ({sub.code})
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                    {canEnterMarks && (
                                        <button
                                            type="button"
                                            onClick={() => setMarksTarget(exam)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                                        >
                                            <FileSpreadsheet className="h-3.5 w-3.5" />
                                            Enter Marks
                                        </button>
                                    )}

                                    {isAdmin && (
                                        <>
                                            {exam.status !== "published" && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handlePublish(exam)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                                                >
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    Publish Results
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setFormMode("edit");
                                                    setEditingExam(exam);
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
                                                    void handleDelete(exam)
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

            <ExamFormModal
                isOpen={isFormOpen}
                mode={formMode}
                exam={editingExam}
                options={options}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleSuccess}
            />

            <ExamMarksModal
                exam={marksTarget}
                onClose={() => setMarksTarget(null)}
                onUpdated={() => setRefreshTick((t) => t + 1)}
            />
        </div>
    );
}
