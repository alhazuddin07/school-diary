"use client";

import { useState } from "react";
import { Calendar, Clock, MapPin, Users, X } from "lucide-react";

import {
    cancelActivityRegistration,
    registerForActivity,
} from "@/lib/activities-api";
import {
    ACTIVITY_TYPE_LABELS,
    TARGET_AUDIENCE_LABELS,
    type ActivityItem,
} from "@/types/activities";
import type { UserRole } from "@/types/dashboard";

interface ActivityDetailsModalProps {
    activity: ActivityItem | null;
    userRole: UserRole;
    onClose: () => void;
    onRegistrationUpdated?: (message: string) => void;
}

export default function ActivityDetailsModal({
    activity,
    userRole,
    onClose,
    onRegistrationUpdated,
}: ActivityDetailsModalProps) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);

    if (!activity) return null;

    const todayKey = new Date().toISOString().slice(0, 10);
    const isUpcomingOrToday = activity.eventDateKey >= todayKey;
    const isStudentEligible =
        userRole === "student" &&
        activity.status === "published" &&
        isUpcomingOrToday &&
        (activity.targetAudience === "all" ||
            activity.targetAudience === "students" ||
            activity.targetAudience === "selected_classes");
    const regStatus = activity.myRegistration?.status ?? null;

    const handleRegister = async () => {
        try {
            setIsProcessing(true);
            setActionError(null);
            await registerForActivity(activity.id);
            onRegistrationUpdated?.(`Registered for "${activity.title}".`);
            onClose();
        } catch (err) {
            setActionError(
                err instanceof Error ? err.message : "Failed to register."
            );
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCancelRegistration = async () => {
        try {
            setIsProcessing(true);
            setActionError(null);
            await cancelActivityRegistration(activity.id);
            onRegistrationUpdated?.(
                `Cancelled registration for "${activity.title}".`
            );
            onClose();
        } catch (err) {
            setActionError(
                err instanceof Error
                    ? err.message
                    : "Failed to cancel registration."
            );
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between border-b border-gray-200 pb-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                {ACTIVITY_TYPE_LABELS[activity.activityType]}
                            </span>
                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium capitalize text-gray-700">
                                {activity.status}
                            </span>
                        </div>
                        <h3 className="mt-2 text-lg font-bold text-gray-900">
                            {activity.title}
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
                    <p className="whitespace-pre-line">{activity.description}</p>

                    <div className="grid grid-cols-1 gap-2 rounded-xl bg-gray-50 p-4 text-xs sm:grid-cols-2">
                        <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-gray-400" />
                            <span>Date: {activity.eventDateKey}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-gray-400" />
                            <span>
                                Time: {activity.startTime} – {activity.endTime}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-gray-400" />
                            <span>Venue: {activity.venue}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-gray-400" />
                            <span>
                                Audience:{" "}
                                {TARGET_AUDIENCE_LABELS[activity.targetAudience]}
                            </span>
                        </div>
                    </div>

                    {activity.classes.length > 0 && (
                        <div>
                            <p className="mb-1.5 text-xs font-semibold text-gray-500">
                                Target Classes
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {activity.classes.map((cls) => (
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

                    {activity.createdByName && (
                        <p className="text-xs text-gray-500">
                            Organized by: {activity.createdByName}
                        </p>
                    )}

                    {userRole === "student" && activity.myRegistration && (
                        <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3 text-xs text-blue-900">
                            Registration Status:{" "}
                            <span className="font-semibold capitalize">
                                {activity.myRegistration.status}
                            </span>
                        </div>
                    )}

                    {actionError && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                            {actionError}
                        </div>
                    )}
                </div>

                <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-gray-200 pt-4">
                    {isStudentEligible &&
                        (regStatus === null || regStatus === "cancelled") && (
                            <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => void handleRegister()}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {isProcessing
                                    ? "Processing..."
                                    : regStatus === "cancelled"
                                      ? "Re-register"
                                      : "Register"}
                            </button>
                        )}
                    {isStudentEligible && regStatus === "registered" && (
                        <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => void handleCancelRegistration()}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                        >
                            {isProcessing
                                ? "Processing..."
                                : "Cancel Registration"}
                        </button>
                    )}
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
