"use client";

import { useEffect, useState } from "react";
import {
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ClipboardCheck,
    FileBarChart2,
    Pencil,
    Search,
    X,
} from "lucide-react";

import {
    fetchAttendanceFormOptions,
    fetchAttendanceRecords,
    fetchAttendanceReport,
    fetchAttendanceSheet,
    submitBulkAttendance,
    updateAttendanceRecord,
} from "@/lib/attendance-api";
import { authClient } from "@/lib/auth-client";
import type {
    AttendanceFormOptions,
    AttendancePaginationMeta,
    AttendanceRecordItem,
    AttendanceReportResponse,
    AttendanceSheetStudent,
    AttendanceStatus,
    AttendanceSummaryStats,
} from "@/types/attendance";
import { isUserRole } from "@/types/dashboard";

const STATUS_OPTIONS: {
    value: AttendanceStatus;
    label: string;
    badgeClass: string;
    activeBtnClass: string;
}[] = [
    {
        value: "present",
        label: "Present",
        badgeClass: "bg-emerald-50 text-emerald-700",
        activeBtnClass: "bg-emerald-600 text-white border-emerald-600",
    },
    {
        value: "absent",
        label: "Absent",
        badgeClass: "bg-rose-50 text-rose-700",
        activeBtnClass: "bg-rose-600 text-white border-rose-600",
    },
    {
        value: "late",
        label: "Late",
        badgeClass: "bg-amber-50 text-amber-700",
        activeBtnClass: "bg-amber-500 text-white border-amber-500",
    },
    {
        value: "excused",
        label: "Excused",
        badgeClass: "bg-sky-50 text-sky-700",
        activeBtnClass: "bg-sky-600 text-white border-sky-600",
    },
];

const getTodayKey = (): string => new Date().toISOString().slice(0, 10);

const EMPTY_OPTIONS: AttendanceFormOptions = {
    classes: [],
    sections: [],
    students: [],
};

const EMPTY_SUMMARY: AttendanceSummaryStats = {
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    total: 0,
    attendanceRate: 0,
};

interface DraftEntry {
    status: AttendanceStatus;
    remarks: string;
}

