"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createSection, updateSection } from "@/lib/sections-api";
import type { ClassItem, SectionItem } from "@/types/academic";

interface SectionFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    classes: ClassItem[];
    initialSection?: SectionItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface SectionFormContentProps {
    mode: "create" | "edit";
    classes: ClassItem[];
    initialSection?: SectionItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function SectionFormContent({
    mode,
    classes,
    initialSection,
    onClose,
    onSuccess,
}: SectionFormContentProps) {
    const [classId, setClassId] = useState(
        mode === "edit" && initialSection ? initialSection.classId : ""
    );
    const [name, setName] = useState(
        mode === "edit" && initialSection ? initialSection.name : ""
    );
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const selectableClasses = classes.filter(
        (cls) =>
            cls.isActive ||
            (mode === "edit" && initialSection?.classId === cls.id)
    );

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (!classId) {
            setFormError("Please select a class.");
            return;
        }
        if (!name.trim()) {
            setFormError("Section name is required.");
            return;
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createSection({
                    classId,
                    name: name.trim(),
                });
                onSuccess("Section created successfully.");
            } else if (initialSection) {
                await updateSection(initialSection.id, {
                    classId,
                    name: name.trim(),
                });
                onSuccess("Section updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Failed to save section."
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
                            {mode === "create" ? "Add Section" : "Edit Section"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            {mode === "create"
                                ? "Create a section belonging to an existing class."
                                : "Update section name or associated class."}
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
                            htmlFor="section-class"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Class *
                        </label>
                        <select
                            id="section-class"
                            value={classId}
                            onChange={(e) => setClassId(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="">Select class...</option>
                            {selectableClasses.map((cls) => (
                                <option key={cls.id} value={cls.id}>
                                    {cls.name} ({cls.academicYear})
                                    {!cls.isActive ? " — Inactive" : ""}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="section-name"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Section Name *
                        </label>
                        <input
                            id="section-name"
                            type="text"
                            placeholder="e.g. A"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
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
                                  ? "Create Section"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function SectionFormModal({
    isOpen,
    mode,
    classes,
    initialSection,
    onClose,
    onSuccess,
}: SectionFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <SectionFormContent
            key={`${mode}-${initialSection?.id ?? "new"}`}
            mode={mode}
            classes={classes}
            initialSection={initialSection}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
