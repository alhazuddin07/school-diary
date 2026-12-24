"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, Pencil, Plus, Power } from "lucide-react";

import AssignmentFormModal from "@/components/teacher-assignments/assignment-form-modal";
import TeacherFormModal from "@/components/teachers/teacher-form-modal";
import TeacherStatusDialog from "@/components/teachers/teacher-status-dialog";
import { fetchAssignmentFormOptions } from "@/lib/teacher-assignments-api";
import {
    fetchTeacherById,
    fetchTeacherFormOptions,
} from "@/lib/teachers-api";
import type {
    TeacherAssignmentFormOptions,
    TeacherDetailItem,
    TeacherFormOptions,
} from "@/types/teacher";

const formatDate = (iso: string | null): string => {
    if (!iso) return "Not provided";
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
};

export default function TeacherDetailPage() {
    const params = useParams<{ id: string }>();
    const teacherId = params?.id ?? "";

    const [teacher, setTeacher] = useState<TeacherDetailItem | null>(null);
    const [teacherOptions, setTeacherOptions] = useState<TeacherFormOptions>({
        teacherUsers: [],
    });
    const [assignmentOptions, setAssignmentOptions] =
        useState<TeacherAssignmentFormOptions>({
            teachers: [],
            classes: [],
            sections: [],
            subjects: [],
        });

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);

    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isStatusOpen, setIsStatusOpen] = useState(false);
    const [isAssignOpen, setIsAssignOpen] = useState(false);

    useEffect(() => {
        if (!teacherId) return;

        let isCancelled = false;

        Promise.all([
            fetchTeacherById(teacherId),
            fetchTeacherFormOptions(),
            fetchAssignmentFormOptions(),
        ])
            .then(([teacherData, tOpts, aOpts]) => {
                if (!isCancelled) {
                    setTeacher(teacherData);
                    setTeacherOptions(tOpts);
                    setAssignmentOptions(aOpts);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load teacher details."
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
    }, [teacherId, refreshKey]);

    const handleSuccess = (message: string) => {
        setSuccessMessage(message);
        setIsLoading(true);
        setRefreshKey((k) => k + 1);
    };

    if (isLoading) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading teacher details...
            </div>
        );
    }

    if (errorMessage || !teacher) {
        return (
            <div className="space-y-4">
                <Link
                    href="/dashboard/teachers"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Teachers
                </Link>
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                    {errorMessage ?? "Teacher not found."}
                </div>
            </div>
        );
    }

    const detailRows = [
        { label: "Full Name", value: teacher.name },
        { label: "Email Address", value: teacher.email },
        { label: "Employee ID", value: teacher.employeeId },
        { label: "Designation", value: teacher.designation ?? "Not provided" },
        {
            label: "Qualification",
            value: teacher.qualification ?? "Not provided",
        },
        { label: "Phone Number", value: teacher.phoneNumber ?? "Not provided" },
        { label: "Employment Status", value: teacher.employmentStatus },
        { label: "Joining Date", value: formatDate(teacher.joiningDate) },
        { label: "Address", value: teacher.address ?? "Not provided" },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <Link
                        href="/dashboard/teachers"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Teachers
                    </Link>
                    <div className="mt-2 flex items-center gap-3">
                        <h2 className="text-2xl font-bold text-gray-900">
                            {teacher.name}
                        </h2>
                        <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                teacher.isActive
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-gray-100 text-gray-600"
                            }`}
                        >
                            {teacher.isActive ? "Active" : "Inactive"}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                        Employee ID: {teacher.employeeId}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => setIsEditOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        <Pencil className="h-4 w-4" />
                        Edit Profile
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsStatusOpen(true)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white ${
                            teacher.isActive
                                ? "bg-red-600 hover:bg-red-700"
                                : "bg-emerald-600 hover:bg-emerald-700"
                        }`}
                    >
                        <Power className="h-4 w-4" />
                        {teacher.isActive ? "Deactivate" : "Activate"}
                    </button>
                </div>
            </div>

            {successMessage && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    {successMessage}
                </div>
            )}

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h3 className="text-base font-semibold text-gray-900">
                    Teacher Profile Information
                </h3>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {detailRows.map((row) => (
                        <div
                            key={row.label}
                            className="rounded-lg border border-gray-100 bg-gray-50/70 p-3.5"
                        >
                            <dt className="text-xs font-medium text-gray-500">
                                {row.label}
                            </dt>
                            <dd className="mt-1 text-sm font-medium text-gray-900">
                                {row.value}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>

            {/* Assigned Classes, Sections, and Subjects */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-semibold text-gray-900">
                            Assigned Classes, Sections &amp; Subjects
                        </h3>
                        <p className="text-xs text-gray-500">
                            Current teaching assignments for {teacher.name}
                        </p>
                    </div>
                    {teacher.isActive && (
                        <button
                            type="button"
                            onClick={() => setIsAssignOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Assign Class &amp; Subject
                        </button>
                    )}
                </div>

                {teacher.assignments.length === 0 ? (
                    <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50/70 p-8 text-center">
                        <BookOpen className="h-8 w-8 text-gray-300" />
                        <p className="mt-2 text-sm font-medium text-gray-700">
                            No assignments yet
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Assign this teacher to a class, section, and subject.
                        </p>
                    </div>
                ) : (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {teacher.assignments.map((a) => (
                            <div
                                key={a.id}
                                className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                            >
                                <p className="font-semibold text-gray-900">
                                    {a.subjectName ?? "Unknown Subject"}
                                    {a.subjectCode ? ` (${a.subjectCode})` : ""}
                                </p>
                                <p className="mt-1 text-xs text-gray-600">
                                    {a.className ?? "Unknown Class"}
                                    {a.academicYear ? ` (${a.academicYear})` : ""}
                                    {a.sectionName
                                        ? ` • Section ${a.sectionName}`
                                        : ""}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <TeacherFormModal
                isOpen={isEditOpen}
                mode="edit"
                options={teacherOptions}
                initialTeacher={teacher}
                onClose={() => setIsEditOpen(false)}
                onSuccess={handleSuccess}
            />

            <TeacherStatusDialog
                teacher={isStatusOpen ? teacher : null}
                onClose={() => setIsStatusOpen(false)}
                onSuccess={handleSuccess}
            />

            <AssignmentFormModal
                isOpen={isAssignOpen}
                mode="create"
                options={assignmentOptions}
                defaultTeacherId={teacher.id}
                onClose={() => setIsAssignOpen(false)}
                onSuccess={handleSuccess}
            />
        </div>
    );
}
