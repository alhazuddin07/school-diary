"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { deleteTeacherAssignment } from "@/lib/teacher-assignments-api";
import type { TeacherAssignmentItem } from "@/types/teacher";

interface AssignmentDeleteDialogProps {
    assignment: TeacherAssignmentItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

export default function AssignmentDeleteDialog({
    assignment,
    onClose,
    onSuccess,
}: AssignmentDeleteDialogProps) {
    const [error, setError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    if (!assignment) {
        return null;
    }

    const handleConfirm = async () => {
        try {
            setIsDeleting(true);
            setError(null);
            await deleteTeacherAssignment(assignment.id);
            onSuccess("Teacher assignment removed successfully.");
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to remove assignment."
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
                            Remove Assignment
                        </h3>
                        <p className="mt-1 text-sm text-gray-600">
                            Remove{" "}
                            <span className="font-medium text-gray-900">
                                {assignment.teacherName ?? "this teacher"}
                            </span>{" "}
                            from{" "}
                            <span className="font-medium text-gray-900">
                                {assignment.className ?? "Class"}
                                {assignment.sectionName
                                    ? ` - ${assignment.sectionName}`
                                    : ""}
                            </span>{" "}
                            ({assignment.subjectName ?? "Subject"})?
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
                        disabled={isDeleting}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isDeleting}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                    >
                        {isDeleting ? "Removing..." : "Confirm Remove"}
                    </button>
                </div>
            </div>
        </div>
    );
}
