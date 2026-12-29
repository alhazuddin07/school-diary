"use client";

import { useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    GraduationCap,
    Layers,
    School,
    Search,
    Users,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { fetchMyClasses } from "@/lib/teachers-api";
import { isUserRole } from "@/types/dashboard";
import type {
    MyClassAssignmentItem,
    TeacherMyClassesResult,
} from "@/types/teacher";

interface ClassSectionGroup {
    key: string;
    classId: string;
    className: string;
    academicYear: string | null;
    sectionId: string;
    sectionName: string;
    subjects: {
        id: string;
        subjectId: string;
        subjectName: string;
        subjectCode: string;
    }[];
}

export default function MyClassesPage() {
    const { data: session, isPending } = authClient.useSession();
    const role = isUserRole(session?.user.role) ? session.user.role : null;

    const [data, setData] = useState<TeacherMyClassesResult | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [retryCounter, setRetryCounter] = useState(0);

    const [selectedPairKey, setSelectedPairKey] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        if (isPending || role !== "teacher") {
            return;
        }

        let isCancelled = false;

        fetchMyClasses()
            .then((result) => {
                if (!isCancelled) {
                    setData(result);
                    setErrorMessage(null);
                }
            })
            .catch((err) => {
                if (!isCancelled) {
                    setErrorMessage(
                        err instanceof Error
                            ? err.message
                            : "Failed to load your assigned classes."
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
    }, [isPending, role, retryCounter]);

    const classSectionGroups = useMemo<ClassSectionGroup[]>(() => {
        if (!data) return [];
        const map = new Map<string, ClassSectionGroup>();

        for (const item of data.assignments as MyClassAssignmentItem[]) {
            const key = `${item.classId}:${item.sectionId}`;
            const existing = map.get(key);
            const subjectEntry = {
                id: item.id,
                subjectId: item.subjectId,
                subjectName: item.subjectName,
                subjectCode: item.subjectCode,
            };

            if (existing) {
                existing.subjects.push(subjectEntry);
            } else {
                map.set(key, {
                    key,
                    classId: item.classId,
                    className: item.className,
                    academicYear: item.academicYear,
                    sectionId: item.sectionId,
                    sectionName: item.sectionName,
                    subjects: [subjectEntry],
                });
            }
        }

        return Array.from(map.values());
    }, [data]);

    const studentCountsByPair = useMemo(() => {
        const counts = new Map<string, number>();
        if (!data) return counts;
        for (const s of data.students) {
            const key = `${s.classId}:${s.sectionId}`;
            counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        return counts;
    }, [data]);

    const filteredStudents = useMemo(() => {
        if (!data) return [];
        const q = searchQuery.trim().toLowerCase();

        return data.students.filter((student) => {
            if (selectedPairKey !== "all") {
                const pairKey = `${student.classId}:${student.sectionId}`;
                if (pairKey !== selectedPairKey) {
                    return false;
                }
            }

            if (!q) return true;
            return (
                student.name.toLowerCase().includes(q) ||
                student.studentId.toLowerCase().includes(q) ||
                String(student.rollNumber).includes(q)
            );
        });
    }, [data, selectedPairKey, searchQuery]);

    const stats = useMemo(() => {
        if (!data) {
            return { classes: 0, sections: 0, subjects: 0, students: 0 };
        }
        return {
            classes: new Set(data.assignments.map((a) => a.classId)).size,
            sections: new Set(data.assignments.map((a) => a.sectionId)).size,
            subjects: new Set(data.assignments.map((a) => a.subjectId)).size,
            students: data.students.length,
        };
    }, [data]);

    if (isPending) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading session...
            </div>
        );
    }

    if (role !== "teacher") {
        return (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                Only teachers can access My Classes.
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="space-y-6 animate-pulse">
                <div className="space-y-2">
                    <div className="h-7 w-48 rounded-lg bg-gray-200" />
                    <div className="h-4 w-80 rounded-lg bg-gray-100" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((item) => (
                        <div
                            key={item}
                            className="h-24 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                        />
                    ))}
                </div>
                <div className="h-64 rounded-xl border border-gray-200 bg-white p-6 shadow-sm" />
            </div>
        );
    }

    if (errorMessage) {
        return (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                <span>{errorMessage}</span>
                <button
                    type="button"
                    onClick={() => {
                        setIsLoading(true);
                        setErrorMessage(null);
                        setRetryCounter((prev) => prev + 1);
                    }}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                    Retry
                </button>
            </div>
        );
    }

    if (!data) {
        return null;
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">My Classes</h2>
                <p className="mt-1 text-sm text-gray-600">
                    View your active class, section, and subject assignments along with enrolled students.
                </p>
            </div>

            {!data.hasProfile && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Your teacher profile has not been set up yet. Please contact your school administrator to create your profile.
                </div>
            )}

            {data.hasProfile && !data.isActive && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    Your teacher profile is currently inactive. Assigned classes and students are hidden until reactivated by an administrator.
                </div>
            )}

            {/* Overview Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-500">
                        <span>Assigned Classes</span>
                        <School className="h-4 w-4 text-blue-600" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats.classes}
                    </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-500">
                        <span>Assigned Sections</span>
                        <Layers className="h-4 w-4 text-indigo-600" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats.sections}
                    </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-500">
                        <span>Active Subjects</span>
                        <BookOpen className="h-4 w-4 text-emerald-600" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats.subjects}
                    </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-500">
                        <span>Enrolled Students</span>
                        <Users className="h-4 w-4 text-amber-600" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats.students}
                    </p>
                </div>
            </div>

            {/* Assigned Class-Section Cards */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-semibold text-gray-900">
                            Assigned Classes & Subjects
                        </h3>
                        <p className="mt-0.5 text-xs text-gray-500">
                            Select a class & section card to filter the enrolled students below.
                        </p>
                    </div>
                    {selectedPairKey !== "all" && (
                        <button
                            type="button"
                            onClick={() => setSelectedPairKey("all")}
                            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Show All Classes
                        </button>
                    )}
                </div>

                {classSectionGroups.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-dashed border-gray-200 bg-gray-50 p-8 text-center">
                        <BookOpen className="mx-auto h-8 w-8 text-gray-300" />
                        <p className="mt-2 text-sm font-semibold text-gray-900">
                            No active class assignments
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Active class, section, and subject assignments will appear here once assigned by an administrator.
                        </p>
                    </div>
                ) : (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {classSectionGroups.map((group) => {
                            const isSelected = selectedPairKey === group.key;
                            const count =
                                studentCountsByPair.get(group.key) ?? 0;

                            return (
                                <button
                                    key={group.key}
                                    type="button"
                                    onClick={() =>
                                        setSelectedPairKey(
                                            isSelected ? "all" : group.key
                                        )
                                    }
                                    className={`rounded-xl border p-4 text-left transition ${
                                        isSelected
                                            ? "border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20"
                                            : "border-gray-200 bg-gray-50/60 hover:border-blue-300 hover:bg-white"
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h4 className="font-semibold text-gray-900">
                                                {group.className} — Section{" "}
                                                {group.sectionName}
                                            </h4>
                                            {group.academicYear && (
                                                <p className="text-xs text-gray-500">
                                                    Academic Year:{" "}
                                                    {group.academicYear}
                                                </p>
                                            )}
                                        </div>
                                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
                                            {count}{" "}
                                            {count === 1
                                                ? "student"
                                                : "students"}
                                        </span>
                                    </div>

                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                        {group.subjects.map((sub) => (
                                            <span
                                                key={sub.id}
                                                className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                                            >
                                                <span>{sub.subjectName}</span>
                                                {sub.subjectCode && (
                                                    <span className="font-mono text-[11px] text-blue-600">
                                                        ({sub.subjectCode})
                                                    </span>
                                                )}
                                            </span>
                                        ))}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Enrolled Students Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-6 py-4">
                    <div>
                        <h3 className="text-base font-semibold text-gray-900">
                            Enrolled Students ({filteredStudents.length})
                        </h3>
                        <p className="mt-0.5 text-xs text-gray-500">
                            Active students enrolled in your assigned classes and sections.
                        </p>
                    </div>

                    <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search name, student ID, roll..."
                            aria-label="Search enrolled students"
                            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        />
                    </div>
                </div>

                {filteredStudents.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-10 text-center">
                        <GraduationCap className="h-9 w-9 text-gray-300" />
                        <p className="mt-2 text-sm font-semibold text-gray-900">
                            No enrolled students found
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            {data.students.length === 0
                                ? "No active students are enrolled in your assigned classes yet."
                                : "No students match the selected class filter or search query."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-6 py-3">Student Name</th>
                                    <th className="px-6 py-3">Student ID</th>
                                    <th className="px-6 py-3">Roll Number</th>
                                    <th className="px-6 py-3">Class</th>
                                    <th className="px-6 py-3">Section</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {filteredStudents.map((student) => (
                                    <tr
                                        key={student.id}
                                        className="hover:bg-gray-50/70"
                                    >
                                        <td className="px-6 py-3.5 font-medium text-gray-900">
                                            <span className="inline-flex items-center gap-2">
                                                <GraduationCap className="h-4 w-4 text-gray-400" />
                                                {student.name}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3.5 font-mono text-xs text-gray-700">
                                            {student.studentId || "—"}
                                        </td>
                                        <td className="px-6 py-3.5 text-gray-700">
                                            #{student.rollNumber}
                                        </td>
                                        <td className="px-6 py-3.5 text-gray-700">
                                            {student.className}
                                        </td>
                                        <td className="px-6 py-3.5 text-gray-700">
                                            {student.sectionName}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
