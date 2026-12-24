"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import {
    createTeacherAssignment,
    updateTeacherAssignment,
} from "@/lib/teacher-assignments-api";
import type {
    TeacherAssignmentFormOptions,
    TeacherAssignmentItem,
} from "@/types/teacher";

interface AssignmentFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    options: TeacherAssignmentFormOptions;
    initialAssignment?: TeacherAssignmentItem | null;
    defaultTeacherId?: string;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface AssignmentFormContentProps {
    mode: "create" | "edit";
    options: TeacherAssignmentFormOptions;
    initialAssignment?: TeacherAssignmentItem | null;
    defaultTeacherId?: string;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function AssignmentFormContent({
    mode,
    options,
    initialAssignment,
    defaultTeacherId,
    onClose,
    onSuccess,
}: AssignmentFormContentProps) {
    const isEdit = mode === "edit" && Boolean(initialAssignment);

    const [teacherId, setTeacherId] = useState(
        isEdit && initialAssignment
            ? initialAssignment.teacherId
            : (defaultTeacherId ?? "")
    );
    const [classId, setClassId] = useState(
        isEdit && initialAssignment ? initialAssignment.classId : ""
    );
    const [sectionId, setSectionId] = useState(
        isEdit && initialAssignment ? initialAssignment.sectionId : ""
    );
    const [subjectId, setSubjectId] = useState(
        isEdit && initialAssignment ? initialAssignment.subjectId : ""
    );

    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const selectableTeachers = options.teachers.filter(
        (t) => t.isActive || (isEdit && initialAssignment?.teacherId === t.id)
    );
    const selectableClasses = options.classes.filter(
        (c) => c.isActive || (isEdit && initialAssignment?.classId === c.id)
    );
    const selectableSections = options.sections.filter(
        (s) =>
            s.classId === classId &&
            (s.isActive || (isEdit && initialAssignment?.sectionId === s.id))
    );
    const selectableSubjects = options.subjects.filter(
        (sub) =>
            sub.isActive || (isEdit && initialAssignment?.subjectId === sub.id)
    );

    const handleClassChange = (nextClassId: string) => {
        setClassId(nextClassId);
        const stillValid = options.sections.some(
            (s) =>
                s.classId === nextClassId &&
                s.id === sectionId &&
                (s.isActive ||
                    (isEdit && initialAssignment?.sectionId === s.id))
        );
        if (!stillValid) {
            setSectionId("");
        }
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (!teacherId) {
            setFormError("Please select a teacher.");
            return;
        }
        if (!classId) {
            setFormError("Please select a class.");
            return;
        }
        if (!sectionId) {
            setFormError("Please select a section.");
            return;
        }
        if (!subjectId) {
            setFormError("Please select a subject.");
            return;
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createTeacherAssignment({
                    teacherId,
                    classId,
                    sectionId,
                    subjectId,
                });
                onSuccess("Teacher assignment created successfully.");
            } else if (initialAssignment) {
                await updateTeacherAssignment(initialAssignment.id, {
                    teacherId,
                    classId,
                    sectionId,
                    subjectId,
                });
                onSuccess("Teacher assignment updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Failed to save teacher assignment."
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
                                ? "Assign Teacher"
                                : "Edit Assignment"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            {mode === "create"
                                ? "Assign an active teacher to a class, section, and subject."
                                : "Update the teacher, class, section, or subject assignment."}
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
                            htmlFor="assign-teacher"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Teacher *
                        </label>
                        <select
                            id="assign-teacher"
                            value={teacherId}
                            onChange={(e) => setTeacherId(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="">Select teacher...</option>
                            {selectableTeachers.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.name} ({t.employeeId})
                                    {!t.isActive ? " — Inactive" : ""}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="assign-class"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Class *
                            </label>
                            <select
                                id="assign-class"
                                value={classId}
                                onChange={(e) =>
                                    handleClassChange(e.target.value)
                                }
                                required
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="">Select class...</option>
                                {selectableClasses.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.academicYear})
                                        {!c.isActive ? " — Inactive" : ""}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="assign-section"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Section *
                            </label>
                            <select
                                id="assign-section"
                                value={sectionId}
                                onChange={(e) => setSectionId(e.target.value)}
                                required
                                disabled={!classId}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                            >
                                <option value="">
                                    {classId
                                        ? "Select section..."
                                        : "Select class first"}
                                </option>
                                {selectableSections.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name}
                                        {!s.isActive ? " — Inactive" : ""}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="assign-subject"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Subject *
                        </label>
                        <select
                            id="assign-subject"
                            value={subjectId}
                            onChange={(e) => setSubjectId(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="">Select subject...</option>
                            {selectableSubjects.map((sub) => (
                                <option key={sub.id} value={sub.id}>
                                    {sub.name} ({sub.code})
                                    {!sub.isActive ? " — Inactive" : ""}
                                </option>
                            ))}
                        </select>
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
                                  ? "Create Assignment"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function AssignmentFormModal({
    isOpen,
    mode,
    options,
    initialAssignment,
    defaultTeacherId,
    onClose,
    onSuccess,
}: AssignmentFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <AssignmentFormContent
            key={`${mode}-${initialAssignment?.id ?? defaultTeacherId ?? "new"}`}
            mode={mode}
            options={options}
            initialAssignment={initialAssignment}
            defaultTeacherId={defaultTeacherId}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
