"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import {
    createTimetableEntry,
    updateTimetableEntry,
} from "@/lib/timetable-api";
import {
    DAYS_OF_WEEK,
    DAY_LABELS,
    type DayOfWeek,
    type TimetableEntryItem,
    type TimetableFormOptions,
} from "@/types/timetable";

interface TimetableFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    entry: TimetableEntryItem | null;
    options: TimetableFormOptions;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function TimetableFormContent({
    mode,
    entry,
    options,
    onClose,
    onSuccess,
}: Omit<TimetableFormModalProps, "isOpen">) {
    const [classId, setClassId] = useState(entry?.classId ?? "");
    const [sectionId, setSectionId] = useState(entry?.sectionId ?? "");
    const [subjectId, setSubjectId] = useState(entry?.subjectId ?? "");
    const [teacherId, setTeacherId] = useState(entry?.teacherId ?? "");
    const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(
        entry?.dayOfWeek ?? "monday"
    );
    const [startTime, setStartTime] = useState(entry?.startTime ?? "09:00");
    const [endTime, setEndTime] = useState(entry?.endTime ?? "09:45");
    const [room, setRoom] = useState(entry?.room ?? "");
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const filteredSections = options.sections.filter(
        (s) => s.classId === classId
    );

    const matchingTeachers =
        classId && sectionId && subjectId
            ? options.teachers.filter((t) =>
                  options.assignments.some(
                      (a) =>
                          a.teacherId === t.id &&
                          a.classId === classId &&
                          a.sectionId === sectionId &&
                          a.subjectId === subjectId
                  )
              )
            : options.teachers;

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        if (!classId || !sectionId || !subjectId || !teacherId) {
            setError("Class, section, subject, and teacher are required.");
            return;
        }
        if (endTime <= startTime) {
            setError("End time must be later than start time.");
            return;
        }

        try {
            setIsSubmitting(true);
            const payload = {
                classId,
                sectionId,
                subjectId,
                teacherId,
                dayOfWeek,
                startTime,
                endTime,
                room: room.trim() || undefined,
            };

            if (mode === "create") {
                await createTimetableEntry(payload);
                onSuccess("Timetable entry created successfully.");
            } else if (entry) {
                await updateTimetableEntry(entry.id, payload);
                onSuccess("Timetable entry updated successfully.");
            }
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to save timetable entry."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">
                            {mode === "create"
                                ? "Add Timetable Period"
                                : "Edit Timetable Period"}
                        </h3>
                        <p className="text-xs text-gray-500">
                            Assign a class period without teacher or room schedule conflicts.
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
                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Class *
                            </label>
                            <select
                                required
                                value={classId}
                                onChange={(e) => {
                                    setClassId(e.target.value);
                                    setSectionId("");
                                }}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="">Select Class</option>
                                {options.classes.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.academicYear})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Section *
                            </label>
                            <select
                                required
                                value={sectionId}
                                onChange={(e) => setSectionId(e.target.value)}
                                disabled={!classId}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 disabled:bg-gray-100"
                            >
                                <option value="">Select Section</option>
                                {filteredSections.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Subject *
                            </label>
                            <select
                                required
                                value={subjectId}
                                onChange={(e) => setSubjectId(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="">Select Subject</option>
                                {options.subjects.map((sub) => (
                                    <option key={sub.id} value={sub.id}>
                                        {sub.name} ({sub.code})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Assigned Teacher *
                            </label>
                            <select
                                required
                                value={teacherId}
                                onChange={(e) => setTeacherId(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                <option value="">Select Teacher</option>
                                {matchingTeachers.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name} ({t.employeeId})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Day of Week *
                            </label>
                            <select
                                required
                                value={dayOfWeek}
                                onChange={(e) =>
                                    setDayOfWeek(e.target.value as DayOfWeek)
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
                            >
                                {DAYS_OF_WEEK.map((d) => (
                                    <option key={d} value={d}>
                                        {DAY_LABELS[d]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                Room (optional)
                            </label>
                            <input
                                type="text"
                                value={room}
                                onChange={(e) => setRoom(e.target.value)}
                                placeholder="e.g. Room 204"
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
                                  ? "Add Period"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function TimetableFormModal({
    isOpen,
    ...props
}: TimetableFormModalProps) {
    if (!isOpen) return null;
    return (
        <TimetableFormContent
            key={`${props.mode}-${props.entry?.id ?? "new"}`}
            {...props}
        />
    );
}
