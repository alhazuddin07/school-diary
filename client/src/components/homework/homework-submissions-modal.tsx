"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, RotateCcw, X } from "lucide-react";

import {
    evaluateHomeworkSubmission,
    fetchHomeworkSubmissions,
    returnHomeworkSubmission,
} from "@/lib/homework-api";
import type {
    HomeworkItem,
    HomeworkSubmissionDetail,
} from "@/types/homework";

interface HomeworkSubmissionsModalProps {
    homework: HomeworkItem | null;
    onClose: () => void;
}

export default function HomeworkSubmissionsModal({
    homework,
    onClose,
}: HomeworkSubmissionsModalProps) {
    const [submissions, setSubmissions] = useState<HomeworkSubmissionDetail[]>(
        []
    );
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeSubId, setActiveSubId] = useState<string | null>(null);
    const [marksInput, setMarksInput] = useState("");
    const [maxMarksInput, setMaxMarksInput] = useState("100");
    const [feedbackInput, setFeedbackInput] = useState("");
    const [formError, setFormError] = useState<string | null>(null);
    const [formSuccess, setFormSuccess] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const openEvaluationForm = (sub: HomeworkSubmissionDetail) => {
        setActiveSubId(sub.id);
        setMarksInput(sub.marks !== null ? String(sub.marks) : "");
        setMaxMarksInput(sub.maxMarks !== null ? String(sub.maxMarks) : "100");
        setFeedbackInput(sub.feedback ?? "");
        setFormError(null);
        setFormSuccess(null);
    };

    const handleSaveEvaluation = async (submissionId: string) => {
        setFormError(null);
        setFormSuccess(null);

        const marks = Number(marksInput);
        const maxMarks = Number(maxMarksInput);

        if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
            setFormError("Maximum marks must be greater than zero.");
            return;
        }
        if (marksInput.trim() === "" || !Number.isFinite(marks) || marks < 0) {
            setFormError("Obtained marks must be zero or a positive number.");
            return;
        }
        if (marks > maxMarks) {
            setFormError("Obtained marks cannot exceed maximum marks.");
            return;
        }

        try {
            setIsSaving(true);
            const updated = await evaluateHomeworkSubmission(submissionId, {
                marks,
                maxMarks,
                feedback: feedbackInput.trim(),
            });
            setSubmissions((prev) =>
                prev.map((s) => (s.id === updated.id ? updated : s))
            );
            setActiveSubId(null);
            setFormSuccess(`Saved evaluation for ${updated.studentName}.`);
        } catch (err) {
            setFormError(
                err instanceof Error
                    ? err.message
                    : "Failed to save evaluation."
            );
        } finally {
            setIsSaving(false);
        }
    };

    const handleReturnSubmission = async (submissionId: string) => {
        setFormError(null);
        setFormSuccess(null);

        if (!feedbackInput.trim()) {
            setFormError(
                "Feedback is required when returning homework for revision."
            );
            return;
        }

        try {
            setIsSaving(true);
            const updated = await returnHomeworkSubmission(submissionId, {
                feedback: feedbackInput.trim(),
            });
            setSubmissions((prev) =>
                prev.map((s) => (s.id === updated.id ? updated : s))
            );
            setActiveSubId(null);
            setFormSuccess(
                `Returned ${updated.studentName}'s submission for revision.`
            );
        } catch (err) {
            setFormError(
                err instanceof Error
                    ? err.message
                    : "Failed to return submission."
            );
        } finally {
            setIsSaving(false);
        }
    };

    useEffect(() => {
        if (!homework) return;

        let isCancelled = false;

        fetchHomeworkSubmissions(homework.id)
            .then((data) => {
                if (!isCancelled) {
                    setSubmissions(data);
                    setError(null);
                }
            })
            .catch((err) => {
                if (!isCancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load submissions."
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
    }, [homework]);

    if (!homework) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">
                            Submissions: {homework.title}
                        </h3>
                        <p className="text-xs text-gray-500">
                            {homework.className} - {homework.sectionName} • Due{" "}
                            {homework.dueDateKey}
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

                {formSuccess && (
                    <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                        {formSuccess}
                    </div>
                )}

                {isLoading ? (
                    <div className="p-8 text-center text-sm text-gray-500">
                        Loading submissions...
                    </div>
                ) : submissions.length === 0 ? (
                    <div className="p-8 text-center text-sm text-gray-500">
                        No students have submitted this homework yet.
                    </div>
                ) : (
                    <ul className="mt-4 divide-y divide-gray-100">
                        {submissions.map((sub) => (
                            <li key={sub.id} className="py-4 first:pt-0 last:pb-0">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <p className="font-semibold text-gray-900">
                                            {sub.studentName}{" "}
                                            <span className="font-mono text-xs font-normal text-gray-500">
                                                ({sub.studentCode} • Roll #
                                                {sub.rollNumber})
                                            </span>
                                        </p>
                                        {sub.submittedAt && (
                                            <span className="text-xs text-gray-500">
                                                Submitted{" "}
                                                {new Date(
                                                    sub.submittedAt
                                                ).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                sub.evaluationStatus ===
                                                "evaluated"
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : sub.evaluationStatus ===
                                                        "returned"
                                                      ? "bg-amber-50 text-amber-700"
                                                      : "bg-gray-100 text-gray-700"
                                            }`}
                                        >
                                            {sub.evaluationStatus ===
                                            "evaluated" ? (
                                                <>
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    Evaluated
                                                </>
                                            ) : sub.evaluationStatus ===
                                              "returned" ? (
                                                <>
                                                    <RotateCcw className="h-3 w-3" />
                                                    Returned
                                                </>
                                            ) : (
                                                "Pending"
                                            )}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                activeSubId === sub.id
                                                    ? setActiveSubId(null)
                                                    : openEvaluationForm(sub)
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                                        >
                                            <Award className="h-3.5 w-3.5" />
                                            {sub.evaluationStatus ===
                                            "evaluated"
                                                ? "Re-evaluate"
                                                : "Evaluate"}
                                        </button>
                                    </div>
                                </div>
                                <p className="mt-2 whitespace-pre-line rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
                                    {sub.content}
                                </p>

                                {(sub.evaluationStatus === "evaluated" ||
                                    sub.evaluationStatus === "returned") &&
                                    activeSubId !== sub.id && (
                                        <div className="mt-2 rounded-lg border border-gray-200 bg-white p-3 text-xs text-gray-700">
                                            {sub.evaluationStatus ===
                                                "evaluated" &&
                                                sub.marks !== null &&
                                                sub.maxMarks !== null && (
                                                    <p className="font-semibold text-emerald-700">
                                                        Marks: {sub.marks} /{" "}
                                                        {sub.maxMarks}
                                                        {sub.percentage !== null
                                                            ? ` (${sub.percentage}%)`
                                                            : ""}
                                                    </p>
                                                )}
                                            {sub.feedback && (
                                                <p className="mt-1 text-gray-600">
                                                    Feedback: {sub.feedback}
                                                </p>
                                            )}
                                            {sub.evaluatedAt && (
                                                <p className="mt-1 text-[11px] text-gray-400">
                                                    Updated{" "}
                                                    {new Date(
                                                        sub.evaluatedAt
                                                    ).toLocaleDateString()}
                                                    {sub.evaluatedByName
                                                        ? ` by ${sub.evaluatedByName}`
                                                        : ""}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                {activeSubId === sub.id && (
                                    <div className="mt-3 space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                                        {formError && (
                                            <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                                                {formError}
                                            </div>
                                        )}
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div>
                                                <label className="mb-1 block text-xs font-medium text-gray-700">
                                                    Marks Obtained
                                                </label>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    step="0.5"
                                                    value={marksInput}
                                                    onChange={(e) =>
                                                        setMarksInput(
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="e.g. 18"
                                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 outline-none focus:border-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-medium text-gray-700">
                                                    Maximum Marks
                                                </label>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    step="0.5"
                                                    value={maxMarksInput}
                                                    onChange={(e) =>
                                                        setMaxMarksInput(
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="e.g. 20"
                                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 outline-none focus:border-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                                Feedback / Comments
                                            </label>
                                            <textarea
                                                rows={2}
                                                value={feedbackInput}
                                                onChange={(e) =>
                                                    setFeedbackInput(
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Write constructive feedback..."
                                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 outline-none focus:border-blue-500"
                                            />
                                        </div>
                                        <div className="flex flex-wrap justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setActiveSubId(null)
                                                }
                                                disabled={isSaving}
                                                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleReturnSubmission(
                                                        sub.id
                                                    )
                                                }
                                                disabled={isSaving}
                                                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                                            >
                                                <RotateCcw className="h-3.5 w-3.5" />
                                                Return for Revision
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleSaveEvaluation(
                                                        sub.id
                                                    )
                                                }
                                                disabled={isSaving}
                                                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                            >
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                {isSaving
                                                    ? "Saving..."
                                                    : "Save Evaluation"}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
