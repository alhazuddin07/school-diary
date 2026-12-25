"use client";

import { useEffect, useState } from "react";
import { BookOpen, Calendar, Layers, Users, X } from "lucide-react";

import { fetchSubjectById } from "@/lib/subjects-api";
import type { SubjectItem } from "@/types/subject";

interface SubjectDetailsModalProps {
    subjectId: string | null;
    onClose: () => void;
}

const formatDateTime = (iso: string | null): string => {
    if (!iso) return "—";
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

function SubjectDetailsContent({
    subjectId,
    onClose,
}: {
    subjectId: string;
    onClose: () => void;
}) {
    const [subject, setSubject] = useState<SubjectItem | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isCancelled = false;

        fetchSubjectById(subjectId)
            .then((data) => {
                if (!isCancelled) {
                    setSubject(data);
                    setError(null);
                }
            })
            .catch((err) => {
                if (!isCancelled) {
                    setSubject(null);
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load subject details."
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
    }, [subjectId]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between border-b border-gray-200 pb-4">
                    <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <BookOpen className="h-5 w-5" />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">
                                Subject Details
                            </h2>
                            <p className="text-xs text-gray-500">
                                Curriculum subject overview and class assignments.
                            </p>
                        </div>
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

                {isLoading ? (
                    <div className="py-10 text-center text-sm text-gray-500">
                        Loading subject details...
                    </div>
                ) : error ? (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                ) : !subject ? (
                    <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                        Subject not found.
                    </div>
                ) : (
                    <div className="mt-5 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h3 className="text-xl font-bold text-gray-900">
                                    {subject.name}
                                </h3>
                                <p className="mt-0.5 font-mono text-xs text-gray-500">
                                    Code: {subject.code}
                                </p>
                            </div>
                            <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                    subject.isActive
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-gray-100 text-gray-600"
                                }`}
                            >
                                {subject.isActive ? "Active" : "Inactive"}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-4 text-xs sm:grid-cols-2">
                            <div className="flex items-center gap-2 text-gray-700">
                                <Users className="h-4 w-4 text-gray-400" />
                                <span>
                                    Teacher Assignments:{" "}
                                    <strong className="text-gray-900">
                                        {subject.assignmentCount}
                                    </strong>
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-700">
                                <Layers className="h-4 w-4 text-gray-400" />
                                <span>
                                    Assigned Classes:{" "}
                                    <strong className="text-gray-900">
                                        {subject.classes.length}
                                    </strong>
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                                <Calendar className="h-4 w-4 text-gray-400" />
                                <span>
                                    Created: {formatDateTime(subject.createdAt)}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                                <Calendar className="h-4 w-4 text-gray-400" />
                                <span>
                                    Updated: {formatDateTime(subject.updatedAt)}
                                </span>
                            </div>
                        </div>

                        <div>
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                Assigned Classes
                            </p>
                            {subject.classes.length === 0 ? (
                                <p className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-3 py-3 text-xs text-gray-500">
                                    No classes assigned to this subject yet.
                                </p>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {subject.classes.map((cls) => (
                                        <span
                                            key={cls.id}
                                            className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                                        >
                                            {cls.name} ({cls.academicYear})
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <div className="mt-6 flex justify-end border-t border-gray-200 pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function SubjectDetailsModal({
    subjectId,
    onClose,
}: SubjectDetailsModalProps) {
    if (!subjectId) {
        return null;
    }

    return (
        <SubjectDetailsContent
            key={subjectId}
            subjectId={subjectId}
            onClose={onClose}
        />
    );
}