export default function AttendanceWorkspace() {
    const { data: session } = authClient.useSession();
    const userRole = isUserRole(session?.user.role) ? session.user.role : null;
    const canMark = userRole === "admin" || userRole === "teacher";

    const [activeTab, setActiveTab] = useState<"mark" | "history">(
        canMark ? "mark" : "history"
    );

    const [options, setOptions] = useState<AttendanceFormOptions>(EMPTY_OPTIONS);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Mark Attendance state
    const [sheetClassId, setSheetClassId] = useState("");
    const [sheetSectionId, setSheetSectionId] = useState("");
    const [sheetDate, setSheetDate] = useState(getTodayKey());
    const [sheetStudents, setSheetStudents] = useState<AttendanceSheetStudent[]>([]);
    const [drafts, setDrafts] = useState<Record<string, DraftEntry>>({});
    const [isLoadingSheet, setIsLoadingSheet] = useState(false);
    const [isSavingSheet, setIsSavingSheet] = useState(false);
    const [sheetRefreshKey, setSheetRefreshKey] = useState(0);

    // History & Report state
    const [records, setRecords] = useState<AttendanceRecordItem[]>([]);
    const [summary, setSummary] = useState<AttendanceSummaryStats>(EMPTY_SUMMARY);
    const [report, setReport] = useState<AttendanceReportResponse | null>(null);
    const [pagination, setPagination] = useState<AttendancePaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [filterClassId, setFilterClassId] = useState("");
    const [filterSectionId, setFilterSectionId] = useState("");
    const [filterStudentId, setFilterStudentId] = useState("");
    const [filterStatus, setFilterStatus] = useState<"all" | AttendanceStatus>("all");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [page, setPage] = useState(1);
    const [isLoadingHistory, setIsLoadingHistory] = useState(true);
    const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

    // Edit single record modal
    const [editingRecord, setEditingRecord] = useState<AttendanceRecordItem | null>(null);
    const [editStatus, setEditStatus] = useState<AttendanceStatus>("present");
    const [editRemarks, setEditRemarks] = useState("");
    const [isUpdatingRecord, setIsUpdatingRecord] = useState(false);

    useEffect(() => {
        let isCancelled = false;

        fetchAttendanceFormOptions()
            .then((data) => {
                if (!isCancelled) {
                    setOptions(data);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load attendance options."
                    );
                }
            });

        return () => {
            isCancelled = true;
        };
    }, []);

    // Load attendance sheet when class, section, and date are chosen
    useEffect(() => {
        if (!canMark || !sheetClassId || !sheetSectionId || !sheetDate) {
            return;
        }

        let isCancelled = false;

        fetchAttendanceSheet({
            classId: sheetClassId,
            sectionId: sheetSectionId,
            date: sheetDate,
        })
            .then((sheet) => {
                if (!isCancelled) {
                    setSheetStudents(sheet.students);
                    const nextDrafts: Record<string, DraftEntry> = {};
                    for (const stu of sheet.students) {
                        nextDrafts[stu.studentId] = {
                            status: stu.status ?? "present",
                            remarks: stu.remarks ?? "",
                        };
                    }
                    setDrafts(nextDrafts);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load attendance sheet."
                    );
                    setSheetStudents([]);
                }
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoadingSheet(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [canMark, sheetClassId, sheetSectionId, sheetDate, sheetRefreshKey]);

    // Load history & report
    useEffect(() => {
        let isCancelled = false;

        Promise.all([
            fetchAttendanceRecords({
                search: appliedSearch || undefined,
                classId: filterClassId || undefined,
                sectionId: filterSectionId || undefined,
                studentId: filterStudentId || undefined,
                status: filterStatus,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                page,
                limit: 10,
                sortOrder: "desc",
            }),
            fetchAttendanceReport({
                classId: filterClassId || undefined,
                sectionId: filterSectionId || undefined,
                studentId: filterStudentId || undefined,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
            }),
        ])
            .then(([listRes, reportRes]) => {
                if (!isCancelled) {
                    setRecords(listRes.records);
                    setSummary(listRes.summary);
                    setPagination(listRes.pagination);
                    setReport(reportRes);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load attendance records."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoadingHistory(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [
        appliedSearch,
        filterClassId,
        filterSectionId,
        filterStudentId,
        filterStatus,
        startDate,
        endDate,
        page,
        historyRefreshKey,
    ]);

    const sheetSections = options.sections.filter(
        (s) => s.classId === sheetClassId
    );
    const filterSections = filterClassId
        ? options.sections.filter((s) => s.classId === filterClassId)
        : options.sections;

    const handleSheetClassChange = (nextClassId: string) => {
        setSheetClassId(nextClassId);
        setSheetSectionId("");
        setSheetStudents([]);
        setDrafts({});
    };

    const handleSheetSectionChange = (nextSectionId: string) => {
        setSheetSectionId(nextSectionId);
        if (nextSectionId && sheetClassId && sheetDate) {
            setIsLoadingSheet(true);
        } else {
            setSheetStudents([]);
        }
    };

    const handleSheetDateChange = (nextDate: string) => {
        setSheetDate(nextDate);
        if (sheetClassId && sheetSectionId && nextDate) {
            setIsLoadingSheet(true);
        }
    };

    const updateDraftStatus = (studentId: string, status: AttendanceStatus) => {
        setDrafts((prev) => ({
            ...prev,
            [studentId]: {
                status,
                remarks: prev[studentId]?.remarks ?? "",
            },
        }));
    };

    const updateDraftRemarks = (studentId: string, remarks: string) => {
        setDrafts((prev) => ({
            ...prev,
            [studentId]: {
                status: prev[studentId]?.status ?? "present",
                remarks,
            },
        }));
    };

    const handleMarkAll = (status: AttendanceStatus) => {
        setDrafts((prev) => {
            const next: Record<string, DraftEntry> = { ...prev };
            for (const stu of sheetStudents) {
                next[stu.studentId] = {
                    status,
                    remarks: prev[stu.studentId]?.remarks ?? "",
                };
            }
            return next;
        });
    };

    const handleSaveSheet = async () => {
        if (!sheetClassId || !sheetSectionId || !sheetDate) return;

        const toCreate: {
            studentId: string;
            status: AttendanceStatus;
            remarks?: string;
        }[] = [];
        const toUpdate: {
            attendanceId: string;
            status: AttendanceStatus;
            remarks?: string;
        }[] = [];

        for (const stu of sheetStudents) {
            const draft = drafts[stu.studentId];
            if (!draft) continue;

            const trimmedRemarks = draft.remarks.trim();
            if (!stu.attendanceId) {
                toCreate.push({
                    studentId: stu.studentId,
                    status: draft.status,
                    ...(trimmedRemarks ? { remarks: trimmedRemarks } : {}),
                });
            } else {
                const origRemarks = (stu.remarks ?? "").trim();
                if (
                    draft.status !== stu.status ||
                    trimmedRemarks !== origRemarks
                ) {
                    toUpdate.push({
                        attendanceId: stu.attendanceId,
                        status: draft.status,
                        ...(trimmedRemarks ? { remarks: trimmedRemarks } : {}),
                    });
                }
            }
        }

        if (toCreate.length === 0 && toUpdate.length === 0) {
            setSuccessMessage("No attendance changes to save.");
            return;
        }

        try {
            setIsSavingSheet(true);
            setErrorMessage(null);

            if (toCreate.length > 0) {
                await submitBulkAttendance({
                    classId: sheetClassId,
                    sectionId: sheetSectionId,
                    date: sheetDate,
                    records: toCreate,
                });
            }

            if (toUpdate.length > 0) {
                await Promise.all(
                    toUpdate.map((item) =>
                        updateAttendanceRecord(item.attendanceId, {
                            status: item.status,
                            ...(item.remarks !== undefined
                                ? { remarks: item.remarks }
                                : {}),
                        })
                    )
                );
            }

            setSuccessMessage(
                `Attendance saved (${toCreate.length} created, ${toUpdate.length} updated).`
            );
            setIsLoadingSheet(true);
            setSheetRefreshKey((k) => k + 1);
            setIsLoadingHistory(true);
            setHistoryRefreshKey((k) => k + 1);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to save attendance."
            );
        } finally {
            setIsSavingSheet(false);
        }
    };

    const handleOpenEditRecord = (rec: AttendanceRecordItem) => {
        setEditingRecord(rec);
        setEditStatus(rec.status);
        setEditRemarks(rec.remarks ?? "");
    };

    const handleSaveEditRecord = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingRecord) return;

        try {
            setIsUpdatingRecord(true);
            setErrorMessage(null);
            await updateAttendanceRecord(editingRecord.id, {
                status: editStatus,
                ...(editRemarks.trim() ? { remarks: editRemarks.trim() } : {}),
            });
            setEditingRecord(null);
            setSuccessMessage("Attendance record updated successfully.");
            setIsLoadingHistory(true);
            setHistoryRefreshKey((k) => k + 1);
            if (sheetClassId && sheetSectionId) {
                setIsLoadingSheet(true);
                setSheetRefreshKey((k) => k + 1);
            }
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to update attendance record."
            );
        } finally {
            setIsUpdatingRecord(false);
        }
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoadingHistory(true);
        setPage(1);
        setAppliedSearch(searchInput.trim());
    };

    const getBadgeClass = (status: AttendanceStatus): string => {
        return (
            STATUS_OPTIONS.find((opt) => opt.value === status)?.badgeClass ??
            "bg-gray-100 text-gray-700"
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        {canMark ? "Attendance Management" : "Attendance"}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        {canMark
                            ? "Mark daily student attendance, review attendance history, and view reports."
                            : "View attendance history, summary statistics, and percentage."}
                    </p>
                </div>

                {canMark && (
                    <div className="flex rounded-lg border border-gray-200 bg-white p-1 shadow-sm">
                        <button
                            type="button"
                            onClick={() => setActiveTab("mark")}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
                                activeTab === "mark"
                                    ? "bg-blue-600 text-white"
                                    : "text-gray-600 hover:bg-gray-100"
                            }`}
                        >
                            <ClipboardCheck className="h-4 w-4" />
                            Mark Attendance
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("history")}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
                                activeTab === "history"
                                    ? "bg-blue-600 text-white"
                                    : "text-gray-600 hover:bg-gray-100"
                            }`}
                        >
                            <FileBarChart2 className="h-4 w-4" />
                            History &amp; Reports
                        </button>
                    </div>
                )}
            </div>

            {successMessage && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    <span>{successMessage}</span>
                    <button
                        type="button"
                        onClick={() => setSuccessMessage(null)}
                        className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {errorMessage && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {errorMessage}
                </div>
            )}

            {/* MARK ATTENDANCE TAB (Admin & Teacher only) */}
            {canMark && activeTab === "mark" && (
                <div className="space-y-6">
                    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <label
                                    htmlFor="att-class"
                                    className="mb-1.5 block text-sm font-medium text-gray-700"
                                >
                                    Class *
                                </label>
                                <select
                                    id="att-class"
                                    value={sheetClassId}
                                    onChange={(e) =>
                                        handleSheetClassChange(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="">Select class...</option>
                                    {options.classes.map((cls) => (
                                        <option key={cls.id} value={cls.id}>
                                            {cls.name} ({cls.academicYear})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="att-section"
                                    className="mb-1.5 block text-sm font-medium text-gray-700"
                                >
                                    Section *
                                </label>
                                <select
                                    id="att-section"
                                    value={sheetSectionId}
                                    onChange={(e) =>
                                        handleSheetSectionChange(e.target.value)
                                    }
                                    disabled={!sheetClassId}
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 disabled:bg-gray-100"
                                >
                                    <option value="">
                                        {sheetClassId
                                            ? "Select section..."
                                            : "Select class first"}
                                    </option>
                                    {sheetSections.map((sec) => (
                                        <option key={sec.id} value={sec.id}>
                                            {sec.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="att-date"
                                    className="mb-1.5 block text-sm font-medium text-gray-700"
                                >
                                    Date *
                                </label>
                                <input
                                    id="att-date"
                                    type="date"
                                    value={sheetDate}
                                    onChange={(e) =>
                                        handleSheetDateChange(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                        {!sheetClassId || !sheetSectionId ? (
                            <div className="p-10 text-center text-sm text-gray-500">
                                Select a class, section, and date to load the student attendance sheet.
                            </div>
                        ) : isLoadingSheet ? (
                            <div className="p-10 text-center text-sm text-gray-500">
                                Loading attendance sheet...
                            </div>
                        ) : sheetStudents.length === 0 ? (
                            <div className="p-10 text-center text-sm text-gray-500">
                                No active students found in this class and section.
                            </div>
                        ) : (
                            <>
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
                                    <p className="text-xs font-medium text-gray-600">
                                        {sheetStudents.length} active student
                                        {sheetStudents.length !== 1 ? "s" : ""}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-xs text-gray-500">
                                            Mark all:
                                        </span>
                                        {STATUS_OPTIONS.map((opt) => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() =>
                                                    handleMarkAll(opt.value)
                                                }
                                                className="rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="divide-y divide-gray-100">
                                    {sheetStudents.map((stu) => {
                                        const draft = drafts[stu.studentId] ?? {
                                            status: "present" as AttendanceStatus,
                                            remarks: "",
                                        };
                                        return (
                                            <div
                                                key={stu.studentId}
                                                className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-medium text-gray-900">
                                                            {stu.name}
                                                        </p>
                                                        {stu.attendanceId && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                                                <CheckCircle2 className="h-3 w-3" />
                                                                Marked
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-gray-500">
                                                        {stu.studentCode} • Roll #{stu.rollNumber}
                                                    </p>
                                                </div>

                                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {STATUS_OPTIONS.map((opt) => {
                                                            const active =
                                                                draft.status ===
                                                                opt.value;
                                                            return (
                                                                <button
                                                                    key={opt.value}
                                                                    type="button"
                                                                    onClick={() =>
                                                                        updateDraftStatus(
                                                                            stu.studentId,
                                                                            opt.value
                                                                        )
                                                                    }
                                                                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                                                        active
                                                                            ? opt.activeBtnClass
                                                                            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                                                                    }`}
                                                                >
                                                                    {opt.label}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>

                                                    <input
                                                        type="text"
                                                        placeholder="Remarks (optional)"
                                                        value={draft.remarks}
                                                        onChange={(e) =>
                                                            updateDraftRemarks(
                                                                stu.studentId,
                                                                e.target.value
                                                            )
                                                        }
                                                        className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-900 outline-none focus:border-blue-500 sm:w-48"
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="flex justify-end border-t border-gray-200 bg-gray-50 px-4 py-3">
                                    <button
                                        type="button"
                                        onClick={handleSaveSheet}
                                        disabled={isSavingSheet}
                                        className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                                    >
                                        {isSavingSheet
                                            ? "Saving Attendance..."
                                            : "Save Attendance"}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* HISTORY & REPORTS TAB (Also default for Parent & Student) */}
            {(!canMark || activeTab === "history") && (
                <div className="space-y-6">
                    {/* Summary Cards */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                            <p className="text-xs font-medium text-gray-500">
                                Total Records
                            </p>
                            <p className="mt-2 text-2xl font-bold text-gray-900">
                                {summary.total}
                            </p>
                        </div>
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                            <p className="text-xs font-medium text-emerald-700">
                                Present
                            </p>
                            <p className="mt-2 text-2xl font-bold text-emerald-900">
                                {summary.present}
                            </p>
                        </div>
                        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                            <p className="text-xs font-medium text-rose-700">
                                Absent
                            </p>
                            <p className="mt-2 text-2xl font-bold text-rose-900">
                                {summary.absent}
                            </p>
                        </div>
                        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                            <p className="text-xs font-medium text-amber-700">
                                Late
                            </p>
                            <p className="mt-2 text-2xl font-bold text-amber-900">
                                {summary.late}
                            </p>
                        </div>
                        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
                            <p className="text-xs font-medium text-sky-700">
                                Excused
                            </p>
                            <p className="mt-2 text-2xl font-bold text-sky-900">
                                {summary.excused}
                            </p>
                        </div>
                        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                            <p className="text-xs font-medium text-blue-700">
                                Attendance Rate
                            </p>
                            <p className="mt-2 text-2xl font-bold text-blue-900">
                                {summary.total > 0
                                    ? `${summary.attendanceRate}%`
                                    : "—"}
                            </p>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                        <div className="grid gap-3 md:grid-cols-12">
                            <form
                                onSubmit={handleSearchSubmit}
                                className="flex gap-2 md:col-span-4"
                            >
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Search student or remarks..."
                                        value={searchInput}
                                        onChange={(e) =>
                                            setSearchInput(e.target.value)
                                        }
                                        className="w-full rounded-lg border border-gray-300 py-2 pr-3 pl-9 text-sm text-gray-900 outline-none focus:border-blue-500"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800"
                                >
                                    Search
                                </button>
                            </form>

                            {canMark && (
                                <>
                                    <div className="md:col-span-2">
                                        <select
                                            aria-label="Filter by class"
                                            value={filterClassId}
                                            onChange={(e) => {
                                                setIsLoadingHistory(true);
                                                setFilterClassId(e.target.value);
                                                setFilterSectionId("");
                                                setPage(1);
                                            }}
                                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                        >
                                            <option value="">All Classes</option>
                                            {options.classes.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="md:col-span-2">
                                        <select
                                            aria-label="Filter by section"
                                            value={filterSectionId}
                                            onChange={(e) => {
                                                setIsLoadingHistory(true);
                                                setFilterSectionId(
                                                    e.target.value
                                                );
                                                setPage(1);
                                            }}
                                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                        >
                                            <option value="">
                                                All Sections
                                            </option>
                                            {filterSections.map((s) => (
                                                <option key={s.id} value={s.id}>
                                                    {s.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </>
                            )}

                            {options.students.length > 0 &&
                                userRole !== "student" && (
                                    <div className="md:col-span-2">
                                        <select
                                            aria-label="Filter by student"
                                            value={filterStudentId}
                                            onChange={(e) => {
                                                setIsLoadingHistory(true);
                                                setFilterStudentId(
                                                    e.target.value
                                                );
                                                setPage(1);
                                            }}
                                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                        >
                                            <option value="">
                                                All Students
                                            </option>
                                            {options.students.map((stu) => (
                                                <option
                                                    key={stu.id}
                                                    value={stu.id}
                                                >
                                                    {stu.name} ({stu.studentCode})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                            <div className="md:col-span-2">
                                <select
                                    aria-label="Filter by status"
                                    value={filterStatus}
                                    onChange={(e) => {
                                        setIsLoadingHistory(true);
                                        setFilterStatus(
                                            e.target.value as
                                                | "all"
                                                | AttendanceStatus
                                        );
                                        setPage(1);
                                    }}
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    <option value="all">All Status</option>
                                    <option value="present">Present</option>
                                    <option value="absent">Absent</option>
                                    <option value="late">Late</option>
                                    <option value="excused">Excused</option>
                                </select>
                            </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2 text-xs text-gray-600">
                                <Calendar className="h-4 w-4 text-gray-400" />
                                <span>From:</span>
                                <input
                                    type="date"
                                    aria-label="Start date"
                                    value={startDate}
                                    onChange={(e) => {
                                        setIsLoadingHistory(true);
                                        setStartDate(e.target.value);
                                        setPage(1);
                                    }}
                                    className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-900"
                                />
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-600">
                                <span>To:</span>
                                <input
                                    type="date"
                                    aria-label="End date"
                                    value={endDate}
                                    onChange={(e) => {
                                        setIsLoadingHistory(true);
                                        setEndDate(e.target.value);
                                        setPage(1);
                                    }}
                                    className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-900"
                                />
                            </div>
                        </div>
                    </div>

                    {/* History Table */}
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                        {isLoadingHistory ? (
                            <div className="p-10 text-center text-sm text-gray-500">
                                Loading attendance records...
                            </div>
                        ) : records.length === 0 ? (
                            <div className="p-12 text-center text-sm text-gray-500">
                                No attendance records found for the selected filters.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                                    <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                        <tr>
                                            <th className="px-4 py-3.5">Date</th>
                                            <th className="px-4 py-3.5">Student</th>
                                            <th className="px-4 py-3.5">Class &amp; Section</th>
                                            <th className="px-4 py-3.5">Status</th>
                                            <th className="px-4 py-3.5">Remarks</th>
                                            {canMark && (
                                                <th className="px-4 py-3.5 text-right">
                                                    Actions
                                                </th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 bg-white">
                                        {records.map((rec) => (
                                            <tr
                                                key={rec.id}
                                                className="hover:bg-gray-50/70"
                                            >
                                                <td className="px-4 py-3.5 font-mono text-xs text-gray-700">
                                                    {rec.dateKey}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <p className="font-medium text-gray-900">
                                                        {rec.studentName}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        {rec.studentCode} • Roll #
                                                        {rec.rollNumber}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3.5 text-gray-700">
                                                    {rec.className ?? "—"}
                                                    {rec.sectionName
                                                        ? ` - ${rec.sectionName}`
                                                        : ""}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${getBadgeClass(
                                                            rec.status
                                                        )}`}
                                                    >
                                                        {rec.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 text-xs text-gray-600">
                                                    {rec.remarks ?? "—"}
                                                </td>
                                                {canMark && (
                                                    <td className="px-4 py-3.5 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleOpenEditRecord(
                                                                    rec
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" />
                                                            Edit
                                                        </button>
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {pagination.total > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-600">
                                <p>
                                    Showing page{" "}
                                    <span className="font-semibold text-gray-900">
                                        {pagination.page}
                                    </span>{" "}
                                    of{" "}
                                    <span className="font-semibold text-gray-900">
                                        {pagination.totalPages}
                                    </span>{" "}
                                    ({pagination.total} total)
                                </p>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsLoadingHistory(true);
                                            setPage((p) => Math.max(1, p - 1));
                                        }}
                                        disabled={pagination.page <= 1}
                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                        Previous
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsLoadingHistory(true);
                                            setPage((p) =>
                                                Math.min(
                                                    pagination.totalPages,
                                                    p + 1
                                                )
                                            );
                                        }}
                                        disabled={
                                            pagination.page >=
                                            pagination.totalPages
                                        }
                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                                    >
                                        Next
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Student Breakdown Report */}
                    {report && report.studentBreakdown.length > 0 && (
                        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                            <div className="border-b border-gray-200 px-6 py-4">
                                <h3 className="text-base font-semibold text-gray-900">
                                    Student Attendance Report
                                </h3>
                                <p className="text-xs text-gray-500">
                                    Breakdown by student for the selected filters and date range
                                </p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                                    <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                        <tr>
                                            <th className="px-4 py-3">Student</th>
                                            <th className="px-4 py-3">Present</th>
                                            <th className="px-4 py-3">Absent</th>
                                            <th className="px-4 py-3">Late</th>
                                            <th className="px-4 py-3">Excused</th>
                                            <th className="px-4 py-3">Total</th>
                                            <th className="px-4 py-3">Rate</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 bg-white">
                                        {report.studentBreakdown.map((row) => (
                                            <tr key={row.studentId}>
                                                <td className="px-4 py-3">
                                                    <p className="font-medium text-gray-900">
                                                        {row.studentName}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        {row.studentCode}
                                                        {row.className
                                                            ? ` • ${row.className}`
                                                            : ""}
                                                        {row.sectionName
                                                            ? ` - ${row.sectionName}`
                                                            : ""}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 text-emerald-700 font-medium">
                                                    {row.present}
                                                </td>
                                                <td className="px-4 py-3 text-rose-700 font-medium">
                                                    {row.absent}
                                                </td>
                                                <td className="px-4 py-3 text-amber-700 font-medium">
                                                    {row.late}
                                                </td>
                                                <td className="px-4 py-3 text-sky-700 font-medium">
                                                    {row.excused}
                                                </td>
                                                <td className="px-4 py-3 text-gray-700">
                                                    {row.total}
                                                </td>
                                                <td className="px-4 py-3 font-semibold text-gray-900">
                                                    {row.attendanceRate}%
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Edit Single Record Modal */}
            {editingRecord && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">
                                    Update Attendance
                                </h3>
                                <p className="text-xs text-gray-500">
                                    {editingRecord.studentName} •{" "}
                                    {editingRecord.dateKey}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingRecord(null)}
                                aria-label="Close modal"
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSaveEditRecord}
                            className="mt-5 space-y-4"
                        >
                            <div>
                                <label
                                    htmlFor="edit-att-status"
                                    className="mb-1.5 block text-sm font-medium text-gray-700"
                                >
                                    Status *
                                </label>
                                <select
                                    id="edit-att-status"
                                    value={editStatus}
                                    onChange={(e) =>
                                        setEditStatus(
                                            e.target.value as AttendanceStatus
                                        )
                                    }
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                >
                                    {STATUS_OPTIONS.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="edit-att-remarks"
                                    className="mb-1.5 block text-sm font-medium text-gray-700"
                                >
                                    Remarks
                                </label>
                                <input
                                    id="edit-att-remarks"
                                    type="text"
                                    placeholder="Optional remarks"
                                    value={editRemarks}
                                    onChange={(e) =>
                                        setEditRemarks(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                                />
                            </div>

                            <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setEditingRecord(null)}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isUpdatingRecord}
                                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                                >
                                    {isUpdatingRecord
                                        ? "Saving..."
                                        : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
