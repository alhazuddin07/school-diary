"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { fetchHomeworkSubmissions } from "@/lib/homework-api";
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
                                <p className="mt-2 whitespace-pre-line rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
                                    {sub.content}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
