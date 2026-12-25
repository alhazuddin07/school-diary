"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, XCircle } from "lucide-react";

import {
    fetchChildrenPublishedResults,
    fetchExamFormOptions,
    fetchMyPublishedResults,
} from "@/lib/exams-api";
import {
    EXAM_TYPE_LABELS,
    type ExamFormOptions,
    type PublishedExamResultGroup,
} from "@/types/exams";
import type { UserRole } from "@/types/dashboard";

interface ResultsViewProps {
    userRole: UserRole;
}

export default function ResultsView({ userRole }: ResultsViewProps) {
    const isParent = userRole === "parent";
    const [groups, setGroups] = useState<PublishedExamResultGroup[]>([]);
    const [children, setChildren] = useState<ExamFormOptions["children"]>([]);
    const [selectedStudentId, setSelectedStudentId] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isParent) return;
        fetchExamFormOptions()
            .then((opts) => setChildren(opts.children))
            .catch(() => {
                // Non-blocking
            });
    }, [isParent]);

    useEffect(() => {
        let isCancelled = false;

        const loader = isParent
            ? fetchChildrenPublishedResults(selectedStudentId || undefined)
            : fetchMyPublishedResults();

        loader
            .then((data) => {
                if (!isCancelled) {
                    setGroups(data);
                    setError(null);
                }
            })
            .catch((err) => {
                if (!isCancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load results."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) setIsLoading(false);
            });

        return () => {
            isCancelled = true;
        };
    }, [isParent, selectedStudentId]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        {isParent ? "Children's Exam Results" : "My Exam Results"}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        View published exam marks, percentages, grades, and pass/fail status.
                    </p>
                </div>

                {isParent && children.length > 0 && (
                    <select
                        aria-label="Filter by child"
                        value={selectedStudentId}
                        onChange={(e) => {
                            setIsLoading(true);
                            setSelectedStudentId(e.target.value);
                        }}
                        className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                    >
                        <option value="">All Linked Children</option>
                        {children.map((c) => (
                            <option key={c.studentId} value={c.studentId}>
                                {c.name} ({c.studentCode})
                            </option>
                        ))}
                    </select>
                )}
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {isLoading ? (
                <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
                    Loading published results...
                </div>
            ) : groups.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                    <Award className="h-10 w-10 text-gray-300" />
                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                        No published results yet
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-gray-500">
                        Published exam results will appear here once released by your school.
                    </p>
                </div>
            ) : (
                <div className="space-y-6">
                    {groups.map((g) => (
                        <section
                            key={`${g.examId}:${g.studentId}`}
                            className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
                                            {EXAM_TYPE_LABELS[g.examType]}
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                g.overallPassed
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-rose-50 text-rose-700"
                                            }`}
                                        >
                                            {g.overallPassed ? (
                                                <>
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    Passed
                                                </>
                                            ) : (
                                                <>
                                                    <XCircle className="h-3.5 w-3.5" />
                                                    Failed
                                                </>
                                            )}
                                        </span>
                                    </div>
                                    <h3 className="mt-2 text-lg font-bold text-gray-900">
                                        {g.examTitle}
                                    </h3>
                                    <p className="text-xs text-gray-500">
                                        {g.studentName} ({g.studentCode}) •{" "}
                                        {g.className ?? "Class"}
                                        {g.sectionName
                                            ? ` - ${g.sectionName}`
                                            : ""}{" "}
                                        • {g.examDateKey}
                                    </p>
                                </div>

                                <div className="rounded-xl bg-gray-50 px-4 py-2.5 text-right">
                                    <p className="text-xs text-gray-500">
                                        Overall Score
                                    </p>
                                    <p className="text-lg font-bold text-gray-900">
                                        {g.totalObtained} / {g.totalPossible} (
                                        {g.overallPercentage}%)
                                    </p>
                                    <p className="text-xs font-semibold text-blue-700">
                                        Grade: {g.overallGrade}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-4 overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 text-sm">
                                    <thead>
                                        <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                                            <th className="py-2 pr-3">Subject</th>
                                            <th className="px-2 py-2">Marks</th>
                                            <th className="px-2 py-2">%</th>
                                            <th className="px-2 py-2">Grade</th>
                                            <th className="px-2 py-2">Result</th>
                                            <th className="pl-2 py-2">
                                                Feedback
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {g.subjects.map((sub) => (
                                            <tr key={sub.subjectId}>
                                                <td className="py-2.5 pr-3 font-medium text-gray-900">
                                                    {sub.subjectName}{" "}
                                                    <span className="font-mono text-xs text-gray-400">
                                                        ({sub.subjectCode})
                                                    </span>
                                                </td>
                                                <td className="px-2 py-2.5">
                                                    {sub.marksObtained} /{" "}
                                                    {sub.totalMarks}
                                                </td>
                                                <td className="px-2 py-2.5">
                                                    {sub.percentage}%
                                                </td>
                                                <td className="px-2 py-2.5 font-semibold">
                                                    {sub.grade}
                                                </td>
                                                <td className="px-2 py-2.5">
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                                            sub.isPassed
                                                                ? "bg-emerald-50 text-emerald-700"
                                                                : "bg-rose-50 text-rose-700"
                                                        }`}
                                                    >
                                                        {sub.isPassed
                                                            ? "Pass"
                                                            : "Fail"}
                                                    </span>
                                                </td>
                                                <td className="pl-2 py-2.5 text-xs text-gray-600">
                                                    {sub.feedback ?? "—"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}
