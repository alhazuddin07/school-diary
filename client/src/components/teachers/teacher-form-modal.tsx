"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createTeacher, updateTeacher } from "@/lib/teachers-api";
import type {
    EmploymentStatus,
    TeacherFormOptions,
    TeacherItem,
} from "@/types/teacher";

interface TeacherFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    options: TeacherFormOptions;
    initialTeacher?: TeacherItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface TeacherFormContentProps {
    mode: "create" | "edit";
    options: TeacherFormOptions;
    initialTeacher?: TeacherItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

const toDateInputValue = (iso: string | null): string => {
    if (!iso) return "";
    return iso.slice(0, 10);
};

function TeacherFormContent({
    mode,
    options,
    initialTeacher,
    onClose,
    onSuccess,
}: TeacherFormContentProps) {
    const isEdit = mode === "edit" && Boolean(initialTeacher);

    const [userId, setUserId] = useState(
        isEdit && initialTeacher ? initialTeacher.userId : ""
    );
    const [employeeId, setEmployeeId] = useState(
        isEdit && initialTeacher ? initialTeacher.employeeId : ""
    );
    const [designation, setDesignation] = useState(
        isEdit && initialTeacher ? (initialTeacher.designation ?? "") : ""
    );
    const [qualification, setQualification] = useState(
        isEdit && initialTeacher ? (initialTeacher.qualification ?? "") : ""
    );
    const [phoneNumber, setPhoneNumber] = useState(
        isEdit && initialTeacher ? (initialTeacher.phoneNumber ?? "") : ""
    );
    const [address, setAddress] = useState(
        isEdit && initialTeacher ? (initialTeacher.address ?? "") : ""
    );
    const [joiningDate, setJoiningDate] = useState(
        isEdit && initialTeacher
            ? toDateInputValue(initialTeacher.joiningDate)
            : ""
    );
    const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>(
        isEdit && initialTeacher ? initialTeacher.employmentStatus : "full-time"
    );

    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (mode === "create" && !userId) {
            setFormError("Please select an existing teacher user account.");
            return;
        }
        if (!employeeId.trim()) {
            setFormError("Employee ID is required.");
            return;
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createTeacher({
                    userId,
                    employeeId: employeeId.trim(),
                    employmentStatus,
                    ...(designation.trim()
                        ? { designation: designation.trim() }
                        : {}),
                    ...(qualification.trim()
                        ? { qualification: qualification.trim() }
                        : {}),
                    ...(phoneNumber.trim()
                        ? { phoneNumber: phoneNumber.trim() }
                        : {}),
                    ...(address.trim() ? { address: address.trim() } : {}),
                    ...(joiningDate ? { joiningDate } : {}),
                });
                onSuccess("Teacher profile created successfully.");
            } else if (initialTeacher) {
                await updateTeacher(initialTeacher.id, {
                    employeeId: employeeId.trim(),
                    employmentStatus,
                    ...(designation.trim()
                        ? { designation: designation.trim() }
                        : {}),
                    ...(qualification.trim()
                        ? { qualification: qualification.trim() }
                        : {}),
                    ...(phoneNumber.trim()
                        ? { phoneNumber: phoneNumber.trim() }
                        : {}),
                    ...(address.trim() ? { address: address.trim() } : {}),
                    ...(joiningDate ? { joiningDate } : {}),
                });
                onSuccess("Teacher profile updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Failed to save teacher profile."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            {mode === "create"
                                ? "Add Teacher Profile"
                                : "Edit Teacher Profile"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            {mode === "create"
                                ? "Link an existing teacher user account to an employee profile."
                                : "Update teacher employment and contact details."}
                        </p>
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

                {formError && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {formError}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    {mode === "create" ? (
                        <div>
                            <label
                                htmlFor="teacher-user"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Teacher User Account *
                            </label>
                            <select
                                id="teacher-user"
                                value={userId}
                                onChange={(e) => setUserId(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="">
                                    Select a teacher user...
                                </option>
                                {options.teacherUsers.map((u) => (
                                    <option
                                        key={u.id}
                                        value={u.id}
                                        disabled={u.hasProfile}
                                    >
                                        {u.name} ({u.email})
                                        {u.hasProfile
                                            ? " — Already Linked"
                                            : ""}
                                    </option>
                                ))}
                            </select>
                            {options.teacherUsers.length === 0 && (
                                <p className="mt-1 text-xs text-amber-600">
                                    No active user accounts with role &quot;teacher&quot; were found.
                                </p>
                            )}
                        </div>
                    ) : (
                        initialTeacher && (
                            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                                <p className="text-xs font-medium text-gray-500">
                                    Linked User Account
                                </p>
                                <p className="text-sm font-semibold text-gray-900">
                                    {initialTeacher.name} ({initialTeacher.email})
                                </p>
                            </div>
                        )
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="teacher-employee-id"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Employee ID *
                            </label>
                            <input
                                id="teacher-employee-id"
                                type="text"
                                placeholder="e.g. TCH-2026-001"
                                value={employeeId}
                                onChange={(e) => setEmployeeId(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="teacher-employment-status"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Employment Status *
                            </label>
                            <select
                                id="teacher-employment-status"
                                value={employmentStatus}
                                onChange={(e) =>
                                    setEmploymentStatus(
                                        e.target.value as EmploymentStatus
                                    )
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="full-time">Full-time</option>
                                <option value="part-time">Part-time</option>
                                <option value="contract">Contract</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="teacher-designation"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Designation
                            </label>
                            <input
                                id="teacher-designation"
                                type="text"
                                placeholder="e.g. Senior Mathematics Teacher"
                                value={designation}
                                onChange={(e) => setDesignation(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="teacher-qualification"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Qualification
                            </label>
                            <input
                                id="teacher-qualification"
                                type="text"
                                placeholder="e.g. M.Sc. in Mathematics"
                                value={qualification}
                                onChange={(e) =>
                                    setQualification(e.target.value)
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="teacher-phone"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Phone Number
                            </label>
                            <input
                                id="teacher-phone"
                                type="text"
                                placeholder="e.g. +880 1700-000000"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="teacher-joining-date"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Joining Date
                            </label>
                            <input
                                id="teacher-joining-date"
                                type="date"
                                value={joiningDate}
                                onChange={(e) => setJoiningDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="teacher-address"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Address
                        </label>
                        <textarea
                            id="teacher-address"
                            rows={2}
                            placeholder="Enter residential address"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-gray-200 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSubmitting
                                ? "Saving..."
                                : mode === "create"
                                  ? "Create Teacher"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function TeacherFormModal({
    isOpen,
    mode,
    options,
    initialTeacher,
    onClose,
    onSuccess,
}: TeacherFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <TeacherFormContent
            key={`${mode}-${initialTeacher?.id ?? "new"}`}
            mode={mode}
            options={options}
            initialTeacher={initialTeacher}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
