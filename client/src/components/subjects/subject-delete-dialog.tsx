"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { deleteSubject } from "@/lib/subjects-api";
import type { SubjectItem } from "@/types/subject";

interface SubjectDeleteDialogProps {
    subject: SubjectItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

export default function SubjectDeleteDialog({
    subject,
    onClose,
    onSuccess,
}: SubjectDeleteDialogProps) {
    const [error, setError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    if (!subject) {
        return null;
    }

    const handleClose = () => {
        if (isDeleting) return;
        setError(null);
        onClose();
    };

    const handleConfirm = async () => {
        try {
            setIsDeleting(true);
            setError(null);
            await deleteSubject(subject.id);
            onSuccess(
                `${subject.name} (${subject.code}) has been permanently deleted.`
            );
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to delete subject."
            );
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                        <Trash2 className="h-5 w-5" />
                    </span>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                            Delete Subject
                        </h3>
                        <p className="mt-1 text-sm text-gray-600">
                            Are you sure you want to permanently delete{" "}
                            <span className="font-semibold text-gray-900">
                                {subject.name} ({subject.code})
                            </span>
                            ? This action cannot be undone.
                        </p>
                    </div>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                    >
                        {error}
                    </div>
                )}

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={isDeleting}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isDeleting}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                    >
                        {isDeleting ? "Deleting..." : "Confirm Delete"}
                    </button>
                </div>
            </div>
        </div>
    );
}
