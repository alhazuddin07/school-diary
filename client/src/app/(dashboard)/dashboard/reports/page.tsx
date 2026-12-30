"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Award,
    BarChart3,
    CheckCircle2,
    ClipboardCheck,
    Download,
    GraduationCap,
    Users,
    XCircle,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { toast } from "@/components/ui/toast";
import {
    exportAcademicReportPng,
    exportAttendanceReportPng,
    exportStudentOverviewReportPng,
} from "@/lib/report-png-export";
import {
    fetchAcademicReport,
    fetchAttendanceReport,
    fetchReportFormOptions,
    fetchStudentOverviewReport,
} from "@/lib/reports-api";
import { isUserRole } from "@/types/dashboard";
import type {
    AcademicPerformanceReportResult,
    AttendanceReportResult,
    ReportFormOptions,
    StudentOverviewReportResult,
} from "@/types/report";

type ReportTab = "attendance" | "academic" | "students";

export default function AdminReportsPage() {
    const { data: session, isPending } = authClient.useSession();
    const role = isUserRole(session?.user.role) ? session.user.role : null;

    const [activeTab, setActiveTab] = useState<ReportTab>("attendance");
    const [options, setOptions] = useState<ReportFormOptions>({
        classes: [],
        sections: [],
        exams: [],
    });

    // Attendance state
    const [attStartDate, setAttStartDate] = useState("");
    const [attEndDate, setAttEndDate] = useState("");
    const [attClassId, setAttClassId] = useState("");
    const [attSectionId, setAttSectionId] = useState("");
    const [attData, setAttData] = useState<AttendanceReportResult | null>(null);
    const [isAttLoading, setIsAttLoading] = useState(true);
    const [attError, setAttError] = useState<string | null>(null);
    const [attRefresh, setAttRefresh] = useState(0);

    // Academic state
    const [acadExamId, setAcadExamId] = useState("");
    const [acadClassId, setAcadClassId] = useState("");
    const [acadSectionId, setAcadSectionId] = useState("");
    const [acadData, setAcadData] =
        useState<AcademicPerformanceReportResult | null>(null);
    const [isAcadLoading, setIsAcadLoading] = useState(true);
    const [acadError, setAcadError] = useState<string | null>(null);
    const [acadRefresh, setAcadRefresh] = useState(0);

    // Student overview state
    const [stuData, setStuData] = useState<StudentOverviewReportResult | null>(
        null
    );
    const [isStuLoading, setIsStuLoading] = useState(true);
    const [stuError, setStuError] = useState<string | null>(null);
    const [stuRefresh, setStuRefresh] = useState(0);

    useEffect(() => {
        if (isPending || role !== "admin") return;
        let isCancelled = false;

        fetchReportFormOptions()
            .then((res) => {
                if (!isCancelled) setOptions(res);
            })
            .catch(() => {
                // Non-blocking fallback
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, role]);

    useEffect(() => {
        if (isPending || role !== "admin") return;
        if (attStartDate && attEndDate && attEndDate < attStartDate) {
            return;
        }
        let isCancelled = false;

        fetchAttendanceReport({
            startDate: attStartDate || undefined,
            endDate: attEndDate || undefined,
            classId: attClassId || undefined,
            sectionId: attSectionId || undefined,
        })
            .then((res) => {
                if (isCancelled) return;
                setAttData(res);
                setAttError(null);
            })
            .catch((err) => {
                if (!isCancelled) {
                    setAttError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load attendance report."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) setIsAttLoading(false);
            });

        return () => {
            isCancelled = true;
        };
    }, [
        isPending,
        role,
        attStartDate,
        attEndDate,
        attClassId,
        attSectionId,
        attRefresh,
    ]);

    useEffect(() => {
        if (isPending || role !== "admin") return;
        let isCancelled = false;

        fetchAcademicReport({
            examId: acadExamId || undefined,
            classId: acadClassId || undefined,
            sectionId: acadSectionId || undefined,
        })
            .then((res) => {
                if (isCancelled) return;
                setAcadData(res);
                setAcadError(null);
            })
            .catch((err) => {
                if (!isCancelled) {
                    setAcadError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load academic performance report."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) setIsAcadLoading(false);
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, role, acadExamId, acadClassId, acadSectionId, acadRefresh]);

    useEffect(() => {
        if (isPending || role !== "admin") return;
        let isCancelled = false;

        fetchStudentOverviewReport()
            .then((res) => {
                if (isCancelled) return;
                setStuData(res);
                setStuError(null);
            })
            .catch((err) => {
                if (!isCancelled) {
                    setStuError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load student overview report."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) setIsStuLoading(false);
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, role, stuRefresh]);

    const attFilteredSections = useMemo(
        () =>
            attClassId
                ? options.sections.filter((s) => s.classId === attClassId)
                : options.sections,
        [options.sections, attClassId]
    );

    const acadFilteredSections = useMemo(
        () =>
            acadClassId
                ? options.sections.filter((s) => s.classId === acadClassId)
                : options.sections,
        [options.sections, acadClassId]
    );

    const maxDistributionCount = useMemo(() => {
        if (!stuData || stuData.classSectionDistribution.length === 0) return 1;
        return Math.max(
            1,
            ...stuData.classSectionDistribution.map((d) => d.count)
        );
    }, [stuData]);

    const handleDownloadPng = () => {
        try {
            if (activeTab === "attendance") {
                if (!attData) return;
                const cls = options.classes.find((c) => c.id === attClassId);
                const sec = options.sections.find((s) => s.id === attSectionId);
                exportAttendanceReportPng(attData, {
                    startDate: attStartDate || undefined,
                    endDate: attEndDate || undefined,
                    classLabel: cls
                        ? `${cls.name} (${cls.academicYear})`
                        : undefined,
                    sectionLabel: sec?.name,
                });
                toast.add({
                    title: "Report exported",
                    description: "Attendance report PNG downloaded successfully.",
                });
                return;
            }

            if (activeTab === "academic") {
                if (!acadData) return;
                const ex = options.exams.find((e) => e.id === acadExamId);
                const cls = options.classes.find((c) => c.id === acadClassId);
                const sec = options.sections.find(
                    (s) => s.id === acadSectionId
                );
                exportAcademicReportPng(acadData, {
                    examLabel: ex
                        ? `${ex.name} (${ex.academicYear})`
                        : undefined,
                    classLabel: cls
                        ? `${cls.name} (${cls.academicYear})`
                        : undefined,
                    sectionLabel: sec?.name,
                });
                toast.add({
                    title: "Report exported",
                    description:
                        "Academic performance report PNG downloaded successfully.",
                });
                return;
            }

            if (activeTab === "students" && stuData) {
                exportStudentOverviewReportPng(stuData);
                toast.add({
                    title: "Report exported",
                    description:
                        "Student overview report PNG downloaded successfully.",
                });
            }
        } catch (err) {
            toast.add({
                title: "Export failed",
                description:
                    err instanceof Error
                        ? err.message
                        : "Unable to export report PNG.",
            });
        }
    };

    if (isPending) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading session...
            </div>
        );
    }

    if (role !== "admin") {
        return (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                Only administrators can access School Reports.
            </div>
        );
    }

    const attDateRangeInvalid =
        Boolean(attStartDate) &&
        Boolean(attEndDate) &&
        attEndDate < attStartDate;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        School Reports
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Analyze attendance, academic performance, and student enrollment across the school.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveTab("attendance")}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                            activeTab === "attendance"
                                ? "bg-blue-600 text-white shadow-sm"
                                : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                    >
                        <ClipboardCheck className="h-4 w-4" />
                        Attendance
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("academic")}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                            activeTab === "academic"
                                ? "bg-blue-600 text-white shadow-sm"
                                : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                    >
                        <Award className="h-4 w-4" />
                        Academic Performance
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("students")}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                            activeTab === "students"
                                ? "bg-blue-600 text-white shadow-sm"
                                : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                    >
                        <Users className="h-4 w-4" />
                        Student Overview
                    </button>
                </div>
            </div>

            {/* A. Attendance Report */}
            {activeTab === "attendance" && (
                <div className="space-y-6">
                    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                            <div>
                                <label
                                    htmlFor="att-start"
                                    className="block text-xs font-medium text-gray-500"
                                >
                                    Start Date
                                </label>
                                <input
                                    id="att-start"
                                    type="date"
                                    value={attStartDate}
                                    onChange={(e) => {
                                        setIsAttLoading(true);
                                        setAttStartDate(e.target.value);
                                    }}
                                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                />
                            </div>
                            <div>
                                <label
                                    htmlFor="att-end"
                                    className="block text-xs font-medium text-gray-500"
                                >
                                    End Date
                                </label>
                                <input
                                    id="att-end"
                                    type="date"
                                    value={attEndDate}
                                    onChange={(e) => {
                                        setIsAttLoading(true);
                                        setAttEndDate(e.target.value);
                                    }}
                                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                />
                            </div>
                            <div>
                                <label
                                    htmlFor="att-class"
                                    className="block text-xs font-medium text-gray-500"
                                >
                                    Class
                                </label>
                                <select
                                    id="att-class"
                                    value={attClassId}
                                    onChange={(e) => {
                                        setIsAttLoading(true);
                                        setAttClassId(e.target.value);
                                        setAttSectionId("");
                                    }}
                                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="">All Classes</option>
                                    {options.classes.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name} ({c.academicYear})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label
                                    htmlFor="att-section"
                                    className="block text-xs font-medium text-gray-500"
                                >
                                    Section
                                </label>
                                <select
                                    id="att-section"
                                    value={attSectionId}
                                    onChange={(e) => {
                                        setIsAttLoading(true);
                                        setAttSectionId(e.target.value);
                                    }}
                                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="">All Sections</option>
                                    {attFilteredSections.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex items-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsAttLoading(true);
                                        setAttStartDate("");
                                        setAttEndDate("");
                                        setAttClassId("");
                                        setAttSectionId("");
                                    }}
                                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Reset
                                </button>
                                <button
                                    type="button"
                                    disabled={
                                        !attData || attData.students.length === 0
                                    }
                                    onClick={handleDownloadPng}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    <Download className="h-4 w-4" />
                                    Download PNG
                                </button>
                            </div>
                        </div>
                        {attDateRangeInvalid && (
                            <p className="mt-2 text-xs text-red-600">
                                End date cannot be earlier than start date.
                            </p>
                        )}
                    </div>

                    {attError ? (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                            <span>{attError}</span>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsAttLoading(true);
                                    setAttError(null);
                                    setAttRefresh((k) => k + 1);
                                }}
                                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                                Retry
                            </button>
                        </div>
                    ) : isAttLoading ? (
                        <div className="h-48 animate-pulse rounded-xl border border-gray-200 bg-white p-6 shadow-sm" />
                    ) : !attData || attData.students.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-sm">
                            <ClipboardCheck className="mx-auto h-10 w-10 text-gray-300" />
                            <h3 className="mt-3 text-base font-semibold text-gray-900">
                                No attendance records found
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                Adjust the date range, class, or section filters to view attendance reports.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Students Recorded
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-gray-900">
                                        {attData.summary.totalStudents}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Present
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-emerald-700">
                                        {attData.summary.present}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Absent
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-rose-700">
                                        {attData.summary.absent}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Late
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-amber-700">
                                        {attData.summary.late}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Attendance Rate
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-blue-700">
                                        {attData.summary.attendancePercentage}%
                                    </p>
                                </div>
                            </div>

                            {/* Attendance Breakdown Bar Chart */}
                            {attData.summary.totalRecords > 0 && (
                                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                    <div className="flex items-center justify-between text-sm font-semibold text-gray-900">
                                        <span className="inline-flex items-center gap-2">
                                            <BarChart3 className="h-4 w-4 text-blue-600" />
                                            Attendance Status Breakdown (
                                            {attData.summary.totalRecords}{" "}
                                            records)
                                        </span>
                                    </div>
                                    <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-gray-100">
                                        <div
                                            style={{
                                                width: `${(attData.summary.present / attData.summary.totalRecords) * 100}%`,
                                            }}
                                            className="bg-emerald-500"
                                            title={`Present: ${attData.summary.present}`}
                                        />
                                        <div
                                            style={{
                                                width: `${(attData.summary.late / attData.summary.totalRecords) * 100}%`,
                                            }}
                                            className="bg-amber-400"
                                            title={`Late: ${attData.summary.late}`}
                                        />
                                        <div
                                            style={{
                                                width: `${(attData.summary.excused / attData.summary.totalRecords) * 100}%`,
                                            }}
                                            className="bg-sky-400"
                                            title={`Excused: ${attData.summary.excused}`}
                                        />
                                        <div
                                            style={{
                                                width: `${(attData.summary.absent / attData.summary.totalRecords) * 100}%`,
                                            }}
                                            className="bg-rose-500"
                                            title={`Absent: ${attData.summary.absent}`}
                                        />
                                    </div>
                                    <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-gray-600">
                                        <span>
                                            Present: {attData.summary.present}
                                        </span>
                                        <span>
                                            Late: {attData.summary.late}
                                        </span>
                                        <span>
                                            Excused: {attData.summary.excused}
                                        </span>
                                        <span>
                                            Absent: {attData.summary.absent}
                                        </span>
                                    </div>
                                </div>
                            )}

                            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                                        <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            <tr>
                                                <th className="px-4 py-3">
                                                    Student
                                                </th>
                                                <th className="px-4 py-3">
                                                    ID
                                                </th>
                                                <th className="px-4 py-3">
                                                    Class / Section
                                                </th>
                                                <th className="px-4 py-3">
                                                    Present
                                                </th>
                                                <th className="px-4 py-3">
                                                    Absent
                                                </th>
                                                <th className="px-4 py-3">
                                                    Late
                                                </th>
                                                <th className="px-4 py-3">
                                                    Rate
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 bg-white">
                                            {attData.students.map((row) => (
                                                <tr
                                                    key={row.studentId}
                                                    className="hover:bg-gray-50/70"
                                                >
                                                    <td className="px-4 py-3 font-medium text-gray-900">
                                                        {row.studentName}
                                                    </td>
                                                    <td className="px-4 py-3 font-mono text-xs text-gray-600">
                                                        {row.studentCode || "—"}
                                                    </td>
                                                    <td className="px-4 py-3 text-gray-700">
                                                        {row.className ?? "—"}
                                                        {row.sectionName
                                                            ? ` - ${row.sectionName}`
                                                            : ""}
                                                    </td>
                                                    <td className="px-4 py-3 text-emerald-700">
                                                        {row.present}
                                                    </td>
                                                    <td className="px-4 py-3 text-rose-700">
                                                        {row.absent}
                                                    </td>
                                                    <td className="px-4 py-3 text-amber-700">
                                                        {row.late}
                                                    </td>
                                                    <td className="px-4 py-3 font-semibold text-blue-700">
                                                        {
                                                            row.attendancePercentage
                                                        }
                                                        %
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* B. Academic Performance Report */}
            {activeTab === "academic" && (
                <div className="space-y-6">
                    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <label
                                    htmlFor="acad-exam"
                                    className="block text-xs font-medium text-gray-500"
                                >
                                    Exam
                                </label>
                                <select
                                    id="acad-exam"
                                    value={acadExamId}
                                    onChange={(e) => {
                                        setIsAcadLoading(true);
                                        setAcadExamId(e.target.value);
                                    }}
                                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="">All Exams</option>
                                    {options.exams.map((ex) => (
                                        <option key={ex.id} value={ex.id}>
                                            {ex.name} ({ex.academicYear})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label
                                    htmlFor="acad-class"
                                    className="block text-xs font-medium text-gray-500"
                                >
                                    Class
                                </label>
                                <select
                                    id="acad-class"
                                    value={acadClassId}
                                    onChange={(e) => {
                                        setIsAcadLoading(true);
                                        setAcadClassId(e.target.value);
                                        setAcadSectionId("");
                                    }}
                                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="">All Classes</option>
                                    {options.classes.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name} ({c.academicYear})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label
                                    htmlFor="acad-section"
                                    className="block text-xs font-medium text-gray-500"
                                >
                                    Section
                                </label>
                                <select
                                    id="acad-section"
                                    value={acadSectionId}
                                    onChange={(e) => {
                                        setIsAcadLoading(true);
                                        setAcadSectionId(e.target.value);
                                    }}
                                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="">All Sections</option>
                                    {acadFilteredSections.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex items-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsAcadLoading(true);
                                        setAcadExamId("");
                                        setAcadClassId("");
                                        setAcadSectionId("");
                                    }}
                                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Reset
                                </button>
                                <button
                                    type="button"
                                    disabled={
                                        !acadData ||
                                        acadData.results.length === 0
                                    }
                                    onClick={handleDownloadPng}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    <Download className="h-4 w-4" />
                                    Download PNG
                                </button>
                            </div>
                        </div>
                    </div>

                    {acadError ? (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                            <span>{acadError}</span>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsAcadLoading(true);
                                    setAcadError(null);
                                    setAcadRefresh((k) => k + 1);
                                }}
                                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                                Retry
                            </button>
                        </div>
                    ) : isAcadLoading ? (
                        <div className="h-48 animate-pulse rounded-xl border border-gray-200 bg-white p-6 shadow-sm" />
                    ) : !acadData || acadData.results.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-sm">
                            <Award className="mx-auto h-10 w-10 text-gray-300" />
                            <h3 className="mt-3 text-base font-semibold text-gray-900">
                                No exam results found
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                No graded results match the selected exam, class, or section filters.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Total Students
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-gray-900">
                                        {acadData.summary.totalStudents}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Passed Entries
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-emerald-700">
                                        {acadData.summary.passed}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Failed Entries
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-rose-700">
                                        {acadData.summary.failed}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Average Marks
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-gray-900">
                                        {acadData.summary.averageMarks}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Pass Percentage
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-blue-700">
                                        {acadData.summary.passPercentage}%
                                    </p>
                                </div>
                            </div>

                            {acadData.examBreakdown.length > 0 && (
                                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                    <h3 className="text-sm font-semibold text-gray-900">
                                        Exam-wise Pass Rate
                                    </h3>
                                    <div className="mt-3 space-y-3">
                                        {acadData.examBreakdown.map((ex) => (
                                            <div
                                                key={ex.examId}
                                                className="space-y-1"
                                            >
                                                <div className="flex flex-wrap items-center justify-between text-xs">
                                                    <span className="font-medium text-gray-800">
                                                        {ex.examName}
                                                        {ex.className
                                                            ? ` (${ex.className})`
                                                            : ""}
                                                    </span>
                                                    <span className="text-gray-600">
                                                        {ex.passPercentage}%
                                                        pass • Avg{" "}
                                                        {ex.averagePercentage}%
                                                    </span>
                                                </div>
                                                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                                                    <div
                                                        style={{
                                                            width: `${ex.passPercentage}%`,
                                                        }}
                                                        className="h-full rounded-full bg-blue-600"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                                        <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            <tr>
                                                <th className="px-4 py-3">
                                                    Student
                                                </th>
                                                <th className="px-4 py-3">
                                                    Exam
                                                </th>
                                                <th className="px-4 py-3">
                                                    Subject
                                                </th>
                                                <th className="px-4 py-3">
                                                    Marks
                                                </th>
                                                <th className="px-4 py-3">
                                                    Grade
                                                </th>
                                                <th className="px-4 py-3">
                                                    Result
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 bg-white">
                                            {acadData.results.map((r) => (
                                                <tr
                                                    key={r.id}
                                                    className="hover:bg-gray-50/70"
                                                >
                                                    <td className="px-4 py-3">
                                                        <p className="font-medium text-gray-900">
                                                            {r.studentName}
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            {r.studentCode} •{" "}
                                                            {r.className ?? "—"}
                                                            {r.sectionName
                                                                ? ` - ${r.sectionName}`
                                                                : ""}
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-3 text-gray-700">
                                                        {r.examName}
                                                    </td>
                                                    <td className="px-4 py-3 text-gray-700">
                                                        {r.subjectName}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium text-gray-900">
                                                        {r.marksObtained} /{" "}
                                                        {r.totalMarks} (
                                                        {r.percentage}%)
                                                    </td>
                                                    <td className="px-4 py-3 font-semibold text-gray-900">
                                                        {r.grade}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                                r.isPassed
                                                                    ? "bg-emerald-50 text-emerald-700"
                                                                    : "bg-rose-50 text-rose-700"
                                                            }`}
                                                        >
                                                            {r.isPassed ? (
                                                                <CheckCircle2 className="h-3 w-3" />
                                                            ) : (
                                                                <XCircle className="h-3 w-3" />
                                                            )}
                                                            {r.isPassed
                                                                ? "Passed"
                                                                : "Failed"}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* C. Student Overview Report */}
            {activeTab === "students" && (
                <div className="space-y-6">
                    {stuError ? (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                            <span>{stuError}</span>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsStuLoading(true);
                                    setStuError(null);
                                    setStuRefresh((k) => k + 1);
                                }}
                                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                                Retry
                            </button>
                        </div>
                    ) : isStuLoading ? (
                        <div className="h-48 animate-pulse rounded-xl border border-gray-200 bg-white p-6 shadow-sm" />
                    ) : !stuData ? null : (
                        <>
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                        <p className="text-xs font-medium text-gray-500">
                                            Total Active Students
                                        </p>
                                        <p className="mt-1 text-2xl font-bold text-emerald-700">
                                            {stuData.totalActiveStudents}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                        <p className="text-xs font-medium text-gray-500">
                                            Inactive Students
                                        </p>
                                        <p className="mt-1 text-2xl font-bold text-gray-600">
                                            {stuData.totalInactiveStudents}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                        <p className="text-xs font-medium text-gray-500">
                                            Class & Section Groups
                                        </p>
                                        <p className="mt-1 text-2xl font-bold text-blue-700">
                                            {
                                                stuData.classSectionDistribution
                                                    .length
                                            }
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    disabled={
                                        stuData.classSectionDistribution
                                            .length === 0
                                    }
                                    onClick={handleDownloadPng}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
                                >
                                    <Download className="h-4 w-4" />
                                    Download PNG
                                </button>
                            </div>

                            {stuData.classSectionDistribution.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-sm">
                                    <GraduationCap className="mx-auto h-10 w-10 text-gray-300" />
                                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                                        No active students enrolled
                                    </h3>
                                </div>
                            ) : (
                                <div className="grid gap-6 lg:grid-cols-2">
                                    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                        <h3 className="text-sm font-semibold text-gray-900">
                                            Distribution by Class & Section
                                        </h3>
                                        <div className="mt-4 space-y-3">
                                            {stuData.classSectionDistribution.map(
                                                (row) => (
                                                    <div
                                                        key={`${row.classId}:${row.sectionId}`}
                                                        className="space-y-1"
                                                    >
                                                        <div className="flex items-center justify-between text-xs">
                                                            <span className="font-medium text-gray-800">
                                                                {row.className}{" "}
                                                                — Section{" "}
                                                                {
                                                                    row.sectionName
                                                                }
                                                            </span>
                                                            <span className="font-semibold text-gray-700">
                                                                {row.count}{" "}
                                                                {row.count === 1
                                                                    ? "student"
                                                                    : "students"}
                                                            </span>
                                                        </div>
                                                        <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                                                            <div
                                                                style={{
                                                                    width: `${(row.count / maxDistributionCount) * 100}%`,
                                                                }}
                                                                className="h-full rounded-full bg-blue-600"
                                                            />
                                                        </div>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    </div>

                                    {stuData.genderDistribution.length > 0 && (
                                        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                            <h3 className="text-sm font-semibold text-gray-900">
                                                Gender Distribution (Active Students)
                                            </h3>
                                            <div className="mt-4 space-y-3">
                                                {stuData.genderDistribution.map(
                                                    (g) => {
                                                        const pct =
                                                            stuData.totalActiveStudents >
                                                            0
                                                                ? Math.round(
                                                                      (g.count /
                                                                          stuData.totalActiveStudents) *
                                                                          100
                                                                  )
                                                                : 0;
                                                        return (
                                                            <div
                                                                key={g.gender}
                                                                className="space-y-1"
                                                            >
                                                                <div className="flex items-center justify-between text-xs">
                                                                    <span className="font-medium capitalize text-gray-800">
                                                                        {
                                                                            g.gender
                                                                        }
                                                                    </span>
                                                                    <span className="font-semibold text-gray-700">
                                                                        {
                                                                            g.count
                                                                        }{" "}
                                                                        ({pct}%)
                                                                    </span>
                                                                </div>
                                                                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                                                                    <div
                                                                        style={{
                                                                            width: `${pct}%`,
                                                                        }}
                                                                        className="h-full rounded-full bg-indigo-600"
                                                                    />
                                                                </div>
                                                            </div>
                                                        );
                                                    }
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
