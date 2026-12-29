import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Inbox, MapPin } from "lucide-react";

import type {
    ActivityItem,
    AttendanceSummary,
    DashboardPublishedResultItem,
    DashboardTimetableItem,
    DiaryEntryItem,
    HomeworkItem,
    NoticeDashboardItem,
} from "@/types/dashboard";

export const formatDisplayDate = (isoDate: string): string => {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
        return isoDate;
    }

    return parsed.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

interface StatCardProps {
    title: string;
    value: number | string;
    subtitle?: string;
    icon?: ReactNode;
}

export function StatCard({ title, value, subtitle, icon }: StatCardProps) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-gray-500">{title}</h3>
                {icon && <span className="text-gray-400">{icon}</span>}
            </div>
            <p className="mt-3 text-3xl font-bold text-gray-900">{value}</p>
            {subtitle && (
                <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
            )}
        </div>
    );
}

interface SectionCardProps {
    title: string;
    description?: string;
    children: ReactNode;
}

export function SectionCard({ title, description, children }: SectionCardProps) {
    return (
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
                {description && (
                    <p className="mt-1 text-sm text-gray-500">{description}</p>
                )}
            </div>
            {children}
        </section>
    );
}

interface EmptyStateProps {
    title: string;
    description: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50/70 px-4 py-8 text-center">
            <Inbox className="h-8 w-8 text-gray-400" />
            <p className="mt-2 text-sm font-medium text-gray-700">{title}</p>
            <p className="mt-1 max-w-sm text-xs text-gray-500">{description}</p>
        </div>
    );
}

interface AttendanceSummaryCardProps {
    title: string;
    description?: string;
    summary: AttendanceSummary;
    viewAllHref?: string;
    viewAllLabel?: string;
}

