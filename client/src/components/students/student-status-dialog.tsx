"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import { updateStudentStatus } from "@/lib/students-api";
import type { StudentItem } from "@/types/student";

interface StudentStatusDialogProps {
    student: StudentItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

export default function StudentStatusDialog({
    student,
    onClose,
    onSuccess,
}: StudentStatusDialogProps) {
    const [error, setError] = useState<string | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);

    if (!student) {
        return null;
    }

    const nextStatus = !student.isActive;

    const handleConfirm = async () => {
        try {
            setIsUpdating(true);
            setError(null);
            await updateStudentStatus(student.id, nextStatus);
            onSuccess(
                nextStatus
                    ? `${student.name} has been reactivated.`
                    : `${student.name} has been deactivated.`
            );
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to update student status."
            );
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-start gap-3">
                    <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                            nextStatus
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-amber-50 text-amber-600"
                        }`}
                    >
                        <AlertTriangle className="h-5 w-5" />
                    </span>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                            {nextStatus ? "Activate Student" : "Deactivate Student"}
                        </h3>
                        <p className="mt-1 text-sm text-gray-600">
                            {nextStatus
                                ? `Are you sure you want to reactivate ${student.name} (${student.studentId})?`
                                : `Are you sure you want to deactivate ${student.name} (${student.studentId})? Academic history will be preserved.`}
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isUpdating}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isUpdating}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${
                            nextStatus
                                ? "bg-emerald-600 hover:bg-emerald-700"
                                : "bg-red-600 hover:bg-red-700"
                        }`}
                    >
                        {isUpdating
                            ? "Updating..."
                            : nextStatus
                              ? "Confirm Activate"
                              : "Confirm Deactivate"}
                    </button>
                </div>
            </div>
        </div>
    );
}
