"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createExam, updateExam } from "@/lib/exams-api";
import {
    EXAM_TYPES,
    EXAM_TYPE_LABELS,
    type ExamFormOptions,
    type ExamItem,
    type ExamType,
} from "@/types/exams";

interface ExamFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    exam: ExamItem | null;
    options: ExamFormOptions;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function ExamFormContent({
    mode,
    exam,
    options,
    onClose,
    onSuccess,
}: Omit<ExamFormModalProps, "isOpen">) {
    const todayKey = new Date().toISOString().slice(0, 10);
    const [title, setTitle] = useState(exam?.title ?? "");
    const [examType, setExamType] = useState<ExamType>(
        exam?.examType ?? "midterm"
    );
    const [classId, setClassId] = useState(exam?.classId ?? "");
    const [sectionId, setSectionId] = useState(exam?.sectionId ?? "");
    const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(
        exam?.subjectIds ?? []
    );
    const [examDate, setExamDate] = useState(exam?.examDateKey ?? todayKey);
    const [totalMarks, setTotalMarks] = useState(
        String(exam?.totalMarks ?? 100)
    );
    const [passMarks, setPassMarks] = useState(String(exam?.passMarks ?? 33));
    const [status, setStatus] = useState<"draft" | "scheduled">(
        exam?.status === "draft" ? "draft" : "scheduled"
    );
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const filteredSections = options.sections.filter(
        (s) => s.classId === classId
    );

    const toggleSubject = (subId: string) => {
        setSelectedSubjectIds((prev) =>
            prev.includes(subId)
                ? prev.filter((id) => id !== subId)
                : [...prev, subId]
        );
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        const total = Number(totalMarks);
        const pass = Number(passMarks);

        if (!title.trim() || !classId || selectedSubjectIds.length === 0) {
            setError("Title, class, and at least one subject are required.");
            return;
        }
        if (!Number.isFinite(total) || total <= 0) {
            setError("Total marks must be greater than zero.");
            return;
        }
        if (!Number.isFinite(pass) || pass < 0 || pass > total) {
            setError("Pass marks must be between 0 and total marks.");
            return;
        }

        try {
            setIsSubmitting(true);
            const payload = {
                title: title.trim(),
                examType,
                classId,
                sectionId: sectionId || undefined,
                subjectIds: selectedSubjectIds,
                examDate,
                totalMarks: total,
                passMarks: pass,
                status,
            };

            if (mode === "create") {
                await createExam(payload);
                onSuccess("Exam created successfully.");
            } else if (exam) {
                await updateExam(exam.id, payload);
                onSuccess("Exam updated successfully.");
            }
            onClose();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to save exam."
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
                        <h3 className="text-lg font-bold text-gray-900">
                            {mode === "create" ? "Create Exam" : "Edit Exam"}
                        </h3>
                        <p className="text-xs text-gray-500">
                            Configure exam schedule, subjects, and marks.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {error && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Exam Title *
                            </label>
                            <input
                                type="text"
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. First Midterm Examination"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Exam Type *
                            </label>
                            <select
                                value={examType}
                                onChange={(e) =>
                                    setExamType(e.target.value as ExamType)
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                {EXAM_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                        {EXAM_TYPE_LABELS[t]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Exam Date *
                            </label>
                            <input
                                type="date"
                                required
                                value={examDate}
                                onChange={(e) => setExamDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Class *
                            </label>
                            <select
                                required
                                value={classId}
                                onChange={(e) => {
                                    setClassId(e.target.value);
                                    setSectionId("");
                                }}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="">Select Class</option>
                                {options.classes.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.academicYear})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Section (optional)
                            </label>
                            <select
                                value={sectionId}
                                onChange={(e) => setSectionId(e.target.value)}
                                disabled={!classId}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 disabled:bg-gray-100"
                            >
                                <option value="">All Sections</option>
                                {filteredSections.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Total Marks *
                            </label>
                            <input
                                type="number"
                                min={1}
                                max={1000}
                                required
                                value={totalMarks}
                                onChange={(e) => setTotalMarks(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Pass Marks *
                            </label>
                            <input
                                type="number"
                                min={0}
                                required
                                value={passMarks}
                                onChange={(e) => setPassMarks(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div className="sm:col-span-2">
                            <label className="mb-1.5 block text-xs font-medium text-gray-700">
                                Subjects *
                            </label>
                            <div className="flex flex-wrap gap-2 rounded-lg border border-gray-200 p-3">
                                {options.subjects.map((sub) => {
                                    const active = selectedSubjectIds.includes(
                                        sub.id
                                    );
                                    return (
                                        <button
                                            key={sub.id}
                                            type="button"
                                            onClick={() =>
                                                toggleSubject(sub.id)
                                            }
                                            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                                                active
                                                    ? "bg-blue-600 text-white"
                                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                            }`}
                                        >
                                            {sub.name} ({sub.code})
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Status
                            </label>
                            <select
                                value={status}
                                onChange={(e) =>
                                    setStatus(
                                        e.target.value as "draft" | "scheduled"
                                    )
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="scheduled">Scheduled</option>
                                <option value="draft">Draft</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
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
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {isSubmitting
                                ? "Saving..."
                                : mode === "create"
                                  ? "Create Exam"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function ExamFormModal({
    isOpen,
    ...props
}: ExamFormModalProps) {
    if (!isOpen) return null;
    return (
        <ExamFormContent
            key={`${props.mode}-${props.exam?.id ?? "new"}`}
            {...props}
        />
    );
}
