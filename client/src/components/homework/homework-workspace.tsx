"use client";

import { useEffect, useState } from "react";
import {
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    FileEdit,
    Pencil,
    Plus,
    Search,
    Send,
    Trash2,
    Users,
} from "lucide-react";

import HomeworkDeleteDialog from "@/components/homework/homework-delete-dialog";
import HomeworkFormModal from "@/components/homework/homework-form-modal";
import HomeworkSubmissionsModal from "@/components/homework/homework-submissions-modal";
import HomeworkSubmitModal from "@/components/homework/homework-submit-modal";
import { authClient } from "@/lib/auth-client";
import {
    fetchHomeworkFormOptions,
    fetchHomeworkList,
} from "@/lib/homework-api";
import { isUserRole } from "@/types/dashboard";
import type {
    HomeworkFormOptions,
    HomeworkItem,
    HomeworkPaginationMeta,
    ListHomeworkParams,
} from "@/types/homework";

const EMPTY_OPTIONS: HomeworkFormOptions = {
    classes: [],
    sections: [],
    subjects: [],
    teachers: [],
    assignments: [],
    children: [],
};

export default function HomeworkWorkspace() {
    const { data: session } = authClient.useSession();
    const userRole = isUserRole(session?.user.role) ? session.user.role : null;
    const isAdmin = userRole === "admin";
    const canManage = userRole === "admin" || userRole === "teacher";

    const [homeworkList, setHomeworkList] = useState<HomeworkItem[]>([]);
    const [pagination, setPagination] = useState<HomeworkPaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [options, setOptions] = useState<HomeworkFormOptions>(EMPTY_OPTIONS);

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [classFilter, setClassFilter] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");
    const [subjectFilter, setSubjectFilter] = useState("");
    const [studentFilter, setStudentFilter] = useState("");
    const [statusFilter, setStatusFilter] =
        useState<ListHomeworkParams["status"]>("all");
    const [sortBy, setSortBy] =
        useState<ListHomeworkParams["sortBy"]>("dueDate");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingHomework, setEditingHomework] = useState<HomeworkItem | null>(
        null
    );
    const [deleteTarget, setDeleteTarget] = useState<HomeworkItem | null>(null);
    const [submissionsTarget, setSubmissionsTarget] =
        useState<HomeworkItem | null>(null);
    const [submitTarget, setSubmitTarget] = useState<HomeworkItem | null>(null);

    useEffect(() => {
        let isCancelled = false;

        fetchHomeworkFormOptions()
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
                            : "Failed to load homework options."
                    );
                }
            });

        return () => {
            isCancelled = true;
        };
    }, []);

    useEffect(() => {
        let isCancelled = false;

        fetchHomeworkList({
            search: appliedSearch || undefined,
            classId: classFilter || undefined,
            sectionId: sectionFilter || undefined,
            subjectId: subjectFilter || undefined,
            studentId: studentFilter || undefined,
            status: statusFilter,
            page,
            limit: 10,
            sortBy,
            sortOrder,
        })
            .then((result) => {
                if (!isCancelled) {
                    setHomeworkList(result.homework);
                    setPagination(result.pagination);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load homework."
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
        studentFilter,
        statusFilter,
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
                        Homework
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        {canManage
                            ? "Create homework assignments and review student submissions."
                            : userRole === "student"
                              ? "View your assigned homework and submit responses before the due date."
                              : "Monitor homework assignments and submission status for your linked children."}
                    </p>
                </div>

                {canManage && (
                    <button
                        type="button"
                        onClick={() => {
                            setFormMode("create");
                            setEditingHomework(null);
                            setIsFormOpen(true);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                        <Plus className="h-4 w-4" />
                        Assign Homework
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
                                placeholder="Search title or instructions..."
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
                        </>
                    )}

                    <div className="md:col-span-2">
                        <select
                            aria-label="Filter by status"
                            value={statusFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setStatusFilter(
                                    e.target.value as ListHomeworkParams["status"]
                                );
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Status</option>
                            <option value="upcoming">Upcoming</option>
                            <option value="overdue">Overdue</option>
                            {userRole === "student" && (
                                <>
                                    <option value="submitted">Submitted</option>
                                    <option value="pending">Pending</option>
                                </>
                            )}
                        </select>
                    </div>
                </div>

                <div className="mt-3 flex justify-end">
                    <select
                        aria-label="Sort homework"
                        value={`${sortBy}:${sortOrder}`}
                        onChange={(e) => {
                            const [field, order] = e.target.value.split(":");
                            setIsLoading(true);
                            setSortBy(field as ListHomeworkParams["sortBy"]);
                            setSortOrder(order as "asc" | "desc");
                            setPage(1);
                        }}
                        className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 outline-none focus:border-blue-500"
                    >
                        <option value="dueDate:asc">Due Date (Soonest)</option>
                        <option value="dueDate:desc">Due Date (Latest)</option>
                        <option value="createdAt:desc">Recently Created</option>
                        <option value="title:asc">Title (A-Z)</option>
                    </select>
                </div>
            </div>

            {/* Homework List */}
            {isLoading ? (
                <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
                    Loading homework...
                </div>
            ) : homeworkList.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                    <FileEdit className="h-10 w-10 text-gray-300" />
                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                        No homework found
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-gray-500">
                        No homework assignments match your current filters.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {homeworkList.map((hw) => {
                        const isSubmitted = Boolean(hw.mySubmission);

                        return (
                            <article
                                key={hw.id}
                                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {hw.subjectName && (
                                                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                                    {hw.subjectName}
                                                    {hw.subjectCode
                                                        ? ` (${hw.subjectCode})`
                                                        : ""}
                                                </span>
                                            )}
                                            {hw.className && (
                                                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                                                    {hw.className}
                                                    {hw.sectionName
                                                        ? ` - ${hw.sectionName}`
                                                        : ""}
                                                </span>
                                            )}
                                            {userRole === "student" && (
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                        isSubmitted
                                                            ? "bg-emerald-50 text-emerald-700"
                                                            : hw.isOverdue
                                                              ? "bg-rose-50 text-rose-700"
                                                              : "bg-amber-50 text-amber-700"
                                                    }`}
                                                >
                                                    {isSubmitted ? (
                                                        <>
                                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                                            Submitted
                                                        </>
                                                    ) : hw.isOverdue ? (
                                                        <>
                                                            <Clock className="h-3.5 w-3.5" />
                                                            Overdue
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Clock className="h-3.5 w-3.5" />
                                                            Pending
                                                        </>
                                                    )}
                                                </span>
                                            )}
                                            {userRole !== "student" &&
                                                hw.isOverdue && (
                                                    <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                                                        Overdue
                                                    </span>
                                                )}
                                        </div>

                                        <h3 className="mt-2 text-lg font-semibold text-gray-900">
                                            {hw.title}
                                        </h3>

                                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="h-3.5 w-3.5" />
                                                Assigned: {hw.assignedDateKey}
                                            </span>
                                            <span className="inline-flex items-center gap-1 font-medium text-gray-700">
                                                <Calendar className="h-3.5 w-3.5" />
                                                Due: {hw.dueDateKey}
                                            </span>
                                            {hw.teacherName && (
                                                <span>
                                                    Teacher: {hw.teacherName}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {canManage && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSubmissionsTarget(hw)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                                                >
                                                    <Users className="h-3.5 w-3.5" />
                                                    Submissions (
                                                    {hw.submissionCount})
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setFormMode("edit");
                                                        setEditingHomework(hw);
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
                                                        setDeleteTarget(hw)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Delete
                                                </button>
                                            </>
                                        )}

                                        {userRole === "student" &&
                                            (!isSubmitted ||
                                                (!hw.isOverdue &&
                                                    hw.mySubmission
                                                        ?.evaluationStatus !==
                                                        "evaluated")) && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSubmitTarget(hw)
                                                    }
                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                                                >
                                                    <Send className="h-3.5 w-3.5" />
                                                    {hw.mySubmission
                                                        ?.evaluationStatus ===
                                                    "returned"
                                                        ? "Resubmit Homework"
                                                        : isSubmitted
                                                          ? "Update Submission"
                                                          : "Submit Homework"}
                                                </button>
                                            )}
                                    </div>
                                </div>

                                <p className="mt-3 whitespace-pre-line text-sm text-gray-700">
                                    {hw.description}
                                </p>

                                {userRole === "student" && hw.mySubmission && (
                                    <div className="mt-4 rounded-lg border border-emerald-100 bg-emerald-50/50 p-3 text-sm">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                                                Your Submission
                                                {hw.mySubmission.submittedAt &&
                                                    ` • ${new Date(
                                                        hw.mySubmission
                                                            .submittedAt
                                                    ).toLocaleDateString()}`}
                                            </p>
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    hw.mySubmission
                                                        .evaluationStatus ===
                                                    "evaluated"
                                                        ? "bg-emerald-100 text-emerald-800"
                                                        : hw.mySubmission
                                                                .evaluationStatus ===
                                                            "returned"
                                                          ? "bg-amber-100 text-amber-800"
                                                          : "bg-gray-100 text-gray-700"
                                                }`}
                                            >
                                                {hw.mySubmission
                                                    .evaluationStatus ===
                                                "evaluated"
                                                    ? "Evaluated"
                                                    : hw.mySubmission
                                                            .evaluationStatus ===
                                                        "returned"
                                                      ? "Returned for Revision"
                                                      : "Pending Evaluation"}
                                            </span>
                                        </div>
                                        <p className="mt-1 whitespace-pre-line text-gray-800">
                                            {hw.mySubmission.content}
                                        </p>
                                        {(hw.mySubmission.evaluationStatus ===
                                            "evaluated" ||
                                            hw.mySubmission.evaluationStatus ===
                                                "returned") && (
                                            <div className="mt-2.5 border-t border-emerald-200/70 pt-2.5 text-xs text-gray-700">
                                                {hw.mySubmission
                                                    .evaluationStatus ===
                                                    "evaluated" &&
                                                    hw.mySubmission.marks !==
                                                        null &&
                                                    hw.mySubmission.maxMarks !==
                                                        null && (
                                                        <p className="font-semibold text-emerald-800">
                                                            Marks:{" "}
                                                            {
                                                                hw.mySubmission
                                                                    .marks
                                                            }{" "}
                                                            /{" "}
                                                            {
                                                                hw.mySubmission
                                                                    .maxMarks
                                                            }
                                                            {hw.mySubmission
                                                                .percentage !==
                                                            null
                                                                ? ` (${hw.mySubmission.percentage}%)`
                                                                : ""}
                                                        </p>
                                                    )}
                                                {hw.mySubmission.feedback && (
                                                    <p className="mt-1 text-gray-700">
                                                        Teacher Feedback:{" "}
                                                        {
                                                            hw.mySubmission
                                                                .feedback
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {userRole === "parent" &&
                                    hw.childSubmissions &&
                                    hw.childSubmissions.length > 0 && (
                                        <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
                                            {hw.childSubmissions.map((cs) => (
                                                <div
                                                    key={cs.studentId}
                                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs"
                                                >
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-semibold text-gray-900">
                                                            {cs.studentName}
                                                        </span>
                                                        <span
                                                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-medium ${
                                                                cs.evaluationStatus ===
                                                                "evaluated"
                                                                    ? "bg-emerald-100 text-emerald-800"
                                                                    : cs.evaluationStatus ===
                                                                        "returned"
                                                                      ? "bg-amber-100 text-amber-800"
                                                                      : cs.isSubmitted
                                                                        ? "bg-blue-50 text-blue-700"
                                                                        : hw.isOverdue
                                                                          ? "bg-rose-50 text-rose-700"
                                                                          : "bg-amber-50 text-amber-700"
                                                            }`}
                                                        >
                                                            {cs.evaluationStatus ===
                                                            "evaluated"
                                                                ? "Evaluated"
                                                                : cs.evaluationStatus ===
                                                                    "returned"
                                                                  ? "Returned"
                                                                  : cs.isSubmitted
                                                                    ? "Submitted (Pending)"
                                                                    : hw.isOverdue
                                                                      ? "Overdue"
                                                                      : "Pending"}
                                                        </span>
                                                        {cs.evaluationStatus ===
                                                            "evaluated" &&
                                                            cs.marks !== null &&
                                                            cs.maxMarks !==
                                                                null && (
                                                                <span className="font-semibold text-emerald-700">
                                                                    {cs.marks} /{" "}
                                                                    {
                                                                        cs.maxMarks
                                                                    }
                                                                    {cs.percentage !==
                                                                    null
                                                                        ? ` (${cs.percentage}%)`
                                                                        : ""}
                                                                </span>
                                                            )}
                                                    </div>
                                                    {cs.feedback && (
                                                        <span className="text-gray-600">
                                                            Feedback:{" "}
                                                            {cs.feedback}
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                            </article>
                        );
                    })}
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

            <HomeworkFormModal
                isOpen={isFormOpen}
                mode={formMode}
                isAdmin={isAdmin}
                options={options}
                initialHomework={editingHomework}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleMutationSuccess}
            />

            <HomeworkDeleteDialog
                homework={deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onSuccess={handleMutationSuccess}
            />

            <HomeworkSubmissionsModal
                homework={submissionsTarget}
                onClose={() => setSubmissionsTarget(null)}
            />

            <HomeworkSubmitModal
                homework={submitTarget}
                onClose={() => setSubmitTarget(null)}
                onSuccess={handleMutationSuccess}
            />
        </div>
    );
}