export function AttendanceSummaryCard({
    title,
    description,
    summary,
    viewAllHref,
    viewAllLabel = "View All Attendance",
}: AttendanceSummaryCardProps) {
    const items = [
        { label: "Present", value: summary.present, color: "text-emerald-700 bg-emerald-50" },
        { label: "Absent", value: summary.absent, color: "text-rose-700 bg-rose-50" },
        { label: "Late", value: summary.late, color: "text-amber-700 bg-amber-50" },
        { label: "Excused", value: summary.excused, color: "text-sky-700 bg-sky-50" },
    ];

    return (
        <SectionCard title={title} description={description}>
            {summary.total === 0 ? (
                <EmptyState
                    title="No attendance records yet"
                    description="Attendance statistics will appear here once records are logged."
                />
            ) : (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {items.map((item) => (
                            <div
                                key={item.label}
                                className={`rounded-lg p-3 ${item.color}`}
                            >
                                <p className="text-xs font-medium">{item.label}</p>
                                <p className="mt-1 text-2xl font-bold">{item.value}</p>
                            </div>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                        <p>
                            Total records:{" "}
                            <span className="font-semibold text-gray-700">
                                {summary.total}
                            </span>
                        </p>
                        <p>
                            Attendance rate:{" "}
                            <span className="font-semibold text-emerald-700">
                                {Math.round(
                                    ((summary.present + summary.late) /
                                        summary.total) *
                                        100
                                )}
                                %
                            </span>
                        </p>
                    </div>
                </div>
            )}
            {viewAllHref && (
                <div className="mt-4 border-t border-gray-100 pt-3">
                    <Link
                        href={viewAllHref}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                        {viewAllLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            )}
        </SectionCard>
    );
}

interface DiaryEntriesListProps {
    entries: DiaryEntryItem[];
    emptyDescription?: string;
    showChildAttribution?: boolean;
    viewAllHref?: string;
    viewAllLabel?: string;
}

export function DiaryEntriesList({
    entries,
    emptyDescription = "No daily diary entries have been posted yet.",
    showChildAttribution = false,
    viewAllHref,
    viewAllLabel = "View All Diary Entries",
}: DiaryEntriesListProps) {
    return (
        <SectionCard
            title="Recent Diary Entries"
            description="Latest classroom notes and daily updates"
        >
            {entries.length === 0 ? (
                <EmptyState
                    title="No diary entries found"
                    description={emptyDescription}
                />
            ) : (
                <ul className="divide-y divide-gray-100">
                    {entries.map((entry) => (
                        <li key={entry.id} className="py-3 first:pt-0 last:pb-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="font-medium text-gray-900">
                                    {entry.title}
                                </h4>
                                <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                    <Calendar className="h-3.5 w-3.5" />
                                    {formatDisplayDate(entry.date)}
                                </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                                {entry.content}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500">
                                {showChildAttribution &&
                                    entry.childNames?.length ? (
                                    <span className="rounded bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                                        {entry.childNames.join(", ")}
                                    </span>
                                ) : null}
                                {entry.subjectName && (
                                    <span className="rounded bg-gray-100 px-2 py-0.5">
                                        {entry.subjectName}
                                    </span>
                                )}
                                {entry.className && (
                                    <span className="rounded bg-gray-100 px-2 py-0.5">
                                        {entry.className}
                                        {entry.sectionName ? ` - ${entry.sectionName}` : ""}
                                    </span>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {viewAllHref && (
                <div className="mt-4 border-t border-gray-100 pt-3">
                    <Link
                        href={viewAllHref}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                        {viewAllLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            )}
        </SectionCard>
    );
}

interface HomeworkListProps {
    items: HomeworkItem[];
    title?: string;
    description?: string;
    emptyTitle?: string;
    emptyDescription?: string;
}

export function HomeworkList({
    items,
    title = "Upcoming Homework",
    description = "Assignments with upcoming due dates",
    emptyTitle = "No upcoming homework",
    emptyDescription = "There is no upcoming homework due.",
}: HomeworkListProps) {
    return (
        <SectionCard title={title} description={description}>
            {items.length === 0 ? (
                <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                />
            ) : (
                <ul className="divide-y divide-gray-100">
                    {items.map((hw) => (
                        <li key={hw.id} className="py-3 first:pt-0 last:pb-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="font-medium text-gray-900">
                                    {hw.title}
                                </h4>
                                <div className="flex items-center gap-1.5">
                                    {hw.isSubmitted !== undefined && (
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                hw.isSubmitted
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-amber-50 text-amber-700"
                                            }`}
                                        >
                                            {hw.isSubmitted
                                                ? "Submitted"
                                                : "Pending"}
                                        </span>
                                    )}
                                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                                        Due {formatDisplayDate(hw.dueDate)}
                                    </span>
                                </div>
                            </div>
                            <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                                {hw.description}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500">
                                {hw.subjectName && (
                                    <span className="rounded bg-gray-100 px-2 py-0.5">
                                        {hw.subjectName}
                                    </span>
                                )}
                                {hw.className && (
                                    <span className="rounded bg-gray-100 px-2 py-0.5">
                                        {hw.className}
                                        {hw.sectionName ? ` - ${hw.sectionName}` : ""}
                                    </span>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </SectionCard>
    );
}

export function PublishedActivitiesCard({
    activities,
    description = "Upcoming published school events and activities",
}: {
    activities: ActivityItem[];
    description?: string;
}) {
    return (
        <SectionCard
            title="Upcoming School Events & Activities"
            description={description}
        >
            {activities.length === 0 ? (
                <EmptyState
                    title="No upcoming events"
                    description="Published school events relevant to you will appear here."
                />
            ) : (
                <ul className="divide-y divide-gray-100">
                    {activities.map((activity) => (
                        <li
                            key={activity.id}
                            className="py-3 first:pt-0 last:pb-0"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="font-medium text-gray-900">
                                    {activity.title}
                                </h4>
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                    {formatDisplayDate(activity.date)}
                                    {activity.startTime
                                        ? ` • ${activity.startTime}`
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
    );
}

export function RecentNoticesCard({
    notices,
    description = "Recent published school notices and announcements",
}: {
    notices: NoticeDashboardItem[];
    description?: string;
}) {
    return (
        <SectionCard
            title="Recent Notices & Announcements"
            description={description}
        >
            {notices.length === 0 ? (
                <EmptyState
                    title="No notices available"
                    description="Published school notices relevant to you will appear here."
                />
            ) : (
                <ul className="divide-y divide-gray-100">
                    {notices.map((notice) => (
                        <li
                            key={notice.id}
                            className="py-3 first:pt-0 last:pb-0"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-blue-700">
                                        {notice.category}
                                    </span>
                                    <h4 className="font-medium text-gray-900">
                                        {notice.title}
                                    </h4>
                                </div>
                                <span className="text-xs text-gray-500">
                                    {formatDisplayDate(
                                        notice.publishAt ?? notice.createdAt
                                    )}
                                </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                                {notice.content}
                            </p>
                        </li>
                    ))}
                </ul>
            )}
            <div className="mt-4 border-t border-gray-100 pt-3">
                <Link
                    href="/dashboard/notices"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                    View All Notices
                    <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>
        </SectionCard>
    );
}

export function PublishedResultsCard({
    results,
    description = "Recent published exam results",
}: {
    results: DashboardPublishedResultItem[];
    description?: string;
}) {
    return (
        <SectionCard title="Published Exam Results" description={description}>
            {results.length === 0 ? (
                <EmptyState
                    title="No published results yet"
                    description="Published exam results will appear here once released."
                />
            ) : (
                <ul className="divide-y divide-gray-100">
                    {results.map((r) => (
                        <li
                            key={`${r.examId}:${r.studentId}`}
                            className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                        >
                            <div>
                                <h4 className="font-medium text-gray-900">
                                    {r.examTitle}
                                </h4>
                                <p className="text-xs text-gray-500">
                                    {r.studentName} •{" "}
                                    {formatDisplayDate(r.examDate)}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-gray-900">
                                    {r.totalObtained}/{r.totalPossible} (
                                    {r.overallPercentage}%)
                                </span>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                        r.overallPassed
                                            ? "bg-emerald-50 text-emerald-700"
                                            : "bg-rose-50 text-rose-700"
                                    }`}
                                >
                                    {r.overallGrade}
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            <div className="mt-4 border-t border-gray-100 pt-3">
                <Link
                    href="/dashboard/results"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                    View Detailed Results
                    <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>
        </SectionCard>
    );
}

export function TodayTimetableCard({
    items,
    description = "Today's scheduled classes",
    showChildAttribution = false,
}: {
    items: DashboardTimetableItem[];
    description?: string;
    showChildAttribution?: boolean;
}) {
    return (
        <SectionCard title="Today's Timetable" description={description}>
            {items.length === 0 ? (
                <EmptyState
                    title="No classes scheduled for today"
                    description="Your scheduled periods for today will appear here."
                />
            ) : (
                <ul className="divide-y divide-gray-100">
                    {items.map((item) => (
                        <li
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                        >
                            <div>
                                <h4 className="font-medium text-gray-900">
                                    {item.subjectName ?? "Subject"}
                                </h4>
                                <p className="text-xs text-gray-500">
                                    {showChildAttribution &&
                                    item.childNames?.length ? (
                                        <>
                                            <span className="font-medium text-blue-700">
                                                {item.childNames.join(", ")}
                                            </span>
                                            {" • "}
                                        </>
                                    ) : null}
                                    {item.className}
                                    {item.sectionName
                                        ? ` - ${item.sectionName}`
                                        : ""}
                                    {item.teacherName
                                        ? ` • ${item.teacherName}`
                                        : ""}
                                    {item.room ? ` • ${item.room}` : ""}
                                </p>
                            </div>
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                {item.startTime} – {item.endTime}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            <div className="mt-4 border-t border-gray-100 pt-3">
                <Link
                    href="/dashboard/timetable"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                    View Weekly Timetable
                    <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>
        </SectionCard>
    );
}
