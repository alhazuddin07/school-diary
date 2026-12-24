"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createClass, updateClass } from "@/lib/classes-api";
import type { ClassItem } from "@/types/academic";

interface ClassFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    initialClass?: ClassItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface ClassFormContentProps {
    mode: "create" | "edit";
    initialClass?: ClassItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function ClassFormContent({
    mode,
    initialClass,
    onClose,
    onSuccess,
}: ClassFormContentProps) {
    const [name, setName] = useState(
        mode === "edit" && initialClass ? initialClass.name : ""
    );
    const [academicYear, setAcademicYear] = useState(
        mode === "edit" && initialClass
            ? initialClass.academicYear
            : String(new Date().getFullYear())
    );
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (!name.trim()) {
            setFormError("Class name is required.");
            return;
        }
        if (!academicYear.trim()) {
            setFormError("Academic year is required.");
            return;
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createClass({
                    name: name.trim(),
                    academicYear: academicYear.trim(),
                });
                onSuccess("Class created successfully.");
            } else if (initialClass) {
                await updateClass(initialClass.id, {
                    name: name.trim(),
                    academicYear: academicYear.trim(),
                });
                onSuccess("Class updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error ? error.message : "Failed to save class."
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
                            {mode === "create" ? "Add Class" : "Edit Class"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            {mode === "create"
                                ? "Create a new academic class for a school year."
                                : "Update class name or academic year."}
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
                            htmlFor="class-name"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Class Name *
                        </label>
                        <input
                            id="class-name"
                            type="text"
                            placeholder="e.g. Grade 8"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="class-academic-year"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Academic Year *
                        </label>
                        <input
                            id="class-academic-year"
                            type="text"
                            placeholder="e.g. 2026"
                            value={academicYear}
                            onChange={(e) => setAcademicYear(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
                                  ? "Create Class"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function ClassFormModal({
    isOpen,
    mode,
    initialClass,
    onClose,
    onSuccess,
}: ClassFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <ClassFormContent
            key={`${mode}-${initialClass?.id ?? "new"}`}
            mode={mode}
            initialClass={initialClass}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
