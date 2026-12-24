"use client";

import { useEffect, useState } from "react";
import {
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Pencil,
    Plus,
    Search,
    Trash2,
} from "lucide-react";

import AssignmentDeleteDialog from "@/components/teacher-assignments/assignment-delete-dialog";
import AssignmentFormModal from "@/components/teacher-assignments/assignment-form-modal";
import {
    fetchAssignmentFormOptions,
    fetchTeacherAssignments,
} from "@/lib/teacher-assignments-api";
import type {
    ListTeacherAssignmentsParams,
    TeacherAssignmentFormOptions,
    TeacherAssignmentItem,
    TeacherPaginationMeta,
} from "@/types/teacher";

const EMPTY_OPTIONS: TeacherAssignmentFormOptions = {
    teachers: [],
    classes: [],
    sections: [],
    subjects: [],
};

export default function TeacherAssignmentsPage() {
    const [assignments, setAssignments] = useState<TeacherAssignmentItem[]>([]);
    const [pagination, setPagination] = useState<TeacherPaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [options, setOptions] =
        useState<TeacherAssignmentFormOptions>(EMPTY_OPTIONS);

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [teacherFilter, setTeacherFilter] = useState("");
    const [classFilter, setClassFilter] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");
    const [subjectFilter, setSubjectFilter] = useState("");
    const [sortBy, setSortBy] =
        useState<ListTeacherAssignmentsParams["sortBy"]>("createdAt");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingAssignment, setEditingAssignment] =
        useState<TeacherAssignmentItem | null>(null);
    const [deleteTarget, setDeleteTarget] =
        useState<TeacherAssignmentItem | null>(null);

    useEffect(() => {
        let isCancelled = false;

        fetchAssignmentFormOptions()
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
                            : "Failed to load assignment options."
                    );
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [refreshKey]);

    useEffect(() => {
        let isCancelled = false;

        fetchTeacherAssignments({
            search: appliedSearch || undefined,
            teacherId: teacherFilter || undefined,
            classId: classFilter || undefined,
            sectionId: sectionFilter || undefined,
            subjectId: subjectFilter || undefined,
            page,
            limit: 10,
            sortBy,
            sortOrder,
        })
            .then((result) => {
                if (!isCancelled) {
                    setAssignments(result.assignments);
                    setPagination(result.pagination);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load teacher assignments."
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
        teacherFilter,
        classFilter,
        sectionFilter,
        subjectFilter,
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

    const handleClassFilterChange = (nextClassId: string) => {
        setIsLoading(true);
        setClassFilter(nextClassId);
        setSectionFilter("");
        setPage(1);
    };

    const handleOpenCreate = () => {
        setFormMode("create");
        setEditingAssignment(null);
        setIsFormOpen(true);
    };

    const handleOpenEdit = (item: TeacherAssignmentItem) => {
        setFormMode("edit");
        setEditingAssignment(item);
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
                        Teacher Assignments
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Assign teachers to classes, sections, and curriculum subjects.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                    <Plus className="h-4 w-4" />
                    Assign Teacher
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
                        className="flex gap-2 md:col-span-4"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search teacher, class, subject..."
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
                            aria-label="Filter by teacher"
                            value={teacherFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setTeacherFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="">All Teachers</option>
                            {options.teachers.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <select
                            aria-label="Filter by class"
                            value={classFilter}
                            onChange={(e) =>
                                handleClassFilterChange(e.target.value)
                            }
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
                </div>

                <div className="mt-3 flex justify-end">
                    <select
                        aria-label="Sort assignments"
                        value={`${sortBy}:${sortOrder}`}
                        onChange={(e) => {
                            const [field, order] = e.target.value.split(":");
                            setIsLoading(true);
                            setSortBy(
                                field as ListTeacherAssignmentsParams["sortBy"]
                            );
                            setSortOrder(order as "asc" | "desc");
                            setPage(1);
                        }}
                        className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 outline-none focus:border-blue-500"
                    >
                        <option value="createdAt:desc">Newest First</option>
                        <option value="teacherName:asc">Teacher (A-Z)</option>
                        <option value="className:asc">Class (A-Z)</option>
                        <option value="subjectName:asc">Subject (A-Z)</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                {isLoading ? (
                    <div className="p-10 text-center text-sm text-gray-500">
                        Loading teacher assignments...
                    </div>
                ) : assignments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <ClipboardList className="h-10 w-10 text-gray-300" />
                        <h3 className="mt-3 text-base font-semibold text-gray-900">
                            No teacher assignments found
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-gray-500">
                            Assign a teacher to a class, section, and subject to get started.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3.5">Teacher</th>
                                    <th className="px-4 py-3.5">Class</th>
                                    <th className="px-4 py-3.5">Section</th>
                                    <th className="px-4 py-3.5">Subject</th>
                                    <th className="px-4 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {assignments.map((item) => (
                                    <tr key={item.id} className="hover:bg-gray-50/70">
                                        <td className="px-4 py-3.5">
                                            <p className="font-medium text-gray-900">
                                                {item.teacherName ?? "Unknown Teacher"}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {item.teacherEmployeeId ?? "—"}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {item.className ?? "—"}
                                            {item.academicYear
                                                ? ` (${item.academicYear})`
                                                : ""}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {item.sectionName ?? "—"}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span className="font-medium text-gray-900">
                                                {item.subjectName ?? "—"}
                                            </span>
                                            {item.subjectCode && (
                                                <span className="ml-1.5 rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-600">
                                                    {item.subjectCode}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenEdit(item)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTarget(item)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Remove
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

            <AssignmentFormModal
                isOpen={isFormOpen}
                mode={formMode}
                options={options}
                initialAssignment={editingAssignment}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleMutationSuccess}
            />

            <AssignmentDeleteDialog
                assignment={deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onSuccess={handleMutationSuccess}
            />
        </div>
    );
}
