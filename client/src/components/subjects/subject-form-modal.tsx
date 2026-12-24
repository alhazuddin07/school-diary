"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createSubject, updateSubject } from "@/lib/subjects-api";
import type { SubjectItem } from "@/types/subject";

interface SubjectFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    initialSubject?: SubjectItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface SubjectFormContentProps {
    mode: "create" | "edit";
    initialSubject?: SubjectItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function SubjectFormContent({
    mode,
    initialSubject,
    onClose,
    onSuccess,
}: SubjectFormContentProps) {
    const [name, setName] = useState(
        mode === "edit" && initialSubject ? initialSubject.name : ""
    );
    const [code, setCode] = useState(
        mode === "edit" && initialSubject ? initialSubject.code : ""
    );
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (!name.trim()) {
            setFormError("Subject name is required.");
            return;
        }
        if (!code.trim()) {
            setFormError("Subject code is required.");
            return;
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createSubject({
                    name: name.trim(),
                    code: code.trim(),
                });
                onSuccess("Subject created successfully.");
            } else if (initialSubject) {
                await updateSubject(initialSubject.id, {
                    name: name.trim(),
                    code: code.trim(),
                });
                onSuccess("Subject updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Failed to save subject."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            {mode === "create" ? "Add Subject" : "Edit Subject"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            {mode === "create"
                                ? "Create a new curriculum subject."
                                : "Update subject name or code."}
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
                    <div>
                        <label
                            htmlFor="subject-name"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Subject Name *
                        </label>
                        <input
                            id="subject-name"
                            type="text"
                            placeholder="e.g. Mathematics"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="subject-code"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Subject Code *
                        </label>
                        <input
                            id="subject-code"
                            type="text"
                            placeholder="e.g. MATH-101"
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm uppercase text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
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
                                  ? "Create Subject"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function SubjectFormModal({
    isOpen,
    mode,
    initialSubject,
    onClose,
    onSuccess,
}: SubjectFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <SubjectFormContent
            key={`${mode}-${initialSubject?.id ?? "new"}`}
            mode={mode}
            initialSubject={initialSubject}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
