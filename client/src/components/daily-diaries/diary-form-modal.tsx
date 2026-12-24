"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createDailyDiary, updateDailyDiary } from "@/lib/daily-diaries-api";
import type {
    DailyDiaryFormOptions,
    DailyDiaryItem,
} from "@/types/daily-diary";

interface DiaryFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    isAdmin: boolean;
    options: DailyDiaryFormOptions;
    initialEntry?: DailyDiaryItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface DiaryFormContentProps {
    mode: "create" | "edit";
    isAdmin: boolean;
    options: DailyDiaryFormOptions;
    initialEntry?: DailyDiaryItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

const getTodayKey = (): string => new Date().toISOString().slice(0, 10);

function DiaryFormContent({
    mode,
    isAdmin,
    options,
    initialEntry,
    onClose,
    onSuccess,
}: DiaryFormContentProps) {
    const isEdit = mode === "edit" && Boolean(initialEntry);

    const [teacherId, setTeacherId] = useState(
        isEdit && initialEntry ? initialEntry.teacherId : ""
    );
    const [classId, setClassId] = useState(
        isEdit && initialEntry ? initialEntry.classId : ""
    );
    const [sectionId, setSectionId] = useState(
        isEdit && initialEntry ? initialEntry.sectionId : ""
    );
    const [subjectId, setSubjectId] = useState(
        isEdit && initialEntry ? initialEntry.subjectId : ""
    );
    const [date, setDate] = useState(
        isEdit && initialEntry ? initialEntry.dateKey : getTodayKey()
    );
    const [title, setTitle] = useState(
        isEdit && initialEntry ? initialEntry.title : ""
    );
    const [content, setContent] = useState(
        isEdit && initialEntry ? initialEntry.content : ""
    );
    const [classwork, setClasswork] = useState(
        isEdit && initialEntry ? (initialEntry.classwork ?? "") : ""
    );
    const [homeworkInstructions, setHomeworkInstructions] = useState(
        isEdit && initialEntry
            ? (initialEntry.homeworkInstructions ?? "")
            : ""
    );
    const [notes, setNotes] = useState(
        isEdit && initialEntry ? (initialEntry.notes ?? "") : ""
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
        if (!title.trim() || !content.trim() || !classwork.trim()) {
            setFormError(
                "Title, lesson description, and classwork are required."
            );
            return;
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createDailyDiary({
                    ...(isAdmin ? { teacherId } : {}),
                    classId,
                    sectionId,
                    subjectId,
                    date,
                    title: title.trim(),
                    content: content.trim(),
                    classwork: classwork.trim(),
                    ...(homeworkInstructions.trim()
                        ? { homeworkInstructions: homeworkInstructions.trim() }
                        : {}),
                    ...(notes.trim() ? { notes: notes.trim() } : {}),
                });
                onSuccess("Diary entry created successfully.");
            } else if (initialEntry) {
                await updateDailyDiary(initialEntry.id, {
                    classId,
                    sectionId,
                    subjectId,
                    date,
                    title: title.trim(),
                    content: content.trim(),
                    classwork: classwork.trim(),
                    ...(homeworkInstructions.trim()
                        ? { homeworkInstructions: homeworkInstructions.trim() }
                        : {}),
                    ...(notes.trim() ? { notes: notes.trim() } : {}),
                });
                onSuccess("Diary entry updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Failed to save diary entry."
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
                                ? "Create Diary Entry"
                                : "Edit Diary Entry"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            Record daily lesson details, classwork, and homework instructions.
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
                                htmlFor="diary-teacher"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Teacher *
                            </label>
                            <select
                                id="diary-teacher"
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
                                htmlFor="diary-class"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Class *
                            </label>
                            <select
                                id="diary-class"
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
                                htmlFor="diary-section"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Section *
                            </label>
                            <select
                                id="diary-section"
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

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="diary-subject"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Subject *
                            </label>
                            <select
                                id="diary-subject"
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
                                htmlFor="diary-date"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Date *
                            </label>
                            <input
                                id="diary-date"
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="diary-title"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Lesson / Topic Title *
                        </label>
                        <input
                            id="diary-title"
                            type="text"
                            placeholder="e.g. Chapter 4: Linear Equations"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="diary-content"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Lesson Description / Summary *
                        </label>
                        <textarea
                            id="diary-content"
                            rows={3}
                            placeholder="Summarize what was covered in today's lesson"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="diary-classwork"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Classwork *
                        </label>
                        <textarea
                            id="diary-classwork"
                            rows={2}
                            placeholder="Describe classwork exercises completed in class"
                            value={classwork}
                            onChange={(e) => setClasswork(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="diary-hw"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Homework Instructions (Optional)
                        </label>
                        <textarea
                            id="diary-hw"
                            rows={2}
                            placeholder="Optional homework instructions for students"
                            value={homeworkInstructions}
                            onChange={(e) =>
                                setHomeworkInstructions(e.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="diary-notes"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Additional Notes (Optional)
                        </label>
                        <textarea
                            id="diary-notes"
                            rows={2}
                            placeholder="Any extra remarks for students or parents"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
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
                                  ? "Create Entry"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function DiaryFormModal({
    isOpen,
    mode,
    isAdmin,
    options,
    initialEntry,
    onClose,
    onSuccess,
}: DiaryFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <DiaryFormContent
            key={`${mode}-${initialEntry?.id ?? "new"}`}
            mode={mode}
            isAdmin={isAdmin}
            options={options}
            initialEntry={initialEntry}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
