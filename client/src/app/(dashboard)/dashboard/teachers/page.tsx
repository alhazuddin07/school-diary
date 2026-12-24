"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    Pencil,
    Plus,
    Power,
    Search,
    UserCheck,
} from "lucide-react";

import TeacherFormModal from "@/components/teachers/teacher-form-modal";
import TeacherStatusDialog from "@/components/teachers/teacher-status-dialog";
import {
    fetchTeacherFormOptions,
    fetchTeachers,
} from "@/lib/teachers-api";
import type {
    EmploymentStatus,
    ListTeachersParams,
    TeacherFormOptions,
    TeacherItem,
    TeacherPaginationMeta,
} from "@/types/teacher";

const EMPTY_OPTIONS: TeacherFormOptions = {
    teacherUsers: [],
};

const EMPLOYMENT_LABELS: Record<EmploymentStatus, string> = {
    "full-time": "Full-time",
    "part-time": "Part-time",
    contract: "Contract",
};

export default function TeachersPage() {
    const [teachers, setTeachers] = useState<TeacherItem[]>([]);
    const [pagination, setPagination] = useState<TeacherPaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [options, setOptions] = useState<TeacherFormOptions>(EMPTY_OPTIONS);

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
    const [employmentFilter, setEmploymentFilter] = useState<"all" | EmploymentStatus>("all");
    const [sortBy, setSortBy] = useState<ListTeachersParams["sortBy"]>("createdAt");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingTeacher, setEditingTeacher] = useState<TeacherItem | null>(null);
    const [statusTarget, setStatusTarget] = useState<TeacherItem | null>(null);

    useEffect(() => {
        let isCancelled = false;

        fetchTeacherFormOptions()
            .then((formOptions) => {
                if (!isCancelled) {
                    setOptions(formOptions);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load teacher user options."
                    );
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [refreshKey]);

    useEffect(() => {
        let isCancelled = false;

        fetchTeachers({
            search: appliedSearch || undefined,
            status: statusFilter,
            employmentStatus: employmentFilter,
            page,
            limit: 10,
            sortBy,
            sortOrder,
        })
            .then((result) => {
                if (!isCancelled) {
                    setTeachers(result.teachers);
                    setPagination(result.pagination);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load teachers."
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
        statusFilter,
        employmentFilter,
        page,
        sortBy,
        sortOrder,
        refreshKey,
    ]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setPage(1);
        setAppliedSearch(searchInput.trim());
    };

    const handleOpenCreate = () => {
        setFormMode("create");
        setEditingTeacher(null);
        setIsFormOpen(true);
    };

    const handleOpenEdit = (teacher: TeacherItem) => {
        setFormMode("edit");
        setEditingTeacher(teacher);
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
                        Teacher Management
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Manage teacher profiles, employment details, and account status.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <Link
                        href="/dashboard/teacher-assignments"
                        className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                        Manage Assignments
                    </Link>
                    <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                        <Plus className="h-4 w-4" />
                        Add Teacher
                    </button>
                </div>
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
                                placeholder="Search by name, Employee ID, designation..."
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

                    <div className="md:col-span-3">
                        <select
                            aria-label="Filter by employment status"
                            value={employmentFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setEmploymentFilter(
                                    e.target.value as "all" | EmploymentStatus
                                );
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Employment Types</option>
                            <option value="full-time">Full-time</option>
                            <option value="part-time">Part-time</option>
                            <option value="contract">Contract</option>
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <select
                            aria-label="Sort teachers"
                            value={`${sortBy}:${sortOrder}`}
                            onChange={(e) => {
                                const [field, order] = e.target.value.split(":");
                                setIsLoading(true);
                                setSortBy(field as ListTeachersParams["sortBy"]);
                                setSortOrder(order as "asc" | "desc");
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="createdAt:desc">Newest First</option>
                            <option value="name:asc">Name (A-Z)</option>
                            <option value="employeeId:asc">Employee ID</option>
                            <option value="joiningDate:desc">Joining Date</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                {isLoading ? (
                    <div className="p-10 text-center text-sm text-gray-500">
                        Loading teachers...
                    </div>
                ) : teachers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <UserCheck className="h-10 w-10 text-gray-300" />
                        <h3 className="mt-3 text-base font-semibold text-gray-900">
                            No teachers found
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-gray-500">
                            Add a teacher profile linked to an existing teacher user account or adjust your filters.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3.5">Teacher</th>
                                    <th className="px-4 py-3.5">Employee ID</th>
                                    <th className="px-4 py-3.5">Designation</th>
                                    <th className="px-4 py-3.5">Employment</th>
                                    <th className="px-4 py-3.5">Assignments</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {teachers.map((teacher) => (
                                    <tr key={teacher.id} className="hover:bg-gray-50/70">
                                        <td className="px-4 py-3.5">
                                            <p className="font-medium text-gray-900">
                                                {teacher.name}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {teacher.email}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3.5 font-mono text-xs text-gray-700">
                                            {teacher.employeeId}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {teacher.designation ?? "—"}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {EMPLOYMENT_LABELS[teacher.employmentStatus]}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {teacher.assignmentCount}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    teacher.isActive
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : "bg-gray-100 text-gray-600"
                                                }`}
                                            >
                                                {teacher.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Link
                                                    href={`/dashboard/teachers/${teacher.id}`}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    View
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenEdit(teacher)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setStatusTarget(teacher)}
                                                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                                                        teacher.isActive
                                                            ? "border-red-200 text-red-700 hover:bg-red-50"
                                                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                                    }`}
                                                >
                                                    <Power className="h-3.5 w-3.5" />
                                                    {teacher.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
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

            <TeacherFormModal
                isOpen={isFormOpen}
                mode={formMode}
                options={options}
                initialTeacher={editingTeacher}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleMutationSuccess}
            />

            <TeacherStatusDialog
                teacher={statusTarget}
                onClose={() => setStatusTarget(null)}
                onSuccess={handleMutationSuccess}
            />
        </div>
    );
}
