"use client";

import { useEffect, useState } from "react";
import {
    ChevronLeft,
    ChevronRight,
    Link2,
    Pencil,
    Plus,
    Search,
    Trash2,
} from "lucide-react";

import LinkDeleteDialog from "@/components/parent-student-links/link-delete-dialog";
import LinkFormModal from "@/components/parent-student-links/link-form-modal";
import {
    fetchParentStudentLinkFormOptions,
    fetchParentStudentLinks,
} from "@/lib/parent-student-links-api";
import type {
    ListParentStudentLinksParams,
    ParentPaginationMeta,
    ParentRelationship,
    ParentStudentLinkFormOptions,
    ParentStudentLinkItem,
} from "@/types/parent";

const EMPTY_OPTIONS: ParentStudentLinkFormOptions = {
    parents: [],
    students: [],
};

export default function ParentStudentLinksPage() {
    const [links, setLinks] = useState<ParentStudentLinkItem[]>([]);
    const [pagination, setPagination] = useState<ParentPaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [options, setOptions] =
        useState<ParentStudentLinkFormOptions>(EMPTY_OPTIONS);

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [parentFilter, setParentFilter] = useState("");
    const [studentFilter, setStudentFilter] = useState("");
    const [relationshipFilter, setRelationshipFilter] = useState<
        "all" | ParentRelationship
    >("all");
    const [sortBy, setSortBy] =
        useState<ListParentStudentLinksParams["sortBy"]>("createdAt");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<"create" | "edit">("create");
    const [editingLink, setEditingLink] =
        useState<ParentStudentLinkItem | null>(null);
    const [deleteTarget, setDeleteTarget] =
        useState<ParentStudentLinkItem | null>(null);

    useEffect(() => {
        let isCancelled = false;

        fetchParentStudentLinkFormOptions()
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
                            : "Failed to load link form options."
                    );
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [refreshKey]);

    useEffect(() => {
        let isCancelled = false;

        fetchParentStudentLinks({
            search: appliedSearch || undefined,
            parentId: parentFilter || undefined,
            studentId: studentFilter || undefined,
            relationship: relationshipFilter,
            page,
            limit: 10,
            sortBy,
            sortOrder,
        })
            .then((result) => {
                if (!isCancelled) {
                    setLinks(result.links);
                    setPagination(result.pagination);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load parent-student links."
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
        parentFilter,
        studentFilter,
        relationshipFilter,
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
        setEditingLink(null);
        setIsFormOpen(true);
    };

    const handleOpenEdit = (item: ParentStudentLinkItem) => {
        setFormMode("edit");
        setEditingLink(item);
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
                        Parent-Student Links
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Link parents and guardians to students and manage relationship roles.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                    <Plus className="h-4 w-4" />
                    Link Parent &amp; Student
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
                                placeholder="Search parent, student, or ID..."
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
                            aria-label="Filter by parent"
                            value={parentFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setParentFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="">All Parents</option>
                            {options.parents.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <select
                            aria-label="Filter by student"
                            value={studentFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setStudentFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="">All Students</option>
                            {options.students.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name} ({s.studentCode})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <select
                            aria-label="Filter by relationship"
                            value={relationshipFilter}
                            onChange={(e) => {
                                setIsLoading(true);
                                setRelationshipFilter(
                                    e.target.value as "all" | ParentRelationship
                                );
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="all">All Relationships</option>
                            <option value="father">Father</option>
                            <option value="mother">Mother</option>
                            <option value="guardian">Guardian</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <select
                            aria-label="Sort links"
                            value={`${sortBy}:${sortOrder}`}
                            onChange={(e) => {
                                const [field, order] = e.target.value.split(":");
                                setIsLoading(true);
                                setSortBy(
                                    field as ListParentStudentLinksParams["sortBy"]
                                );
                                setSortOrder(order as "asc" | "desc");
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="createdAt:desc">Newest First</option>
                            <option value="parentName:asc">Parent (A-Z)</option>
                            <option value="studentName:asc">
                                Student (A-Z)
                            </option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                {isLoading ? (
                    <div className="p-10 text-center text-sm text-gray-500">
                        Loading parent-student links...
                    </div>
                ) : links.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <Link2 className="h-10 w-10 text-gray-300" />
                        <h3 className="mt-3 text-base font-semibold text-gray-900">
                            No parent-student links found
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-gray-500">
                            Link a parent profile to a student to enable parent portal access.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3.5">Parent</th>
                                    <th className="px-4 py-3.5">Student</th>
                                    <th className="px-4 py-3.5">Relationship</th>
                                    <th className="px-4 py-3.5">Flags</th>
                                    <th className="px-4 py-3.5 text-right">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {links.map((link) => (
                                    <tr
                                        key={link.id}
                                        className="hover:bg-gray-50/70"
                                    >
                                        <td className="px-4 py-3.5">
                                            <p className="font-medium text-gray-900">
                                                {link.parentName ?? "Unknown"}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {link.parentEmail ?? "—"}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <p className="font-medium text-gray-900">
                                                {link.studentName ?? "Unknown"}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {link.studentCode ?? "—"}
                                                {link.className
                                                    ? ` • ${link.className}`
                                                    : ""}
                                                {link.sectionName
                                                    ? ` - ${link.sectionName}`
                                                    : ""}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3.5 capitalize text-gray-700">
                                            {link.relationship}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex flex-wrap gap-1.5">
                                                {link.isPrimary && (
                                                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                                        Primary
                                                    </span>
                                                )}
                                                {link.isEmergencyContact && (
                                                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                                                        Emergency
                                                    </span>
                                                )}
                                                {!link.isPrimary &&
                                                    !link.isEmergencyContact && (
                                                        <span className="text-xs text-gray-400">
                                                            —
                                                        </span>
                                                    )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleOpenEdit(link)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeleteTarget(link)
                                                    }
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
                                disabled={
                                    pagination.page >= pagination.totalPages
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Next
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <LinkFormModal
                isOpen={isFormOpen}
                mode={formMode}
                options={options}
                initialLink={editingLink}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleMutationSuccess}
            />

            <LinkDeleteDialog
                link={deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onSuccess={handleMutationSuccess}
            />
        </div>
    );
}
