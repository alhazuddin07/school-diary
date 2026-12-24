"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import {
    submitHomeworkResponse,
    updateHomeworkResponse,
} from "@/lib/homework-api";
import type { HomeworkItem } from "@/types/homework";

interface HomeworkSubmitModalProps {
    homework: HomeworkItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function HomeworkSubmitContent({
    homework,
    onClose,
    onSuccess,
}: {
    homework: HomeworkItem;
    onClose: () => void;
    onSuccess: (message: string) => void;
}) {
    const isUpdate = Boolean(homework.mySubmission);
    const [content, setContent] = useState(
        homework.mySubmission?.content ?? ""
    );
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        if (!content.trim()) {
            setError("Please enter your homework response.");
            return;
        }

        try {
            setIsSubmitting(true);
            if (isUpdate) {
                await updateHomeworkResponse(homework.id, content.trim());
                onSuccess("Submission updated successfully.");
            } else {
                await submitHomeworkResponse(homework.id, content.trim());
                onSuccess("Homework submitted successfully.");
            }
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to submit homework."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">
                            {isUpdate ? "Update Submission" : "Submit Homework"}
                        </h3>
                        <p className="text-xs text-gray-500">
                            {homework.title} • Due {homework.dueDateKey}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {error && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div>
                        <label
                            htmlFor="hw-submission-text"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Your Response *
                        </label>
                        <textarea
                            id="hw-submission-text"
                            rows={5}
                            placeholder="Write your homework answer or response here..."
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                        />
                    </div>

                    <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                            {isSubmitting
                                ? "Submitting..."
                                : isUpdate
                                  ? "Update Submission"
                                  : "Submit Homework"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function HomeworkSubmitModal({
    homework,
    onClose,
    onSuccess,
}: HomeworkSubmitModalProps) {
    if (!homework) {
        return null;
    }

    return (
        <HomeworkSubmitContent
            key={homework.id}
            homework={homework}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
