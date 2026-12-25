"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createActivity, updateActivity } from "@/lib/activities-api";
import {
    ACTIVITY_TYPES,
    ACTIVITY_TYPE_LABELS,
    TARGET_AUDIENCES,
    TARGET_AUDIENCE_LABELS,
    type ActivityClassSummary,
    type ActivityItem,
    type ActivityTargetAudience,
    type ActivityType,
} from "@/types/activities";

interface ActivityFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    activity: ActivityItem | null;
    classes: ActivityClassSummary[];
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function ActivityFormContent({
    mode,
    activity,
    classes,
    onClose,
    onSuccess,
}: Omit<ActivityFormModalProps, "isOpen">) {
    const todayKey = new Date().toISOString().slice(0, 10);
    const [title, setTitle] = useState(activity?.title ?? "");
    const [description, setDescription] = useState(activity?.description ?? "");
    const [activityType, setActivityType] = useState<ActivityType>(
        activity?.activityType ?? "academic"
    );
    const [eventDate, setEventDate] = useState(
        activity?.eventDateKey ?? todayKey
    );
    const [startTime, setStartTime] = useState(activity?.startTime ?? "09:00");
    const [endTime, setEndTime] = useState(activity?.endTime ?? "11:00");
    const [venue, setVenue] = useState(activity?.venue ?? "");
    const [targetAudience, setTargetAudience] =
        useState<ActivityTargetAudience>(activity?.targetAudience ?? "all");
    const [selectedClassIds, setSelectedClassIds] = useState<string[]>(
        activity?.classIds ?? []
    );
    const [status, setStatus] = useState<"draft" | "published">(
        activity?.status === "published" ? "published" : "draft"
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

        if (!title.trim() || !description.trim() || !venue.trim()) {
            setError("Title, description, and venue are required.");
            return;
        }
        if (endTime <= startTime) {
            setError("End time must be later than start time.");
            return;
        }
        if (
            targetAudience === "selected_classes" &&
            selectedClassIds.length === 0
        ) {
            setError(
                "Please select at least one class for Selected Classes audience."
            );
            return;
        }

        try {
            setIsSubmitting(true);
            const payload = {
                title: title.trim(),
                description: description.trim(),
                activityType,
                eventDate,
                startTime,
                endTime,
                venue: venue.trim(),
                targetAudience,
                classIds:
                    targetAudience === "selected_classes"
                        ? selectedClassIds
                        : [],
                status,
            };

            if (mode === "create") {
                await createActivity(payload);
                onSuccess("Activity created successfully.");
            } else if (activity) {
                await updateActivity(activity.id, payload);
                onSuccess("Activity updated successfully.");
            }
            onClose();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to save activity."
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
                                ? "Create School Activity"
                                : "Edit Activity"}
                        </h3>
                        <p className="text-xs text-gray-500">
                            Schedule an event or co-curricular activity.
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
                                placeholder="e.g. Annual Science Fair"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Activity Type *
                            </label>
                            <select
                                value={activityType}
                                onChange={(e) =>
                                    setActivityType(
                                        e.target.value as ActivityType
                                    )
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                {ACTIVITY_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                        {ACTIVITY_TYPE_LABELS[t]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Event Date *
                            </label>
                            <input
                                type="date"
                                required
                                value={eventDate}
                                onChange={(e) => setEventDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Start Time *
                            </label>
                            <input
                                type="time"
                                required
                                value={startTime}
                                onChange={(e) => setStartTime(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                End Time *
                            </label>
                            <input
                                type="time"
                                required
                                value={endTime}
                                onChange={(e) => setEndTime(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Venue / Location *
                            </label>
                            <input
                                type="text"
                                required
                                value={venue}
                                onChange={(e) => setVenue(e.target.value)}
                                placeholder="e.g. Main Auditorium"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Target Audience *
                            </label>
                            <select
                                value={targetAudience}
                                onChange={(e) =>
                                    setTargetAudience(
                                        e.target.value as ActivityTargetAudience
                                    )
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                {TARGET_AUDIENCES.map((aud) => (
                                    <option key={aud} value={aud}>
                                        {TARGET_AUDIENCE_LABELS[aud]}
                                    </option>
                                ))}
                            </select>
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
                                Description *
                            </label>
                            <textarea
                                rows={3}
                                required
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Describe the event schedule and instructions..."
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Initial Status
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
                                  ? "Create Activity"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function ActivityFormModal({
    isOpen,
    ...props
}: ActivityFormModalProps) {
    if (!isOpen) return null;
    return (
        <ActivityFormContent
            key={`${props.mode}-${props.activity?.id ?? "new"}`}
            {...props}
        />
    );
}
