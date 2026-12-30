"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
    Building2,
    ClipboardCheck,
    Globe,
    GraduationCap,
    Save,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import {
    fetchSchoolSettings,
    updateSchoolSettings,
} from "@/lib/settings-api";
import { isUserRole } from "@/types/dashboard";
import type {
    AcademicSettings,
    AttendanceSettings,
    DateFormatOption,
    DefaultAttendanceStatus,
    SchoolInfoSettings,
    SystemPreferencesSettings,
} from "@/types/settings";

const TIMEZONE_OPTIONS = [
    "Asia/Dhaka",
    "UTC",
    "Asia/Kolkata",
    "Asia/Karachi",
    "Asia/Singapore",
    "Europe/London",
    "America/New_York",
];

export default function AdminSettingsPage() {
    const { data: session, isPending } = authClient.useSession();
    const role = isUserRole(session?.user.role) ? session.user.role : null;

    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);

    const [schoolInfo, setSchoolInfo] = useState<SchoolInfoSettings>({
        schoolName: "",
        address: "",
        contactEmail: "",
        phoneNumber: "",
    });
    const [academic, setAcademic] = useState<AcademicSettings>({
        currentAcademicYear: "",
        academicSession: "",
        gradingSystemLabel: "",
        defaultPassPercentage: 33,
    });
    const [attendance, setAttendance] = useState<AttendanceSettings>({
        schoolStartTime: "08:00",
        lateThresholdMinutes: 15,
        countLateAsPresent: true,
        defaultStatus: "present",
    });
    const [system, setSystem] = useState<SystemPreferencesSettings>({
        timezone: "Asia/Dhaka",
        dateFormat: "YYYY-MM-DD",
        maintenanceMode: false,
    });
    const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);

    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

    useEffect(() => {
        if (isPending || role !== "admin") {
            return;
        }

        let isCancelled = false;

        fetchSchoolSettings()
            .then((data) => {
                if (isCancelled) return;
                setSchoolInfo(data.schoolInfo);
                setAcademic(data.academic);
                setAttendance(data.attendance);
                setSystem(data.system);
                setLastUpdatedAt(data.updatedAt);
                setLoadError(null);
            })
            .catch((err) => {
                if (!isCancelled) {
                    setLoadError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load school settings."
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
    }, [isPending, role, refreshKey]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSaveError(null);
        setSaveSuccess(null);

        if (!schoolInfo.schoolName.trim() || !schoolInfo.address.trim()) {
            setSaveError("School name and address are required.");
            return;
        }
        if (
            academic.defaultPassPercentage < 1 ||
            academic.defaultPassPercentage > 100
        ) {
            setSaveError("Default pass percentage must be between 1 and 100.");
            return;
        }
        if (
            attendance.lateThresholdMinutes < 0 ||
            attendance.lateThresholdMinutes > 180
        ) {
            setSaveError(
                "Late threshold minutes must be between 0 and 180."
            );
            return;
        }

        try {
            setIsSaving(true);
            const updated = await updateSchoolSettings({
                schoolInfo: {
                    schoolName: schoolInfo.schoolName.trim(),
                    address: schoolInfo.address.trim(),
                    contactEmail: schoolInfo.contactEmail.trim(),
                    phoneNumber: schoolInfo.phoneNumber.trim(),
                },
                academic: {
                    currentAcademicYear: academic.currentAcademicYear.trim(),
                    academicSession: academic.academicSession.trim(),
                    gradingSystemLabel: academic.gradingSystemLabel.trim(),
                    defaultPassPercentage: Number(
                        academic.defaultPassPercentage
                    ),
                },
                attendance: {
                    schoolStartTime: attendance.schoolStartTime,
                    lateThresholdMinutes: Number(
                        attendance.lateThresholdMinutes
                    ),
                    countLateAsPresent: attendance.countLateAsPresent,
                    defaultStatus: attendance.defaultStatus,
                },
                system: {
                    timezone: system.timezone,
                    dateFormat: system.dateFormat,
                    maintenanceMode: system.maintenanceMode,
                },
            });

            setSchoolInfo(updated.schoolInfo);
            setAcademic(updated.academic);
            setAttendance(updated.attendance);
            setSystem(updated.system);
            setLastUpdatedAt(updated.updatedAt);
            setSaveSuccess("School settings saved successfully.");
        } catch (err) {
            setSaveError(
                err instanceof Error
                    ? err.message
                    : "Failed to save school settings."
            );
        } finally {
            setIsSaving(false);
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
                Only administrators can access System Settings.
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="space-y-6 animate-pulse">
                <div className="h-8 w-56 rounded-lg bg-gray-200" />
                <div className="h-48 rounded-xl border border-gray-200 bg-white p-6 shadow-sm" />
                <div className="h-48 rounded-xl border border-gray-200 bg-white p-6 shadow-sm" />
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                <span>{loadError}</span>
                <button
                    type="button"
                    onClick={() => {
                        setIsLoading(true);
                        setLoadError(null);
                        setRefreshKey((k) => k + 1);
                    }}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        System Settings
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Configure school information, academic defaults, attendance rules, and system preferences.
                    </p>
                    {lastUpdatedAt && (
                        <p className="mt-1 text-xs text-gray-400">
                            Last updated:{" "}
                            {new Date(lastUpdatedAt).toLocaleString()}
                        </p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                >
                    <Save className="h-4 w-4" />
                    {isSaving ? "Saving..." : "Save Changes"}
                </button>
            </div>

            {saveSuccess && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    <span>{saveSuccess}</span>
                    <button
                        type="button"
                        onClick={() => setSaveSuccess(null)}
                        className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {saveError && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                    {saveError}
                </div>
            )}

            {/* A. School Information */}
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                    <Building2 className="h-5 w-5 text-blue-600" />
                    <div>
                        <h3 className="text-base font-semibold text-gray-900">
                            School Information
                        </h3>
                        <p className="text-xs text-gray-500">
                            Official school identity and contact details.
                        </p>
                    </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="school-name"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            School Name *
                        </label>
                        <input
                            id="school-name"
                            type="text"
                            value={schoolInfo.schoolName}
                            onChange={(e) =>
                                setSchoolInfo((prev) => ({
                                    ...prev,
                                    schoolName: e.target.value,
                                }))
                            }
                            required
                            maxLength={150}
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="school-email"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Contact Email *
                        </label>
                        <input
                            id="school-email"
                            type="email"
                            value={schoolInfo.contactEmail}
                            onChange={(e) =>
                                setSchoolInfo((prev) => ({
                                    ...prev,
                                    contactEmail: e.target.value,
                                }))
                            }
                            required
                            maxLength={150}
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="school-phone"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Phone Number *
                        </label>
                        <input
                            id="school-phone"
                            type="text"
                            value={schoolInfo.phoneNumber}
                            onChange={(e) =>
                                setSchoolInfo((prev) => ({
                                    ...prev,
                                    phoneNumber: e.target.value,
                                }))
                            }
                            required
                            maxLength={30}
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="school-address"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Address *
                        </label>
                        <input
                            id="school-address"
                            type="text"
                            value={schoolInfo.address}
                            onChange={(e) =>
                                setSchoolInfo((prev) => ({
                                    ...prev,
                                    address: e.target.value,
                                }))
                            }
                            required
                            maxLength={300}
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>
                </div>
            </section>

            {/* B. Academic Settings */}
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                    <GraduationCap className="h-5 w-5 text-indigo-600" />
                    <div>
                        <h3 className="text-base font-semibold text-gray-900">
                            Academic Settings
                        </h3>
                        <p className="text-xs text-gray-500">
                            Academic year, session, and grading system configuration.
                        </p>
                    </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="academic-year"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Current Academic Year *
                        </label>
                        <input
                            id="academic-year"
                            type="text"
                            value={academic.currentAcademicYear}
                            onChange={(e) =>
                                setAcademic((prev) => ({
                                    ...prev,
                                    currentAcademicYear: e.target.value,
                                }))
                            }
                            required
                            maxLength={20}
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="academic-session"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Academic Session *
                        </label>
                        <input
                            id="academic-session"
                            type="text"
                            value={academic.academicSession}
                            onChange={(e) =>
                                setAcademic((prev) => ({
                                    ...prev,
                                    academicSession: e.target.value,
                                }))
                            }
                            required
                            maxLength={60}
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="grading-label"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Grading System *
                        </label>
                        <input
                            id="grading-label"
                            type="text"
                            value={academic.gradingSystemLabel}
                            onChange={(e) =>
                                setAcademic((prev) => ({
                                    ...prev,
                                    gradingSystemLabel: e.target.value,
                                }))
                            }
                            required
                            maxLength={80}
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="pass-percentage"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Default Pass Percentage (%) *
                        </label>
                        <input
                            id="pass-percentage"
                            type="number"
                            min={1}
                            max={100}
                            value={academic.defaultPassPercentage}
                            onChange={(e) =>
                                setAcademic((prev) => ({
                                    ...prev,
                                    defaultPassPercentage: Number(
                                        e.target.value
                                    ),
                                }))
                            }
                            required
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>
                </div>
            </section>

            {/* C. Attendance Settings */}
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                    <ClipboardCheck className="h-5 w-5 text-emerald-600" />
                    <div>
                        <h3 className="text-base font-semibold text-gray-900">
                            Attendance Settings
                        </h3>
                        <p className="text-xs text-gray-500">
                            Late attendance thresholds and default status preferences.
                        </p>
                    </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    <div>
                        <label
                            htmlFor="school-start-time"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            School Start Time *
                        </label>
                        <input
                            id="school-start-time"
                            type="time"
                            value={attendance.schoolStartTime}
                            onChange={(e) =>
                                setAttendance((prev) => ({
                                    ...prev,
                                    schoolStartTime: e.target.value,
                                }))
                            }
                            required
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="late-threshold"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Late Threshold (Minutes) *
                        </label>
                        <input
                            id="late-threshold"
                            type="number"
                            min={0}
                            max={180}
                            value={attendance.lateThresholdMinutes}
                            onChange={(e) =>
                                setAttendance((prev) => ({
                                    ...prev,
                                    lateThresholdMinutes: Number(
                                        e.target.value
                                    ),
                                }))
                            }
                            required
                            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="default-attendance-status"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Default Marking Status *
                        </label>
                        <select
                            id="default-attendance-status"
                            value={attendance.defaultStatus}
                            onChange={(e) =>
                                setAttendance((prev) => ({
                                    ...prev,
                                    defaultStatus: e.target
                                        .value as DefaultAttendanceStatus,
                                }))
                            }
                            className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="present">Present</option>
                            <option value="absent">Absent</option>
                            <option value="late">Late</option>
                            <option value="excused">Excused</option>
                        </select>
                    </div>
                </div>

                <label className="mt-4 inline-flex items-center gap-2.5 text-sm text-gray-700">
                    <input
                        type="checkbox"
                        checked={attendance.countLateAsPresent}
                        onChange={(e) =>
                            setAttendance((prev) => ({
                                ...prev,
                                countLateAsPresent: e.target.checked,
                            }))
                        }
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    Count late arrivals as present in attendance rate calculations
                </label>
            </section>

            {/* D. System Preferences */}
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                    <Globe className="h-5 w-5 text-purple-600" />
                    <div>
                        <h3 className="text-base font-semibold text-gray-900">
                            System Preferences
                        </h3>
                        <p className="text-xs text-gray-500">
                            Regional timezone, date formatting, and portal status.
                        </p>
                    </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="system-timezone"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Timezone *
                        </label>
                        <select
                            id="system-timezone"
                            value={system.timezone}
                            onChange={(e) =>
                                setSystem((prev) => ({
                                    ...prev,
                                    timezone: e.target.value,
                                }))
                            }
                            className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            {TIMEZONE_OPTIONS.map((tz) => (
                                <option key={tz} value={tz}>
                                    {tz}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="system-date-format"
                            className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
                        >
                            Date Format *
                        </label>
                        <select
                            id="system-date-format"
                            value={system.dateFormat}
                            onChange={(e) =>
                                setSystem((prev) => ({
                                    ...prev,
                                    dateFormat: e.target
                                        .value as DateFormatOption,
                                }))
                            }
                            className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        >
                            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        </select>
                    </div>
                </div>

                <label className="mt-4 inline-flex items-center gap-2.5 text-sm text-gray-700">
                    <input
                        type="checkbox"
                        checked={system.maintenanceMode}
                        onChange={(e) =>
                            setSystem((prev) => ({
                                ...prev,
                                maintenanceMode: e.target.checked,
                            }))
                        }
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    Enable maintenance mode banner for non-admin users
                </label>
            </section>

            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                >
                    <Save className="h-4 w-4" />
                    {isSaving ? "Saving..." : "Save Changes"}
                </button>
            </div>
        </form>
    );
}
