"use client";

import { useEffect, useState } from "react";
import {
    ChevronLeft,
    ChevronRight,
    Layers,
    Pencil,
    Plus,
    Power,
    Search,
} from "lucide-react";

import SectionFormModal from "@/components/sections/section-form-modal";
import SectionStatusDialog from "@/components/sections/section-status-dialog";
import { fetchClasses } from "@/lib/classes-api";
import { fetchSections } from "@/lib/sections-api";
import type {
    AcademicPaginationMeta,
    ClassItem,
    ListSectionsParams,
    SectionItem,
} from "@/types/academic";

export default function SectionsPage() {
    const [sections, setSections] = useState<SectionItem[]>([]);
    const [classes, setClasses] = useState<ClassItem[]>([]);
    const [pagination, setPagination] = useState<AcademicPaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [classFilter, setClassFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
    const [sortBy, setSortBy] = useState<ListSectionsParams["sortBy"]>("name");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
    const [page, setPage] = useState(1);

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingSection, setEditingSection] = useState<SectionItem | null>(null);
    const [statusTarget, setStatusTarget] = useState<SectionItem | null>(null);

    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isCancelled = false;

        fetchClasses({
            status: "all",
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
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load classes."
                    );
                }
            });

        return () => {
            isCancelled = true;
        };
    }, []);

    useEffect(() => {
        let isCancelled = false;

        fetchSections({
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
                    setSections(result.sections);
                    setPagination(result.pagination);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load sections."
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
        setEditingSection(null);
        setIsFormOpen(true);
    };

    const handleOpenEdit = (item: SectionItem) => {
        setFormMode("edit");
        setEditingSection(item);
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
                        Section Management
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Manage class sections and divisions across academic classes.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                    <Plus className="h-4 w-4" />
                    Add Section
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
                                placeholder="Search by section or class name..."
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
                            aria-label="Sort sections"
                            value={`${sortBy}:${sortOrder}`}
                            onChange={(e) => {
                                const [field, order] = e.target.value.split(":");
                                setSortBy(field as ListSectionsParams["sortBy"]);
                                setSortOrder(order as "asc" | "desc");
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="name:asc">Section (A-Z)</option>
                            <option value="className:asc">Class (A-Z)</option>
                            <option value="createdAt:desc">Recently Added</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                {isLoading ? (
                    <div className="p-10 text-center text-sm text-gray-500">
                        Loading sections...
                    </div>
                ) : sections.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <Layers className="h-10 w-10 text-gray-300" />
                        <h3 className="mt-3 text-base font-semibold text-gray-900">
                            No sections found
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-gray-500">
                            Add a section to an existing class to start organizing students.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3.5">Section Name</th>
                                    <th className="px-4 py-3.5">Class</th>
                                    <th className="px-4 py-3.5">Academic Year</th>
                                    <th className="px-4 py-3.5">Students</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {sections.map((sec) => (
                                    <tr key={sec.id} className="hover:bg-gray-50/70">
                                        <td className="px-4 py-3.5 font-medium text-gray-900">
                                            {sec.name}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {sec.className ?? "—"}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {sec.academicYear ?? "—"}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700">
                                            {sec.studentCount}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    sec.isActive
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : "bg-gray-100 text-gray-600"
                                                }`}
                                            >
                                                {sec.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenEdit(sec)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setStatusTarget(sec)}
                                                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                                                        sec.isActive
                                                            ? "border-red-200 text-red-700 hover:bg-red-50"
                                                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                                    }`}
                                                >
                                                    <Power className="h-3.5 w-3.5" />
                                                    {sec.isActive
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

            <SectionFormModal
                isOpen={isFormOpen}
                mode={formMode}
                classes={classes}
                initialSection={editingSection}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleMutationSuccess}
            />

            <SectionStatusDialog
                section={statusTarget}
                onClose={() => setStatusTarget(null)}
                onSuccess={handleMutationSuccess}
            />
        </div>
    );
}
