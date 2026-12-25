"use client";

import { useEffect, useState } from "react";
import {
    BookOpen,
    ChevronLeft,
    ChevronRight,
    Eye,
    Pencil,
    Plus,
    Power,
    Search,
    Trash2,
} from "lucide-react";

import SubjectDeleteDialog from "@/components/subjects/subject-delete-dialog";
import SubjectDetailsModal from "@/components/subjects/subject-details-modal";
import SubjectFormModal from "@/components/subjects/subject-form-modal";
import SubjectStatusDialog from "@/components/subjects/subject-status-dialog";
import { fetchClasses } from "@/lib/classes-api";
import { fetchSubjects } from "@/lib/subjects-api";
import type { ClassItem } from "@/types/academic";
import type {
    ListSubjectsParams,
    SubjectItem,
    SubjectPaginationMeta,
} from "@/types/subject";

export default function SubjectsPage() {
    const [subjects, setSubjects] = useState<SubjectItem[]>([]);
    const [classes, setClasses] = useState<ClassItem[]>([]);
    const [isLoadingClasses, setIsLoadingClasses] = useState(true);
    const [pagination, setPagination] = useState<SubjectPaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [classFilter, setClassFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
    const [sortBy, setSortBy] = useState<ListSubjectsParams["sortBy"]>("name");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
    const [page, setPage] = useState(1);

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);
    const [detailsSubjectId, setDetailsSubjectId] = useState<string | null>(null);
    const [statusTarget, setStatusTarget] = useState<SubjectItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<SubjectItem | null>(null);

    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isCancelled = false;

        fetchClasses({
            status: "active",
            page: 1,
            limit: 100,
            sortBy: "name",
            sortOrder: "asc",
        })
            .then((result) => {
                if (!isCancelled) {
                    setClasses(result.classes);
                }
            })
            .catch(() => {
                // Non-blocking: class dropdown/badges degrade gracefully
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoadingClasses(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, []);

    useEffect(() => {
        let isCancelled = false;

        fetchSubjects({
            search: appliedSearch || undefined,
            classId: classFilter || undefined,
            status: statusFilter,
            page,
            limit: 10,
            sortBy,
            sortOrder,
        })
            .then((result) => {
                if (!isCancelled) {
                    setSubjects(result.subjects);
                    setPagination(result.pagination);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load subjects."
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
    }, [appliedSearch, classFilter, statusFilter, page, sortBy, sortOrder, refreshKey]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setPage(1);
        setAppliedSearch(searchInput.trim());
    };

    const handleOpenCreate = () => {
        setFormMode("create");
        setEditingSubject(null);
        setIsFormOpen(true);
    };

    const handleOpenEdit = (item: SubjectItem) => {
        setFormMode("edit");
        setEditingSubject(item);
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
                        Subject Management
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Create and manage curriculum subjects and subject codes.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                    <Plus className="h-4 w-4" />
                    Add Subject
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
                        className="flex gap-2 md:col-span-5"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search by subject name or code..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 py-2 pr-3 pl-9 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                        <button
                            type="submit"
                            className="rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800"
                        >
                            Search
                        </button>
                    </form>

                    <div className="md:col-span-3">
                        <select
                            aria-label="Filter by class"
                            value={classFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setClassFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="">All Classes</option>
                            {classes.map((cls) => (
                                <option key={cls.id} value={cls.id}>
                                    {cls.name} ({cls.academicYear})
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
                                    e.target.value as "all" | "active" | "inactive"
                                );
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Status</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <select
                            aria-label="Sort subjects"
                            value={`${sortBy}:${sortOrder}`}
                            onChange={(e) => {
                                const [field, order] = e.target.value.split(":");
                                setIsLoading(true);
                                setSortBy(field as ListSubjectsParams["sortBy"]);
                                setSortOrder(order as "asc" | "desc");
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="name:asc">Name (A-Z)</option>
                            <option value="name:desc">Name (Z-A)</option>
                            <option value="code:asc">Code (A-Z)</option>
                            <option value="createdAt:desc">Recently Added</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                {isLoading ? (
                    <div className="p-10 text-center text-sm text-gray-500">
                        Loading subjects...
                    </div>
                ) : subjects.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <BookOpen className="h-10 w-10 text-gray-300" />
                        <h3 className="mt-3 text-base font-semibold text-gray-900">
                            No subjects found
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-gray-500">
                            Add a curriculum subject to use in teacher assignments, homework, and exams.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3.5">Subject Name</th>
                                    <th className="px-4 py-3.5">Code</th>
                                    <th className="px-4 py-3.5">Assigned Classes</th>
                                    <th className="px-4 py-3.5">Assignments</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {subjects.map((subject) => (
                                    <tr key={subject.id} className="hover:bg-gray-50/70">
                                        <td className="px-4 py-3.5 font-medium text-gray-900">
                                            {subject.name}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono text-xs text-gray-700">
                                            {subject.code}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            {subject.classes.length === 0 ? (
                                                <span className="text-xs text-gray-400">
                                                    No classes assigned
                                                </span>
                                            ) : (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {subject.classes.map((cls) => (
                                                        <span
                                                            key={cls.id}
                                                            className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                                                        >
                                                            {cls.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {subject.assignmentCount}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    subject.isActive
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : "bg-gray-100 text-gray-600"
                                                }`}
                                            >
                                                {subject.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDetailsSubjectId(
                                                            subject.id
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    Details
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenEdit(subject)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setStatusTarget(subject)}
                                                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                                                        subject.isActive
                                                            ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                                    }`}
                                                >
                                                    <Power className="h-3.5 w-3.5" />
                                                    {subject.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTarget(subject)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {pagination.total > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-600">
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
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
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
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Next
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <SubjectFormModal
                isOpen={isFormOpen}
                mode={formMode}
                initialSubject={editingSubject}
                classes={classes}
                isLoadingClasses={isLoadingClasses}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleMutationSuccess}
            />

            <SubjectStatusDialog
                subject={statusTarget}
                onClose={() => setStatusTarget(null)}
                onSuccess={handleMutationSuccess}
            />

            <SubjectDeleteDialog
                subject={deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onSuccess={handleMutationSuccess}
            />

            <SubjectDetailsModal
                subjectId={detailsSubjectId}
                onClose={() => setDetailsSubjectId(null)}
            />
        </div>
    );
}
