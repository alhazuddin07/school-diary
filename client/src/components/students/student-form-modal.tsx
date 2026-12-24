"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createStudent, updateStudent } from "@/lib/students-api";
import type { StudentFormOptions, StudentItem } from "@/types/student";

interface StudentFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    options: StudentFormOptions;
    initialStudent?: StudentItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface StudentFormContentProps {
    mode: "create" | "edit";
    options: StudentFormOptions;
    initialStudent?: StudentItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

const toDateInputValue = (iso: string | null): string => {
    if (!iso) return "";
    return iso.slice(0, 10);
};

function StudentFormContent({
    mode,
    options,
    initialStudent,
    onClose,
    onSuccess,
}: StudentFormContentProps) {
    const isEdit = mode === "edit" && Boolean(initialStudent);

    const [userId, setUserId] = useState(
        isEdit && initialStudent ? initialStudent.userId : ""
    );
    const [studentId, setStudentId] = useState(
        isEdit && initialStudent ? initialStudent.studentId : ""
    );
    const [classId, setClassId] = useState(
        isEdit && initialStudent ? initialStudent.classId : ""
    );
    const [sectionId, setSectionId] = useState(
        isEdit && initialStudent ? initialStudent.sectionId : ""
    );
    const [rollNumber, setRollNumber] = useState(
        isEdit && initialStudent ? String(initialStudent.rollNumber) : ""
    );
    const [dateOfBirth, setDateOfBirth] = useState(
        isEdit && initialStudent
            ? toDateInputValue(initialStudent.dateOfBirth)
            : ""
    );
    const [gender, setGender] = useState(
        isEdit && initialStudent ? (initialStudent.gender ?? "") : ""
    );
    const [address, setAddress] = useState(
        isEdit && initialStudent ? (initialStudent.address ?? "") : ""
    );
    const [admissionDate, setAdmissionDate] = useState(
        isEdit && initialStudent
            ? toDateInputValue(initialStudent.admissionDate)
            : ""
    );

    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const selectableClasses = options.classes.filter(
        (cls) =>
            cls.isActive ||
            (mode === "edit" && initialStudent?.classId === cls.id)
    );

    const availableSections = options.sections.filter(
        (sec) =>
            sec.classId === classId &&
            (sec.isActive ||
                (mode === "edit" && initialStudent?.sectionId === sec.id))
    );

    const handleClassChange = (nextClassId: string) => {
        setClassId(nextClassId);
        const stillValid = options.sections.some(
            (sec) =>
                sec.classId === nextClassId &&
                sec.id === sectionId &&
                (sec.isActive ||
                    (mode === "edit" && initialStudent?.sectionId === sec.id))
        );
        if (!stillValid) {
            setSectionId("");
        }
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (mode === "create" && !userId) {
            setFormError("Please select an existing student user account.");
            return;
        }
        if (!studentId.trim()) {
            setFormError("Student ID is required.");
            return;
        }
        if (!classId) {
            setFormError("Please select a class.");
            return;
        }
        if (!sectionId) {
            setFormError("Please select a section.");
            return;
        }

        const parsedRoll = Number(rollNumber);
        if (!Number.isInteger(parsedRoll) || parsedRoll <= 0) {
            setFormError("Roll number must be a positive whole number.");
            return;
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createStudent({
                    userId,
                    studentId: studentId.trim(),
                    classId,
                    sectionId,
                    rollNumber: parsedRoll,
                    ...(dateOfBirth ? { dateOfBirth } : {}),
                    ...(gender ? { gender } : {}),
                    ...(address.trim() ? { address: address.trim() } : {}),
                    ...(admissionDate ? { admissionDate } : {}),
                });
                onSuccess("Student profile created successfully.");
            } else if (initialStudent) {
                await updateStudent(initialStudent.id, {
                    studentId: studentId.trim(),
                    classId,
                    sectionId,
                    rollNumber: parsedRoll,
                    ...(dateOfBirth ? { dateOfBirth } : {}),
                    ...(gender ? { gender } : {}),
                    ...(address.trim() ? { address: address.trim() } : {}),
                    ...(admissionDate ? { admissionDate } : {}),
                });
                onSuccess("Student profile updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Failed to save student profile."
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
                                ? "Add Student Profile"
                                : "Edit Student Profile"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            {mode === "create"
                                ? "Link an existing student user account to a class and section."
                                : "Update student enrollment and profile details."}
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
                                htmlFor="student-user"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Student User Account *
                            </label>
                            <select
                                id="student-user"
                                value={userId}
                                onChange={(e) => setUserId(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="">Select a student user...</option>
                                {options.studentUsers.map((u) => (
                                    <option
                                        key={u.id}
                                        value={u.id}
                                        disabled={u.hasProfile}
                                    >
                                        {u.name} ({u.email})
                                        {u.hasProfile ? " — Already Linked" : ""}
                                    </option>
                                ))}
                            </select>
                            {options.studentUsers.every((u) => u.hasProfile) && (
                                <p className="mt-1 text-xs text-amber-600">
                                    All existing student accounts already have profiles. New students must sign up first.
                                </p>
                            )}
                        </div>
                    ) : (
                        initialStudent && (
                            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                                <p className="text-xs font-medium text-gray-500">
                                    Linked User Account
                                </p>
                                <p className="text-sm font-semibold text-gray-900">
                                    {initialStudent.name} ({initialStudent.email})
                                </p>
                            </div>
                        )
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="student-code"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Student ID *
                            </label>
                            <input
                                id="student-code"
                                type="text"
                                placeholder="e.g. STU-2026-001"
                                value={studentId}
                                onChange={(e) => setStudentId(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="roll-number"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Roll Number *
                            </label>
                            <input
                                id="roll-number"
                                type="number"
                                min={1}
                                placeholder="e.g. 12"
                                value={rollNumber}
                                onChange={(e) => setRollNumber(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="student-class"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Class *
                            </label>
                            <select
                                id="student-class"
                                value={classId}
                                onChange={(e) => handleClassChange(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="">Select class...</option>
                                {selectableClasses.map((cls) => (
                                    <option key={cls.id} value={cls.id}>
                                        {cls.name} ({cls.academicYear})
                                        {!cls.isActive ? " — Inactive" : ""}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="student-section"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Section *
                            </label>
                            <select
                                id="student-section"
                                value={sectionId}
                                onChange={(e) => setSectionId(e.target.value)}
                                required
                                disabled={!classId}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                            >
                                <option value="">
                                    {classId
                                        ? "Select section..."
                                        : "Select a class first"}
                                </option>
                                {availableSections.map((sec) => (
                                    <option key={sec.id} value={sec.id}>
                                        {sec.name}
                                        {!sec.isActive ? " — Inactive" : ""}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                            <label
                                htmlFor="student-dob"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Date of Birth
                            </label>
                            <input
                                id="student-dob"
                                type="date"
                                value={dateOfBirth}
                                onChange={(e) => setDateOfBirth(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="student-gender"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Gender
                            </label>
                            <select
                                id="student-gender"
                                value={gender}
                                onChange={(e) => setGender(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="">Select gender...</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="student-admission-date"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Admission Date
                            </label>
                            <input
                                id="student-admission-date"
                                type="date"
                                value={admissionDate}
                                onChange={(e) =>
                                    setAdmissionDate(e.target.value)
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="student-address"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Address
                        </label>
                        <textarea
                            id="student-address"
                            rows={2}
                            placeholder="Enter home address"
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
                                  ? "Create Student"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function StudentFormModal({
    isOpen,
    mode,
    options,
    initialStudent,
    onClose,
    onSuccess,
}: StudentFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <StudentFormContent
            key={`${mode}-${initialStudent?.id ?? "new"}`}
            mode={mode}
            options={options}
            initialStudent={initialStudent}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
