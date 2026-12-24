"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import {
    createParentStudentLink,
    updateParentStudentLink,
} from "@/lib/parent-student-links-api";
import type {
    ParentRelationship,
    ParentStudentLinkFormOptions,
    ParentStudentLinkItem,
} from "@/types/parent";

interface LinkFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    options: ParentStudentLinkFormOptions;
    initialLink?: ParentStudentLinkItem | null;
    defaultParentId?: string;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface LinkFormContentProps {
    mode: "create" | "edit";
    options: ParentStudentLinkFormOptions;
    initialLink?: ParentStudentLinkItem | null;
    defaultParentId?: string;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function LinkFormContent({
    mode,
    options,
    initialLink,
    defaultParentId,
    onClose,
    onSuccess,
}: LinkFormContentProps) {
    const isEdit = mode === "edit" && Boolean(initialLink);

    const [parentId, setParentId] = useState(
        isEdit && initialLink
            ? initialLink.parentId
            : (defaultParentId ?? "")
    );
    const [studentId, setStudentId] = useState(
        isEdit && initialLink ? initialLink.studentId : ""
    );
    const [relationship, setRelationship] = useState<ParentRelationship>(
        isEdit && initialLink ? initialLink.relationship : "father"
    );
    const [isPrimary, setIsPrimary] = useState(
        isEdit && initialLink ? initialLink.isPrimary : false
    );
    const [isEmergencyContact, setIsEmergencyContact] = useState(
        isEdit && initialLink ? initialLink.isEmergencyContact : false
    );

    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (mode === "create") {
            if (!parentId) {
                setFormError("Please select a parent.");
                return;
            }
            if (!studentId) {
                setFormError("Please select a student.");
                return;
            }
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createParentStudentLink({
                    parentId,
                    studentId,
                    relationship,
                    isPrimary,
                    isEmergencyContact,
                });
                onSuccess("Parent-student link created successfully.");
            } else if (initialLink) {
                await updateParentStudentLink(initialLink.id, {
                    relationship,
                    isPrimary,
                    isEmergencyContact,
                });
                onSuccess("Parent-student link updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Failed to save parent-student link."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            {mode === "create"
                                ? "Link Parent to Student"
                                : "Edit Parent-Student Link"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            {mode === "create"
                                ? "Associate an active parent profile with an active student."
                                : "Update relationship type and contact flags."}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {formError && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {formError}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    {mode === "create" ? (
                        <>
                            <div>
                                <label
                                    htmlFor="link-parent"
                                    className="mb-1.5 block text-sm font-medium text-gray-700"
                                >
                                    Parent *
                                </label>
                                <select
                                    id="link-parent"
                                    value={parentId}
                                    onChange={(e) =>
                                        setParentId(e.target.value)
                                    }
                                    required
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                >
                                    <option value="">Select parent...</option>
                                    {options.parents.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} ({p.email})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="link-student"
                                    className="mb-1.5 block text-sm font-medium text-gray-700"
                                >
                                    Student *
                                </label>
                                <select
                                    id="link-student"
                                    value={studentId}
                                    onChange={(e) =>
                                        setStudentId(e.target.value)
                                    }
                                    required
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                >
                                    <option value="">Select student...</option>
                                    {options.students.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name} ({s.studentCode})
                                            {s.className
                                                ? ` — ${s.className}`
                                                : ""}
                                            {s.sectionName
                                                ? ` ${s.sectionName}`
                                                : ""}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </>
                    ) : (
                        initialLink && (
                            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
                                <p className="font-semibold text-gray-900">
                                    Parent: {initialLink.parentName ?? "Unknown"}
                                </p>
                                <p className="mt-1 text-gray-600">
                                    Student:{" "}
                                    {initialLink.studentName ?? "Unknown"} (
                                    {initialLink.studentCode ?? "—"})
                                </p>
                            </div>
                        )
                    )}

                    <div>
                        <label
                            htmlFor="link-relationship"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Relationship *
                        </label>
                        <select
                            id="link-relationship"
                            value={relationship}
                            onChange={(e) =>
                                setRelationship(
                                    e.target.value as ParentRelationship
                                )
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="father">Father</option>
                            <option value="mother">Mother</option>
                            <option value="guardian">Guardian</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    <div className="space-y-2.5 rounded-lg border border-gray-200 bg-gray-50/70 p-3.5">
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-700">
                            <input
                                type="checkbox"
                                checked={isPrimary}
                                onChange={(e) => setIsPrimary(e.target.checked)}
                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span>Primary Guardian</span>
                        </label>

                        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-700">
                            <input
                                type="checkbox"
                                checked={isEmergencyContact}
                                onChange={(e) =>
                                    setIsEmergencyContact(e.target.checked)
                                }
                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span>Emergency Contact</span>
                        </label>
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-gray-200 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSubmitting
                                ? "Saving..."
                                : mode === "create"
                                  ? "Create Link"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function LinkFormModal({
    isOpen,
    mode,
    options,
    initialLink,
    defaultParentId,
    onClose,
    onSuccess,
}: LinkFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <LinkFormContent
            key={`${mode}-${initialLink?.id ?? defaultParentId ?? "new"}`}
            mode={mode}
            options={options}
            initialLink={initialLink}
            defaultParentId={defaultParentId}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
