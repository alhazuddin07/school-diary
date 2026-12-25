"use client";

import { Calendar, Users, X } from "lucide-react";

import {
    NOTICE_AUDIENCE_LABELS,
    NOTICE_CATEGORY_LABELS,
    type NoticeItem,
} from "@/types/notices";

interface NoticeDetailsModalProps {
    notice: NoticeItem | null;
    onClose: () => void;
}

export default function NoticeDetailsModal({
    notice,
    onClose,
}: NoticeDetailsModalProps) {
    if (!notice) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between border-b border-gray-200 pb-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                {NOTICE_CATEGORY_LABELS[notice.category]}
                            </span>
                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium capitalize text-gray-700">
                                {notice.status}
                            </span>
                        </div>
                        <h3 className="mt-2 text-lg font-bold text-gray-900">
                            {notice.title}
                        </h3>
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

                <div className="mt-4 space-y-3 text-sm text-gray-700">
                    <p className="whitespace-pre-line">{notice.content}</p>

                    <div className="grid grid-cols-1 gap-2 rounded-xl bg-gray-50 p-4 text-xs sm:grid-cols-2">
                        <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-gray-400" />
                            <span>
                                Audience:{" "}
                                {NOTICE_AUDIENCE_LABELS[notice.targetAudience]}
                            </span>
                        </div>
                        {notice.publishAtKey && (
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-gray-400" />
                                <span>Publish: {notice.publishAtKey}</span>
                            </div>
                        )}
                        {notice.expiryDateKey && (
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-gray-400" />
                                <span>Expires: {notice.expiryDateKey}</span>
                            </div>
                        )}
                    </div>

                    {notice.classes.length > 0 && (
                        <div>
                            <p className="mb-1.5 text-xs font-semibold text-gray-500">
                                Target Classes
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {notice.classes.map((cls) => (
                                    <span
                                        key={cls.id}
                                        className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                                    >
                                        {cls.name} ({cls.academicYear})
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {notice.createdByName && (
                        <p className="text-xs text-gray-500">
                            Posted by: {notice.createdByName}
                        </p>
                    )}
                </div>

                <div className="mt-6 flex justify-end border-t border-gray-200 pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
