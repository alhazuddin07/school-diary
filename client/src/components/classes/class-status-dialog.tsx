"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import { updateClassStatus } from "@/lib/classes-api";
import type { ClassItem } from "@/types/academic";

interface ClassStatusDialogProps {
    classItem: ClassItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

export default function ClassStatusDialog({
    classItem,
    onClose,
    onSuccess,
}: ClassStatusDialogProps) {
    const [error, setError] = useState<string | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);

    if (!classItem) {
        return null;
    }

    const nextStatus = !classItem.isActive;

    const handleConfirm = async () => {
        try {
            setIsUpdating(true);
            setError(null);
            await updateClassStatus(classItem.id, nextStatus);
            onSuccess(
                nextStatus
                    ? `${classItem.name} (${classItem.academicYear}) has been activated.`
                    : `${classItem.name} (${classItem.academicYear}) has been deactivated.`
            );
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to update class status."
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
                            {nextStatus ? "Activate Class" : "Deactivate Class"}
                        </h3>
                        <p className="mt-1 text-sm text-gray-600">
                            {nextStatus
                                ? `Activate ${classItem.name} (${classItem.academicYear}) so it can be assigned to new students?`
                                : `Deactivate ${classItem.name} (${classItem.academicYear})? Existing student records will be preserved, and it will no longer appear for new student enrollment.`}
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
