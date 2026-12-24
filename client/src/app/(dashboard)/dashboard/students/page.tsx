"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    GraduationCap,
    Pencil,
    Plus,
    Power,
    Search,
} from "lucide-react";

import StudentFormModal from "@/components/students/student-form-modal";
import StudentStatusDialog from "@/components/students/student-status-dialog";
import {
    fetchStudentFormOptions,
    fetchStudents,
} from "@/lib/students-api";
import type {
    ListStudentsParams,
    StudentFormOptions,
    StudentItem,
    StudentPaginationMeta,
} from "@/types/student";

const EMPTY_OPTIONS: StudentFormOptions = {
    studentUsers: [],
    classes: [],
    sections: [],
};

export default function StudentsPage() {
    const [students, setStudents] = useState<StudentItem[]>([]);
    const [pagination, setPagination] = useState<StudentPaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [options, setOptions] = useState<StudentFormOptions>(EMPTY_OPTIONS);

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [classId, setClassId] = useState("");
    const [sectionId, setSectionId] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
    const [sortBy, setSortBy] = useState<ListStudentsParams["sortBy"]>("createdAt");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [page, setPage] = useState(1);

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null);
    const [statusTarget, setStatusTarget] = useState<StudentItem | null>(null);

    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isCancelled = false;

        fetchStudentFormOptions()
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
                            : "Failed to load classes and sections."
                    );
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [refreshKey]);

    useEffect(() => {
        let isCancelled = false;

        fetchStudents({
            search: appliedSearch || undefined,
            classId: classId || undefined,
            sectionId: sectionId || undefined,
            status: statusFilter,
            page,
            limit: 10,
            sortBy,
            sortOrder,
        })
            .then((result) => {
                if (!isCancelled) {
                    setStudents(result.students);
                    setPagination(result.pagination);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load students."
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
    }, [appliedSearch, classId, sectionId, statusFilter, page, sortBy, sortOrder, refreshKey]);

    const filterSections = classId
        ? options.sections.filter((sec) => sec.classId === classId)
        : options.sections;

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setPage(1);
        setAppliedSearch(searchInput.trim());
    };

    const handleClassFilterChange = (nextClassId: string) => {
        setIsLoading(true);
        setClassId(nextClassId);
        setSectionId("");
        setPage(1);
    };

    const handleOpenCreate = () => {
        setFormMode("create");
        setEditingStudent(null);
        setIsFormOpen(true);
    };

    const handleOpenEdit = (student: StudentItem) => {
        setFormMode("edit");
        setEditingStudent(student);
        setIsFormOpen(true);
    };

    const handleMutationSuccess = (message: string) => {
        setSuccessMessage(message);
        setIsLoading(true);
        setRefreshKey((k) => k + 1);
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        Student Management
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Manage enrolled student profiles, class assignments, and account status.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                    <Plus className="h-4 w-4" />
                    Add Student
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

            {/* Search and Filters */}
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
                                placeholder="Search by name or Student ID..."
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
                            aria-label="Filter by class"
                            value={classId}
                            onChange={(e) => handleClassFilterChange(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="">All Classes</option>
                            {options.classes.map((cls) => (
                                <option key={cls.id} value={cls.id}>
                                    {cls.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <select
                            aria-label="Filter by section"
                            value={sectionId}
                            onChange={(e) => {
                                setSectionId(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="">All Sections</option>
                            {filterSections.map((sec) => (
                                <option key={sec.id} value={sec.id}>
                                    {sec.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <select
                            aria-label="Filter by status"
                            value={statusFilter}
                            onChange={(e) => {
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
                            aria-label="Sort students"
                            value={`${sortBy}:${sortOrder}`}
                            onChange={(e) => {
                                const [field, order] = e.target.value.split(":");
                                setSortBy(field as ListStudentsParams["sortBy"]);
                                setSortOrder(order as "asc" | "desc");
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="createdAt:desc">Newest First</option>
                            <option value="name:asc">Name (A-Z)</option>
                            <option value="studentId:asc">Student ID (Asc)</option>
                            <option value="rollNumber:asc">Roll Number (Asc)</option>
                            <option value="admissionDate:desc">Admission Date</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Students Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                {isLoading ? (
                    <div className="p-10 text-center text-sm text-gray-500">
                        Loading students...
                    </div>
                ) : students.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <GraduationCap className="h-10 w-10 text-gray-300" />
                        <h3 className="mt-3 text-base font-semibold text-gray-900">
                            No students found
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-gray-500">
                            No student profiles match your current filters. Add a new student profile or adjust your search.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3.5">Student</th>
                                    <th className="px-4 py-3.5">Student ID</th>
                                    <th className="px-4 py-3.5">Class</th>
                                    <th className="px-4 py-3.5">Section</th>
                                    <th className="px-4 py-3.5">Roll No.</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {students.map((student) => (
                                    <tr key={student.id} className="hover:bg-gray-50/70">
                                        <td className="px-4 py-3.5">
                                            <p className="font-medium text-gray-900">
                                                {student.name}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {student.email}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3.5 font-mono text-xs text-gray-700">
                                            {student.studentId}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {student.className ?? "—"}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {student.sectionName ?? "—"}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            #{student.rollNumber}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    student.isActive
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : "bg-gray-100 text-gray-600"
                                                }`}
                                            >
                                                {student.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Link
                                                    href={`/dashboard/students/${student.id}`}
                                                    title="View details"
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    View
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenEdit(student)}
                                                    title="Edit student"
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setStatusTarget(student)}
                                                    title={
                                                        student.isActive
                                                            ? "Deactivate student"
                                                            : "Activate student"
                                                    }
                                                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                                                        student.isActive
                                                            ? "border-red-200 text-red-700 hover:bg-red-50"
                                                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                                    }`}
                                                >
                                                    <Power className="h-3.5 w-3.5" />
                                                    {student.isActive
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

                {/* Pagination */}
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
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={pagination.page <= 1}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <ChevronLeft className="h-4 w-4" />
                                Previous
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setPage((p) =>
                                        Math.min(pagination.totalPages, p + 1)
                                    )
                                }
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

            <StudentFormModal
                isOpen={isFormOpen}
                mode={formMode}
                options={options}
                initialStudent={editingStudent}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleMutationSuccess}
            />

            <StudentStatusDialog
                student={statusTarget}
                onClose={() => setStatusTarget(null)}
                onSuccess={handleMutationSuccess}
            />
        </div>
    );
}
