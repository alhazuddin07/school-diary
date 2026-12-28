import Link from "next/link";
import {
    ArrowRight,
    Award,
    BookOpen,
    Calendar,
    CheckCircle2,
    ClipboardList,
    Clock,
    GraduationCap,
    RotateCcw,
    UserCheck,
} from "lucide-react";

import type { StudentDashboardData } from "@/types/dashboard";
import {
    AttendanceSummaryCard,
    EmptyState,
    PublishedActivitiesCard,
    PublishedResultsCard,
    RecentNoticesCard,
    SectionCard,
    StatCard,
    TodayTimetableCard,
    formatDisplayDate,
} from "./dashboard-shared";

interface StudentDashboardProps {
    data: StudentDashboardData;
}

const ATTENDANCE_BADGES: Record<string, string> = {
    present: "bg-emerald-50 text-emerald-700",
    absent: "bg-rose-50 text-rose-700",
    late: "bg-amber-50 text-amber-700",
    excused: "bg-sky-50 text-sky-700",
};

export default function StudentDashboard({ data }: StudentDashboardProps) {
    const attendanceSubtitle =
        data.attendanceSummary.total > 0
            ? `${data.attendanceSummary.total} recorded days`
            : "No records yet";

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        Student Dashboard
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Track your attendance, homework evaluations, daily diary, and academic schedule.
                    </p>
                </div>

                {data.profile && (
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <UserCheck className="h-5 w-5" />
                        </div>
                        <div className="text-xs">
                            <p className="text-sm font-semibold text-gray-900">
                                {data.profile.name}
                            </p>
                            <p className="text-gray-500">
                                ID: <span className="font-mono">{data.profile.studentCode}</span>{" "}
                                • Roll #{data.profile.rollNumber}
                            </p>
                            <p className="font-medium text-blue-700">
                                {data.profile.className ?? "Unassigned Class"}
                                {data.profile.sectionName
                                    ? ` - ${data.profile.sectionName}`
                                    : ""}
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {!data.hasProfile && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Your student profile is not enrolled in a class or section yet. Please contact your school administrator to complete enrollment.
                </div>
            )}

            {data.hasProfile && !data.isActive && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    Your student profile is currently inactive. Please contact your school administrator for assistance.
                </div>
            )}

            {/* Overview Stat Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <StatCard
                    title="Attendance Rate"
                    value={
                        data.attendancePercentage !== null
                            ? `${data.attendancePercentage}%`
                            : "—"
                    }
                    subtitle={attendanceSubtitle}
                    icon={<ClipboardList className="h-5 w-5" />}
                />
                <StatCard
                    title="Pending Homework"
                    value={data.homeworkStats.pending}
                    subtitle="Awaiting submission"
                    icon={<Clock className="h-5 w-5" />}
                />
                <StatCard
                    title="Submitted"
                    value={data.homeworkStats.submitted}
                    subtitle="Total submitted"
                    icon={<CheckCircle2 className="h-5 w-5" />}
                />
                <StatCard
                    title="Evaluated"
                    value={data.homeworkStats.evaluated}
                    subtitle="Graded by teacher"
                    icon={<Award className="h-5 w-5" />}
                />
                <StatCard
                    title="Returned"
                    value={data.homeworkStats.returned}
                    subtitle="Needs revision"
                    icon={<RotateCcw className="h-5 w-5" />}
                />
            </div>

            {/* Attendance Section */}
            <div className="grid gap-6 lg:grid-cols-2">
                <AttendanceSummaryCard
                    title="Attendance Summary"
                    description="Your overall attendance breakdown"
                    summary={data.attendanceSummary}
                />

                <SectionCard
                    title="Recent Attendance"
                    description="Your latest recorded attendance days"
                >
                    {data.recentAttendance.length === 0 ? (
                        <EmptyState
                            title="No attendance records yet"
                            description="Your daily attendance records will appear here once marked."
                        />
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {data.recentAttendance.map((att) => (
                                <li
                                    key={att.id}
                                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            {formatDisplayDate(att.date)}
                                        </p>
                                        {att.remarks && (
                                            <p className="text-xs text-gray-500">
                                                {att.remarks}
                                            </p>
                                        )}
                                    </div>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                            ATTENDANCE_BADGES[att.status] ??
                                            "bg-gray-100 text-gray-700"
                                        }`}
                                    >
                                        {att.status}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/my-attendance"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View Full Attendance History
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>
            </div>

            {/* Homework & Evaluation Section */}
            <SectionCard
                title="Homework & Evaluations"
                description="Recent assignments, submission status, marks, and teacher feedback"
            >
                {data.homeworkItems.length === 0 ? (
                    <EmptyState
                        title="No homework assigned"
                        description="Homework assigned to your class and section will appear here."
                    />
                ) : (
                    <div className="space-y-3">
                        {data.homeworkItems.map((hw) => (
                            <div
                                key={hw.id}
                                className="rounded-lg border border-gray-100 bg-gray-50/60 p-4"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {hw.subjectName && (
                                                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                                    {hw.subjectName}
                                                </span>
                                            )}
                                            {hw.evaluationStatus === "evaluated" ? (
                                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                                    Evaluated
                                                </span>
                                            ) : hw.evaluationStatus === "returned" ? (
                                                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                                                    Returned for Revision
                                                </span>
                                            ) : hw.isSubmitted ? (
                                                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                                                    Submitted (Pending)
                                                </span>
                                            ) : hw.isOverdue ? (
                                                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                                                    Overdue
                                                </span>
                                            ) : (
                                                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                                                    Pending
                                                </span>
                                            )}
                                        </div>
                                        <h4 className="mt-1.5 font-semibold text-gray-900">
                                            {hw.title}
                                        </h4>
                                    </div>

                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-600">
                                        <Calendar className="h-3.5 w-3.5" />
                                        Due {formatDisplayDate(hw.dueDate)}
                                    </span>
                                </div>

                                {(hw.marks !== null || hw.feedback) && (
                                    <div className="mt-2.5 rounded-lg border border-gray-200 bg-white p-2.5 text-xs text-gray-700">
                                        {hw.marks !== null &&
                                            hw.maxMarks !== null && (
                                                <p className="font-semibold text-emerald-700">
                                                    Marks: {hw.marks} /{" "}
                                                    {hw.maxMarks}
                                                    {hw.percentage !== null
                                                        ? ` (${hw.percentage}%)`
                                                        : ""}
                                                </p>
                                            )}
                                        {hw.feedback && (
                                            <p className="mt-0.5 text-gray-600">
                                                Feedback: {hw.feedback}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
                <div className="mt-4 border-t border-gray-100 pt-3">
                    <Link
                        href="/dashboard/homework"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                        Open Homework Workspace
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            </SectionCard>

            {/* Upcoming Homework Section */}
            <SectionCard
                title="Upcoming Homework"
                description="Assignments with upcoming due dates for your class and section"
            >
                {data.upcomingHomework.length === 0 ? (
                    <EmptyState
                        title="No upcoming homework"
                        description="No upcoming homework is due for your class and section right now. New assignments will appear here once assigned."
                    />
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {data.upcomingHomework.map((hw) => (
                            <li
                                key={hw.id}
                                className="py-3 first:pt-0 last:pb-0"
                            >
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
                                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                                            <Calendar className="h-3 w-3" />
                                            Due {formatDisplayDate(hw.dueDate)}
                                        </span>
                                    </div>
                                </div>
                                {hw.description && (
                                    <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                                        {hw.description}
                                    </p>
                                )}
                                <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500">
                                    {hw.subjectName && (
                                        <span className="rounded bg-gray-100 px-2 py-0.5">
                                            {hw.subjectName}
                                        </span>
                                    )}
                                    {hw.className && (
                                        <span className="rounded bg-gray-100 px-2 py-0.5">
                                            {hw.className}
                                            {hw.sectionName
                                                ? ` - ${hw.sectionName}`
                                                : ""}
                                        </span>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </SectionCard>

            {/* Daily Diary & Academic Information */}
            <div className="grid gap-6 lg:grid-cols-2">
                <SectionCard
                    title="Recent Daily Diary"
                    description="Latest lessons, classwork, and instructions for your class"
                >
                    {data.recentDiaryEntries.length === 0 ? (
                        <EmptyState
                            title="No diary entries yet"
                            description="Daily diary entries posted by your teachers will appear here."
                        />
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {data.recentDiaryEntries.map((entry) => (
                                <li
                                    key={entry.id}
                                    className="py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h4 className="font-medium text-gray-900">
                                            {entry.title}
                                        </h4>
                                        <span className="text-xs text-gray-500">
                                            {formatDisplayDate(entry.date)}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 text-xs font-medium text-blue-700">
                                        {entry.subjectName ?? "General"}
                                        {entry.teacherName
                                            ? ` • ${entry.teacherName}`
                                            : ""}
                                    </p>
                                    <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                                        {entry.content}
                                    </p>
                                    {entry.classwork && (
                                        <p className="mt-1 text-xs text-gray-500">
                                            <span className="font-medium text-gray-700">
                                                Classwork:
                                            </span>{" "}
                                            {entry.classwork}
                                        </p>
                                    )}
                                    {entry.homeworkInstructions && (
                                        <p className="mt-0.5 text-xs text-gray-500">
                                            <span className="font-medium text-gray-700">
                                                Homework:
                                            </span>{" "}
                                            {entry.homeworkInstructions}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/my-diary"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View All Diary Entries
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>

                <div className="space-y-6">
                    <SectionCard
                        title="Academic Information"
                        description="Your enrolled class, section, and assigned subjects"
                    >
                        {!data.profile ? (
                            <EmptyState
                                title="No academic enrollment"
                                description="Class and subject details will appear once your profile is enrolled."
                            />
                        ) : (
                            <div className="space-y-4">
                                <div className="rounded-lg bg-gray-50 p-3 text-sm">
                                    <p className="text-xs font-medium text-gray-500">
                                        Enrolled Class & Section
                                    </p>
                                    <p className="mt-0.5 font-semibold text-gray-900">
                                        {data.profile.className ?? "Unassigned"}
                                        {data.profile.sectionName
                                            ? ` — ${data.profile.sectionName}`
                                            : ""}
                                    </p>
                                </div>

                                {data.subjects.length === 0 ? (
                                    <EmptyState
                                        title="No subjects assigned yet"
                                        description="Subjects assigned to your class and section will appear here."
                                    />
                                ) : (
                                    <div>
                                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Subjects ({data.subjects.length})
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                            {data.subjects.map((sub) => (
                                                <span
                                                    key={sub.subjectId}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-800"
                                                >
                                                    <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                                                    {sub.name}
                                                    <span className="font-mono text-[11px] text-gray-400">
                                                        ({sub.code})
                                                    </span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </SectionCard>

                    <SectionCard
                        title="Upcoming Exams"
                        description="Scheduled exams for your class"
                    >
                        {data.upcomingExams.length === 0 ? (
                            <EmptyState
                                title="No upcoming exams"
                                description="Exam schedules for your class will appear here once published."
                            />
                        ) : (
                            <ul className="divide-y divide-gray-100">
                                {data.upcomingExams.map((exam) => (
                                    <li
                                        key={exam.id}
                                        className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                                    >
                                        <div>
                                            <h4 className="flex items-center gap-1.5 font-medium text-gray-900">
                                                <GraduationCap className="h-4 w-4 text-purple-600" />
                                                {exam.name}
                                            </h4>
                                            <p className="text-xs text-gray-500">
                                                {exam.className
                                                    ? `${exam.className} • `
                                                    : ""}
                                                Academic Year:{" "}
                                                {exam.academicYear}
                                            </p>
                                        </div>
                                        <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700">
                                            {formatDisplayDate(exam.startDate)}{" "}
                                            – {formatDisplayDate(exam.endDate)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>
                </div>
            </div>

            <TodayTimetableCard items={data.todayTimetable} />

            <PublishedResultsCard results={data.recentPublishedResults} />

            <PublishedActivitiesCard activities={data.publishedActivities} />

            <RecentNoticesCard notices={data.recentNotices} />
        </div>
    );
}
