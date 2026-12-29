import Link from "next/link";
import {
    ArrowRight,
    Calendar,
    CheckCircle2,
    Clock,
    FileEdit,
    MapPin,
    Sparkles,
    Users,
    XCircle,
} from "lucide-react";

import type { ActivityCoordinatorDashboardData } from "@/types/dashboard";
import {
    EmptyState,
    RecentNoticesCard,
    SectionCard,
    StatCard,
} from "./dashboard-shared";

const formatActivityCalendarDate = (value: string): string => {
    const trimmed = value.trim();
    const datePrefixMatch = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
    const parsed = datePrefixMatch
        ? new Date(`${datePrefixMatch[1]}T00:00:00.000Z`)
        : new Date(trimmed);

    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed.toLocaleDateString("en-US", {
        timeZone: "UTC",
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

interface ActivityCoordinatorDashboardProps {
    data: ActivityCoordinatorDashboardData;
}

export default function ActivityCoordinatorDashboard({
    data,
}: ActivityCoordinatorDashboardProps) {
    // Status buckets are mutually exclusive and sum to totalActivities.
    const totalSubtitleParts = [
        `${data.draftActivities} drafts`,
        `${data.publishedActivities} published`,
        `${data.completedActivitiesCount} completed`,
        `${data.cancelledActivitiesCount} cancelled`,
    ];
    if (data.unknownStatusActivitiesCount > 0) {
        totalSubtitleParts.push(
            `${data.unknownStatusActivitiesCount} unknown status`
        );
    }

    // Non-cancelled participation records (not unique students): a student
    // registered for multiple activities contributes one record per activity.
    const totalParticipationRecords =
        data.registeredParticipantsCount +
        data.attendedParticipantsCount +
        data.absentParticipantsCount;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        Activity Coordinator Dashboard
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Manage your school events, schedules, and activity statuses.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <Link
                        href="/dashboard/notices"
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
                    >
                        Manage Notices
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                        href="/dashboard/activities"
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                    >
                        Manage Activities
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Link
                    href="/dashboard/activities"
                    className="block rounded-xl transition hover:ring-2 hover:ring-blue-500/20 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <StatCard
                        title="Total Created"
                        value={data.totalActivities}
                        subtitle={totalSubtitleParts.join(" • ")}
                        icon={<Sparkles className="h-5 w-5" />}
                    />
                </Link>
                <Link
                    href="/dashboard/activities"
                    className="block rounded-xl transition hover:ring-2 hover:ring-blue-500/20 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <StatCard
                        title="Upcoming & Ongoing"
                        value={data.upcomingActivitiesCount + data.ongoingActivitiesCount}
                        subtitle={`${data.ongoingActivitiesCount} ongoing • ${data.upcomingActivitiesCount} upcoming`}
                        icon={<Calendar className="h-5 w-5" />}
                    />
                </Link>
                <Link
                    href="/dashboard/activities"
                    className="block rounded-xl transition hover:ring-2 hover:ring-blue-500/20 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <StatCard
                        title="Completed"
                        value={data.completedActivitiesCount}
                        subtitle={`${data.cancelledActivitiesCount} cancelled • ${data.pastPublishedActivitiesCount} past published`}
                        icon={<CheckCircle2 className="h-5 w-5" />}
                    />
                </Link>
                <Link
                    href="/dashboard/activities"
                    className="block rounded-xl transition hover:ring-2 hover:ring-blue-500/20 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <StatCard
                        title="Participation Records"
                        value={totalParticipationRecords}
                        subtitle={`${data.registeredParticipantsCount} registered • ${data.attendedParticipantsCount} attended • ${data.absentParticipantsCount} absent • records per activity, not unique students`}
                        icon={<Users className="h-5 w-5" />}
                    />
                </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
                <Link
                    href="/dashboard/activities"
                    className="block rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-blue-300"
                >
                    <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
                        <FileEdit className="h-4 w-4" />
                        Drafts
                    </div>
                    <p className="mt-1 text-xl font-bold text-gray-900">
                        {data.draftActivities}
                    </p>
                </Link>
                <Link
                    href="/dashboard/activities"
                    className="block rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-blue-300"
                >
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Published
                    </div>
                    <p className="mt-1 text-xl font-bold text-emerald-900">
                        {data.publishedActivities}
                    </p>
                </Link>
                <Link
                    href="/dashboard/activities"
                    className="block rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-blue-300"
                >
                    <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
                        <Clock className="h-4 w-4" />
                        Ongoing Now
                    </div>
                    <p className="mt-1 text-xl font-bold text-blue-900">
                        {data.ongoingActivitiesCount}
                    </p>
                </Link>
                <Link
                    href="/dashboard/activities"
                    className="block rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-blue-300"
                >
                    <div className="flex items-center gap-2 text-xs font-medium text-rose-700">
                        <XCircle className="h-4 w-4" />
                        Cancelled
                    </div>
                    <p className="mt-1 text-xl font-bold text-rose-900">
                        {data.cancelledActivitiesCount}
                    </p>
                </Link>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <SectionCard
                    title="Upcoming Event Schedule"
                    description="Your published upcoming and ongoing activities"
                >
                    {data.upcomingActivities.length === 0 ? (
                        <div className="space-y-3">
                            <EmptyState
                                title="No upcoming published activities"
                                description="Publish an upcoming activity to see it on your schedule."
                            />
                            <div className="text-center">
                                <Link
                                    href="/dashboard/activities"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                                >
                                    Go to Activities
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {data.upcomingActivities.map((activity) => (
                                <li
                                    key={activity.id}
                                    className="py-1.5 first:pt-0 last:pb-0"
                                >
                                    <Link
                                        href="/dashboard/activities"
                                        className="block rounded-lg px-2 py-2 transition hover:bg-gray-50"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="font-medium text-gray-900">
                                                    {activity.title}
                                                </h4>
                                                {activity.timeClassification === "ongoing" && (
                                                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                                        Ongoing
                                                    </span>
                                                )}
                                            </div>
                                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                                {formatActivityCalendarDate(activity.date)}
                                                {activity.startTime && activity.endTime
                                                    ? ` • ${activity.startTime} – ${activity.endTime}`
                                                    : activity.startTime
                                                      ? ` • ${activity.startTime}`
                                                      : activity.endTime
                                                        ? ` • Ends ${activity.endTime}`
                                                        : ""}
                                            </span>
                                        </div>
                                        <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                                            {activity.description}
                                        </p>
                                        <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-gray-500">
                                            <MapPin className="h-3.5 w-3.5" />
                                            {activity.location}
                                        </p>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/activities"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            Manage Activities
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>

                <SectionCard
                    title="Recently Created Activities"
                    description="Latest activities you created across all statuses"
                >
                    {data.recentlyCreatedActivities.length === 0 ? (
                        <div className="space-y-3">
                            <EmptyState
                                title="No activities created yet"
                                description="Create your first school event or activity to get started."
                            />
                            <div className="text-center">
                                <Link
                                    href="/dashboard/activities"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                                >
                                    Create Activity
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {data.recentlyCreatedActivities.map((activity) => (
                                <li
                                    key={activity.id}
                                    className="py-1.5 first:pt-0 last:pb-0"
                                >
                                    <Link
                                        href="/dashboard/activities"
                                        className="block rounded-lg px-2 py-2 transition hover:bg-gray-50"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <h4 className="font-medium text-gray-900">
                                                {activity.title}
                                            </h4>
                                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium capitalize text-gray-700">
                                                {activity.status ?? "unknown"}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-xs text-gray-500">
                                            {formatActivityCalendarDate(activity.date)} •{" "}
                                            {activity.location}
                                        </p>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/activities"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View All Activities
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>
            </div>

            <RecentNoticesCard notices={data.recentNotices} />
        </div>
    );
}
