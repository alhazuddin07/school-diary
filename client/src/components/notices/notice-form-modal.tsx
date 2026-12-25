"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createNotice, updateNotice } from "@/lib/notices-api";
import {
    NOTICE_AUDIENCES,
    NOTICE_AUDIENCE_LABELS,
    NOTICE_CATEGORIES,
    NOTICE_CATEGORY_LABELS,
    type NoticeAudience,
    type NoticeCategory,
    type NoticeClassSummary,
    type NoticeItem,
} from "@/types/notices";

interface NoticeFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    notice: NoticeItem | null;
    classes: NoticeClassSummary[];
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function NoticeFormContent({
    mode,
    notice,
    classes,
    onClose,
    onSuccess,
}: Omit<NoticeFormModalProps, "isOpen">) {
    const todayKey = new Date().toISOString().slice(0, 10);
    const [title, setTitle] = useState(notice?.title ?? "");
    const [content, setContent] = useState(notice?.content ?? "");
    const [category, setCategory] = useState<NoticeCategory>(
        notice?.category ?? "general"
    );
    const [targetAudience, setTargetAudience] = useState<NoticeAudience>(
        notice?.targetAudience ?? "all"
    );
    const [selectedClassIds, setSelectedClassIds] = useState<string[]>(
        notice?.classIds ?? []
    );
    const [publishAt, setPublishAt] = useState(
        notice?.publishAtKey ?? todayKey
    );
    const [expiryDate, setExpiryDate] = useState(notice?.expiryDateKey ?? "");
    const [status, setStatus] = useState<"draft" | "published">(
        notice?.status === "published" ? "published" : "draft"
    );
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const toggleClass = (classId: string) => {
        setSelectedClassIds((prev) =>
            prev.includes(classId)
                ? prev.filter((id) => id !== classId)
                : [...prev, classId]
        );
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        if (!title.trim() || !content.trim()) {
            setError("Title and content are required.");
            return;
        }
        if (publishAt && expiryDate && expiryDate < publishAt) {
            setError("Expiry date cannot be earlier than publish date.");
            return;
        }
        if (
            targetAudience === "selected_classes" &&
            selectedClassIds.length === 0
        ) {
            setError(
                "Please select at least one class when target audience is Selected Classes."
            );
            return;
        }

        try {
            setIsSubmitting(true);
            const payload = {
                title: title.trim(),
                content: content.trim(),
                category,
                targetAudience,
                classIds:
                    targetAudience === "selected_classes"
                        ? selectedClassIds
                        : [],
                publishAt: publishAt || undefined,
                expiryDate: expiryDate || undefined,
                status,
            };

            if (mode === "create") {
                await createNotice(payload);
                onSuccess("Notice created successfully.");
            } else if (notice) {
                await updateNotice(notice.id, payload);
                onSuccess("Notice updated successfully.");
            }
            onClose();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to save notice."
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
                        <h3 className="text-lg font-bold text-gray-900">
                            {mode === "create"
                                ? "Create Notice"
                                : "Edit Notice"}
                        </h3>
                        <p className="text-xs text-gray-500">
                            Publish an announcement for students, teachers, or parents.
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
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Title *
                            </label>
                            <input
                                type="text"
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Winter Vacation Schedule"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Category *
                            </label>
                            <select
                                value={category}
                                onChange={(e) =>
                                    setCategory(e.target.value as NoticeCategory)
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                {NOTICE_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {NOTICE_CATEGORY_LABELS[cat]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Target Audience *
                            </label>
                            <select
                                value={targetAudience}
                                onChange={(e) =>
                                    setTargetAudience(
                                        e.target.value as NoticeAudience
                                    )
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                {NOTICE_AUDIENCES.map((aud) => (
                                    <option key={aud} value={aud}>
                                        {NOTICE_AUDIENCE_LABELS[aud]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Publish Date
                            </label>
                            <input
                                type="date"
                                value={publishAt}
                                onChange={(e) => setPublishAt(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Expiry Date (optional)
                            </label>
                            <input
                                type="date"
                                value={expiryDate}
                                onChange={(e) => setExpiryDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        {targetAudience === "selected_classes" && (
                            <div className="sm:col-span-2">
                                <label className="mb-1.5 block text-xs font-medium text-gray-700">
                                    Select Classes *
                                </label>
                                {classes.length === 0 ? (
                                    <p className="text-xs text-amber-700">
                                        No active classes available.
                                    </p>
                                ) : (
                                    <div className="flex flex-wrap gap-2 rounded-lg border border-gray-200 p-3">
                                        {classes.map((cls) => {
                                            const checked =
                                                selectedClassIds.includes(
                                                    cls.id
                                                );
                                            return (
                                                <button
                                                    key={cls.id}
                                                    type="button"
                                                    onClick={() =>
                                                        toggleClass(cls.id)
                                                    }
                                                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                                                        checked
                                                            ? "bg-blue-600 text-white"
                                                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                                    }`}
                                                >
                                                    {cls.name} ({cls.academicYear})
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Notice Content *
                            </label>
                            <textarea
                                rows={4}
                                required
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Write the full announcement..."
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Status
                            </label>
                            <select
                                value={status}
                                onChange={(e) =>
                                    setStatus(
                                        e.target.value as "draft" | "published"
                                    )
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="draft">Draft</option>
                                <option value="published">Published</option>
                            </select>
                        </div>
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
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {isSubmitting
                                ? "Saving..."
                                : mode === "create"
                                  ? "Create Notice"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function NoticeFormModal({
    isOpen,
    ...props
}: NoticeFormModalProps) {
    if (!isOpen) return null;
    return (
        <NoticeFormContent
            key={`${props.mode}-${props.notice?.id ?? "new"}`}
            {...props}
        />
    );
}
