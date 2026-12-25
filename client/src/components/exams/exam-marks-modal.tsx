"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";

import {
    createExamResult,
    fetchExamMarksSheet,
    updateExamResult,
} from "@/lib/exams-api";
import type { ExamItem, ExamMarksSheet, ExamResultItem } from "@/types/exams";

interface ExamMarksModalProps {
    exam: ExamItem | null;
    onClose: () => void;
    onUpdated: () => void;
}

export default function ExamMarksModal({
    exam,
    onClose,
    onUpdated,
}: ExamMarksModalProps) {
    const [sheet, setSheet] = useState<ExamMarksSheet | null>(null);
    const [selectedSubjectId, setSelectedSubjectId] = useState("");
    const [marksDrafts, setMarksDrafts] = useState<Record<string, string>>({});
    const [feedbackDrafts, setFeedbackDrafts] = useState<
        Record<string, string>
    >({});
    const [isLoading, setIsLoading] = useState(true);
    const [savingStudentId, setSavingStudentId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    useEffect(() => {
        if (!exam) return;
        let isCancelled = false;

        fetchExamMarksSheet(exam.id)
            .then((data) => {
                if (isCancelled) return;
                setSheet(data);
                const firstSub = data.allowedSubjects[0]?.id ?? "";
                setSelectedSubjectId(firstSub);
                setError(null);
            })
            .catch((err) => {
                if (!isCancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load marks sheet."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) setIsLoading(false);
            });

        return () => {
            isCancelled = true;
        };
    }, [exam]);

    if (!exam) return null;

    const existingForSubject = new Map<string, ExamResultItem>();
    if (sheet && selectedSubjectId) {
        for (const r of sheet.results) {
            if (r.subjectId === selectedSubjectId) {
                existingForSubject.set(r.studentId, r);
            }
        }
    }

    const handleSave = async (studentId: string, studentName: string) => {
        if (!sheet || !selectedSubjectId) return;
        setError(null);
        setFeedback(null);

        const existing = existingForSubject.get(studentId);
        const rawMarks =
            marksDrafts[`${studentId}:${selectedSubjectId}`] ??
            (existing ? String(existing.marksObtained) : "");
        const marks = Number(rawMarks);

        if (
            rawMarks.trim() === "" ||
            !Number.isFinite(marks) ||
            marks < 0 ||
            marks > sheet.exam.totalMarks
        ) {
            setError(
                `Marks for ${studentName} must be between 0 and ${sheet.exam.totalMarks}.`
            );
            return;
        }

        const fb =
            feedbackDrafts[`${studentId}:${selectedSubjectId}`] ??
            existing?.feedback ??
            "";

        try {
            setSavingStudentId(studentId);
            const saved = existing
                ? await updateExamResult(sheet.exam.id, {
                      studentId,
                      subjectId: selectedSubjectId,
                      marksObtained: marks,
                      feedback: fb,
                  })
                : await createExamResult(sheet.exam.id, {
                      studentId,
                      subjectId: selectedSubjectId,
                      marksObtained: marks,
                      feedback: fb,
                  });

            setSheet((prev) => {
                if (!prev) return prev;
                const filtered = prev.results.filter(
                    (r) =>
                        !(
                            r.studentId === saved.studentId &&
                            r.subjectId === saved.subjectId
                        )
                );
                return { ...prev, results: [...filtered, saved] };
            });
            setFeedback(
                `Saved ${saved.marksObtained}/${saved.totalMarks} (${saved.grade}) for ${studentName}.`
            );
            onUpdated();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to save marks."
            );
        } finally {
            setSavingStudentId(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">
                            Marks Entry: {exam.title}
                        </h3>
                        <p className="text-xs text-gray-500">
                            {exam.className}
                            {exam.sectionName ? ` - ${exam.sectionName}` : ""}{" "}
                            • Total: {exam.totalMarks} • Pass: {exam.passMarks}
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

                {feedback && (
                    <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                        {feedback}
                    </div>
                )}

                {isLoading ? (
                    <div className="p-8 text-center text-sm text-gray-500">
                        Loading marks sheet...
                    </div>
                ) : !sheet ? null : (
                    <div className="mt-4 space-y-4">
                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Subject
                            </label>
                            <select
                                value={selectedSubjectId}
                                onChange={(e) =>
                                    setSelectedSubjectId(e.target.value)
                                }
                                className="w-full max-w-xs rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                {sheet.allowedSubjects.map((sub) => (
                                    <option key={sub.id} value={sub.id}>
                                        {sub.name} ({sub.code})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {sheet.students.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
                                No active students found for this exam.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 text-sm">
                                    <thead>
                                        <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                                            <th className="py-2 pr-3">Student</th>
                                            <th className="px-2 py-2">Marks</th>
                                            <th className="px-2 py-2">Grade</th>
                                            <th className="px-2 py-2">Feedback</th>
                                            <th className="pl-2 py-2 text-right">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {sheet.students.map((stu) => {
                                            const existing =
                                                existingForSubject.get(stu.id);
                                            const key = `${stu.id}:${selectedSubjectId}`;
                                            const marksVal =
                                                marksDrafts[key] ??
                                                (existing
                                                    ? String(
                                                          existing.marksObtained
                                                      )
                                                    : "");
                                            const fbVal =
                                                feedbackDrafts[key] ??
                                                existing?.feedback ??
                                                "";

                                            return (
                                                <tr key={stu.id}>
                                                    <td className="py-2.5 pr-3">
                                                        <p className="font-medium text-gray-900">
                                                            {stu.name}
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            {stu.studentCode} •
                                                            Roll #{stu.rollNumber}
                                                        </p>
                                                    </td>
                                                    <td className="px-2 py-2.5">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={
                                                                sheet.exam
                                                                    .totalMarks
                                                            }
                                                            step="0.5"
                                                            value={marksVal}
                                                            onChange={(e) =>
                                                                setMarksDrafts(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        [key]: e
                                                                            .target
                                                                            .value,
                                                                    })
                                                                )
                                                            }
                                                            placeholder={`0-${sheet.exam.totalMarks}`}
                                                            className="w-24 rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-900 outline-none focus:border-blue-500"
                                                        />
                                                    </td>
                                                    <td className="px-2 py-2.5">
                                                        {existing ? (
                                                            <span
                                                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                                    existing.isPassed
                                                                        ? "bg-emerald-50 text-emerald-700"
                                                                        : "bg-rose-50 text-rose-700"
                                                                }`}
                                                            >
                                                                {existing.grade}{" "}
                                                                (
                                                                {
                                                                    existing.percentage
                                                                }
                                                                %)
                                                            </span>
                                                        ) : (
                                                            <span className="text-xs text-gray-400">
                                                                —
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-2 py-2.5">
                                                        <input
                                                            type="text"
                                                            value={fbVal}
                                                            onChange={(e) =>
                                                                setFeedbackDrafts(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        [key]: e
                                                                            .target
                                                                            .value,
                                                                    })
                                                                )
                                                            }
                                                            placeholder="Optional feedback"
                                                            className="w-full min-w-[140px] rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-blue-500"
                                                        />
                                                    </td>
                                                    <td className="pl-2 py-2.5 text-right">
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                savingStudentId ===
                                                                stu.id
                                                            }
                                                            onClick={() =>
                                                                void handleSave(
                                                                    stu.id,
                                                                    stu.name
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                                        >
                                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                                            {savingStudentId ===
                                                            stu.id
                                                                ? "Saving..."
                                                                : existing
                                                                  ? "Update"
                                                                  : "Save"}
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
