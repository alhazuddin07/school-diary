"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Pencil, Power } from "lucide-react";

import StudentFormModal from "@/components/students/student-form-modal";
import StudentStatusDialog from "@/components/students/student-status-dialog";
import {
    fetchStudentById,
    fetchStudentFormOptions,
} from "@/lib/students-api";
import type { StudentFormOptions, StudentItem } from "@/types/student";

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

export default function StudentDetailPage() {
    const params = useParams<{ id: string }>();
    const studentId = params?.id ?? "";

    const [student, setStudent] = useState<StudentItem | null>(null);
    const [options, setOptions] = useState<StudentFormOptions>({
        studentUsers: [],
        classes: [],
        sections: [],
    });
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isStatusOpen, setIsStatusOpen] = useState(false);

    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        if (!studentId) return;

        let isCancelled = false;

        Promise.all([
            fetchStudentById(studentId),
            fetchStudentFormOptions(),
        ])
            .then(([studentData, formOptions]) => {
                if (!isCancelled) {
                    setStudent(studentData);
                    setOptions(formOptions);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to load student details."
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
    }, [studentId, refreshKey]);

    const handleSuccess = (message: string) => {
        setSuccessMessage(message);
        setIsLoading(true);
        setRefreshKey((k) => k + 1);
    };

    if (isLoading) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading student details...
            </div>
        );
    }

    if (errorMessage || !student) {
        return (
            <div className="space-y-4">
                <Link
                    href="/dashboard/students"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Students
                </Link>
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                    {errorMessage ?? "Student not found."}
                </div>
            </div>
        );
    }

    const detailRows = [
        { label: "Full Name", value: student.name },
        { label: "Email Address", value: student.email },
        { label: "Student ID", value: student.studentId },
        { label: "Class", value: student.className ?? "Unassigned" },
        { label: "Section", value: student.sectionName ?? "Unassigned" },
        { label: "Roll Number", value: `#${student.rollNumber}` },
        { label: "Gender", value: student.gender ?? "Not provided" },
        { label: "Date of Birth", value: formatDate(student.dateOfBirth) },
        { label: "Admission Date", value: formatDate(student.admissionDate) },
        { label: "Address", value: student.address ?? "Not provided" },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <Link
                        href="/dashboard/students"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Students
                    </Link>
                    <div className="mt-2 flex items-center gap-3">
                        <h2 className="text-2xl font-bold text-gray-900">
                            {student.name}
                        </h2>
                        <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                student.isActive
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-gray-100 text-gray-600"
                            }`}
                        >
                            {student.isActive ? "Active" : "Inactive"}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                        Student ID: {student.studentId}
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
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
                            student.isActive
                                ? "bg-red-600 hover:bg-red-700"
                                : "bg-emerald-600 hover:bg-emerald-700"
                        }`}
                    >
                        <Power className="h-4 w-4" />
                        {student.isActive ? "Deactivate" : "Activate"}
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
                    Student Profile Information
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

            <StudentFormModal
                isOpen={isEditOpen}
                mode="edit"
                options={options}
                initialStudent={student}
                onClose={() => setIsEditOpen(false)}
                onSuccess={handleSuccess}
            />

            <StudentStatusDialog
                student={isStatusOpen ? student : null}
                onClose={() => setIsStatusOpen(false)}
                onSuccess={handleSuccess}
            />
        </div>
    );
}
