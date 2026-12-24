"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import { updateSectionStatus } from "@/lib/sections-api";
import type { SectionItem } from "@/types/academic";

interface SectionStatusDialogProps {
    section: SectionItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

export default function SectionStatusDialog({
    section,
    onClose,
    onSuccess,
}: SectionStatusDialogProps) {
    const [error, setError] = useState<string | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);

    if (!section) {
        return null;
    }

    const nextStatus = !section.isActive;

    const handleConfirm = async () => {
        try {
            setIsUpdating(true);
            setError(null);
            await updateSectionStatus(section.id, nextStatus);
            onSuccess(
                nextStatus
                    ? `Section ${section.name} has been activated.`
                    : `Section ${section.name} has been deactivated.`
            );
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to update section status."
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
                            {nextStatus ? "Activate Section" : "Deactivate Section"}
                        </h3>
                        <p className="mt-1 text-sm text-gray-600">
                            {nextStatus
                                ? `Activate section ${section.name} (${section.className ?? "Class"}) so it can be assigned to new students?`
                                : `Deactivate section ${section.name} (${section.className ?? "Class"})? Existing student records will remain intact, and it will not be selectable for new enrollments.`}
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
