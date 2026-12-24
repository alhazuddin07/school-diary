"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createHomework, updateHomework } from "@/lib/homework-api";
import type { HomeworkFormOptions, HomeworkItem } from "@/types/homework";

interface HomeworkFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    isAdmin: boolean;
    options: HomeworkFormOptions;
    initialHomework?: HomeworkItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface HomeworkFormContentProps {
    mode: "create" | "edit";
    isAdmin: boolean;
    options: HomeworkFormOptions;
    initialHomework?: HomeworkItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

const getTodayKey = (): string => new Date().toISOString().slice(0, 10);

function HomeworkFormContent({
    mode,
    isAdmin,
    options,
    initialHomework,
    onClose,
    onSuccess,
}: HomeworkFormContentProps) {
    const isEdit = mode === "edit" && Boolean(initialHomework);

    const [teacherId, setTeacherId] = useState(
        isEdit && initialHomework ? initialHomework.teacherId : ""
    );
    const [classId, setClassId] = useState(
        isEdit && initialHomework ? initialHomework.classId : ""
    );
    const [sectionId, setSectionId] = useState(
        isEdit && initialHomework ? initialHomework.sectionId : ""
    );
    const [subjectId, setSubjectId] = useState(
        isEdit && initialHomework ? initialHomework.subjectId : ""
    );
    const [assignedDate, setAssignedDate] = useState(
        isEdit && initialHomework ? initialHomework.assignedDateKey : getTodayKey()
    );
    const [dueDate, setDueDate] = useState(
        isEdit && initialHomework ? initialHomework.dueDateKey : getTodayKey()
    );
    const [title, setTitle] = useState(
        isEdit && initialHomework ? initialHomework.title : ""
    );
    const [description, setDescription] = useState(
        isEdit && initialHomework ? initialHomework.description : ""
    );

    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const hasAssignmentCombos = options.assignments.length > 0;

    const availableSections = options.sections.filter((sec) => {
        if (sec.classId !== classId) return false;
        if (!isAdmin && hasAssignmentCombos) {
            return options.assignments.some(
                (a) => a.classId === classId && a.sectionId === sec.id
            );
        }
        return true;
    });

    const availableSubjects = options.subjects.filter((sub) => {
        if (!isAdmin && hasAssignmentCombos && classId && sectionId) {
            return options.assignments.some(
                (a) =>
                    a.classId === classId &&
                    a.sectionId === sectionId &&
                    a.subjectId === sub.id
            );
        }
        return true;
    });

    const handleClassChange = (nextClassId: string) => {
        setClassId(nextClassId);
        setSectionId("");
        if (!isAdmin && hasAssignmentCombos) {
            setSubjectId("");
        }
    };

    const handleSectionChange = (nextSectionId: string) => {
        setSectionId(nextSectionId);
        if (!isAdmin && hasAssignmentCombos) {
            const validSub = options.assignments.some(
                (a) =>
                    a.classId === classId &&
                    a.sectionId === nextSectionId &&
                    a.subjectId === subjectId
            );
            if (!validSub) {
                setSubjectId("");
            }
        }
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (isAdmin && mode === "create" && !teacherId) {
            setFormError("Please select a teacher.");
            return;
        }
        if (!classId || !sectionId || !subjectId) {
            setFormError("Please select class, section, and subject.");
            return;
        }
        if (dueDate < assignedDate) {
            setFormError("Due date cannot be earlier than assigned date.");
            return;
        }
        if (!title.trim() || !description.trim()) {
            setFormError("Title and description are required.");
            return;
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createHomework({
                    ...(isAdmin ? { teacherId } : {}),
                    classId,
                    sectionId,
                    subjectId,
                    title: title.trim(),
                    description: description.trim(),
                    assignedDate,
                    dueDate,
                });
                onSuccess("Homework created successfully.");
            } else if (initialHomework) {
                await updateHomework(initialHomework.id, {
                    classId,
                    sectionId,
                    subjectId,
                    title: title.trim(),
                    description: description.trim(),
                    assignedDate,
                    dueDate,
                });
                onSuccess("Homework updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Failed to save homework."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            {mode === "create"
                                ? "Create Homework"
                                : "Edit Homework"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            Assign homework instructions and set the due date.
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
                    {isAdmin && mode === "create" && (
                        <div>
                            <label
                                htmlFor="hw-teacher"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Teacher *
                            </label>
                            <select
                                id="hw-teacher"
                                value={teacherId}
                                onChange={(e) => setTeacherId(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="">Select teacher...</option>
                                {options.teachers.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name} ({t.employeeId})
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="hw-class"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Class *
                            </label>
                            <select
                                id="hw-class"
                                value={classId}
                                onChange={(e) =>
                                    handleClassChange(e.target.value)
                                }
                                required
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="">Select class...</option>
                                {options.classes.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.academicYear})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="hw-section"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Section *
                            </label>
                            <select
                                id="hw-section"
                                value={sectionId}
                                onChange={(e) =>
                                    handleSectionChange(e.target.value)
                                }
                                required
                                disabled={!classId}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 disabled:bg-gray-100"
                            >
                                <option value="">
                                    {classId
                                        ? "Select section..."
                                        : "Select class first"}
                                </option>
                                {availableSections.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                            <label
                                htmlFor="hw-subject"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Subject *
                            </label>
                            <select
                                id="hw-subject"
                                value={subjectId}
                                onChange={(e) => setSubjectId(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="">Select subject...</option>
                                {availableSubjects.map((sub) => (
                                    <option key={sub.id} value={sub.id}>
                                        {sub.name} ({sub.code})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="hw-assigned-date"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Assigned Date *
                            </label>
                            <input
                                id="hw-assigned-date"
                                type="date"
                                value={assignedDate}
                                onChange={(e) =>
                                    setAssignedDate(e.target.value)
                                }
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="hw-due-date"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Due Date *
                            </label>
                            <input
                                id="hw-due-date"
                                type="date"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="hw-title"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Title *
                        </label>
                        <input
                            id="hw-title"
                            type="text"
                            placeholder="e.g. Chapter 4 Exercise 4.2"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="hw-description"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Description &amp; Instructions *
                        </label>
                        <textarea
                            id="hw-description"
                            rows={4}
                            placeholder="Provide clear instructions for completing the homework"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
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
                            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                            {isSubmitting
                                ? "Saving..."
                                : mode === "create"
                                  ? "Create Homework"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function HomeworkFormModal({
    isOpen,
    mode,
    isAdmin,
    options,
    initialHomework,
    onClose,
    onSuccess,
}: HomeworkFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <HomeworkFormContent
            key={`${mode}-${initialHomework?.id ?? "new"}`}
            mode={mode}
            isAdmin={isAdmin}
            options={options}
            initialHomework={initialHomework}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
