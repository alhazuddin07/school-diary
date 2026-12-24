"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Link2, Pencil, Plus, Power, Users } from "lucide-react";

import LinkFormModal from "@/components/parent-student-links/link-form-modal";
import ParentFormModal from "@/components/parents/parent-form-modal";
import ParentStatusDialog from "@/components/parents/parent-status-dialog";
import { fetchParentStudentLinkFormOptions } from "@/lib/parent-student-links-api";
import { fetchParentById, fetchParentFormOptions } from "@/lib/parents-api";
import type {
    ParentDetailItem,
    ParentFormOptions,
    ParentStudentLinkFormOptions,
} from "@/types/parent";

export default function ParentDetailPage() {
    const params = useParams<{ id: string }>();
    const parentId = params?.id ?? "";

    const [parent, setParent] = useState<ParentDetailItem | null>(null);
    const [parentOptions, setParentOptions] = useState<ParentFormOptions>({
        parentUsers: [],
    });
    const [linkOptions, setLinkOptions] =
        useState<ParentStudentLinkFormOptions>({
            parents: [],
            students: [],
        });

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);

    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isStatusOpen, setIsStatusOpen] = useState(false);
    const [isLinkOpen, setIsLinkOpen] = useState(false);

    useEffect(() => {
        if (!parentId) return;

        let isCancelled = false;

        Promise.all([
            fetchParentById(parentId),
            fetchParentFormOptions(),
            fetchParentStudentLinkFormOptions(),
        ])
            .then(([parentData, pOpts, lOpts]) => {
                if (!isCancelled) {
                    setParent(parentData);
                    setParentOptions(pOpts);
                    setLinkOptions(lOpts);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load parent details."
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
    }, [parentId, refreshKey]);

    const handleSuccess = (message: string) => {
        setSuccessMessage(message);
        setIsLoading(true);
        setRefreshKey((k) => k + 1);
    };

    if (isLoading) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading parent details...
            </div>
        );
    }

    if (errorMessage || !parent) {
        return (
            <div className="space-y-4">
                <Link
                    href="/dashboard/parents"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Parents
                </Link>
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                    {errorMessage ?? "Parent not found."}
                </div>
            </div>
        );
    }

    const detailRows = [
        { label: "Full Name", value: parent.name },
        { label: "Email Address", value: parent.email },
        { label: "Phone Number", value: parent.phoneNumber ?? "Not provided" },
        { label: "Occupation", value: parent.occupation ?? "Not provided" },
        { label: "Address", value: parent.address ?? "Not provided" },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <Link
                        href="/dashboard/parents"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Parents
                    </Link>
                    <div className="mt-2 flex items-center gap-3">
                        <h2 className="text-2xl font-bold text-gray-900">
                            {parent.name}
                        </h2>
                        <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                parent.isActive
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-gray-100 text-gray-600"
                            }`}
                        >
                            {parent.isActive ? "Active" : "Inactive"}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">{parent.email}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => setIsEditOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        <Pencil className="h-4 w-4" />
                        Edit Profile
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsStatusOpen(true)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white ${
                            parent.isActive
                                ? "bg-red-600 hover:bg-red-700"
                                : "bg-emerald-600 hover:bg-emerald-700"
                        }`}
                    >
                        <Power className="h-4 w-4" />
                        {parent.isActive ? "Deactivate" : "Activate"}
                    </button>
                </div>
            </div>

            {successMessage && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    {successMessage}
                </div>
            )}

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h3 className="text-base font-semibold text-gray-900">
                    Parent Profile Information
                </h3>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {detailRows.map((row) => (
                        <div
                            key={row.label}
                            className="rounded-lg border border-gray-100 bg-gray-50/70 p-3.5"
                        >
                            <dt className="text-xs font-medium text-gray-500">
                                {row.label}
                            </dt>
                            <dd className="mt-1 text-sm font-medium text-gray-900">
                                {row.value}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>

            {/* Linked Children */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-semibold text-gray-900">
                            Linked Children
                        </h3>
                        <p className="text-xs text-gray-500">
                            Students linked to {parent.name}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link
                            href="/dashboard/parent-student-links"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                            <Link2 className="h-3.5 w-3.5" />
                            Manage All Links
                        </Link>
                        {parent.isActive && (
                            <button
                                type="button"
                                onClick={() => setIsLinkOpen(true)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Link Student
                            </button>
                        )}
                    </div>
                </div>

                {parent.linkedChildren.length === 0 ? (
                    <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50/70 p-8 text-center">
                        <Users className="h-8 w-8 text-gray-300" />
                        <p className="mt-2 text-sm font-medium text-gray-700">
                            No linked children yet
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Link this parent to one or more active student profiles.
                        </p>
                    </div>
                ) : (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {parent.linkedChildren.map((child) => (
                            <div
                                key={child.linkId}
                                className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <p className="font-semibold text-gray-900">
                                        {child.name}
                                    </p>
                                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium capitalize text-blue-700">
                                        {child.relationship}
                                    </span>
                                </div>
                                <p className="mt-1 text-xs text-gray-500">
                                    Student ID: {child.studentCode || "N/A"}
                                </p>
                                <p className="mt-1 text-xs text-gray-600">
                                    {child.className ?? "Unassigned Class"}
                                    {child.sectionName
                                        ? ` - ${child.sectionName}`
                                        : ""}
                                    {child.rollNumber
                                        ? ` • Roll #${child.rollNumber}`
                                        : ""}
                                </p>
                                <div className="mt-2.5 flex flex-wrap gap-1.5">
                                    {child.isPrimary && (
                                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                            Primary Guardian
                                        </span>
                                    )}
                                    {child.isEmergencyContact && (
                                        <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                            Emergency Contact
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <ParentFormModal
                isOpen={isEditOpen}
                mode="edit"
                options={parentOptions}
                initialParent={parent}
                onClose={() => setIsEditOpen(false)}
                onSuccess={handleSuccess}
            />

            <ParentStatusDialog
                parent={isStatusOpen ? parent : null}
                onClose={() => setIsStatusOpen(false)}
                onSuccess={handleSuccess}
            />

            <LinkFormModal
                isOpen={isLinkOpen}
                mode="create"
                options={linkOptions}
                defaultParentId={parent.id}
                onClose={() => setIsLinkOpen(false)}
                onSuccess={handleSuccess}
            />
        </div>
    );
}
