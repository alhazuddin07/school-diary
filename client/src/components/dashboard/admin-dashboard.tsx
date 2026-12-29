import Link from "next/link";
import {
    ArrowRight,
    Award,
    BookOpen,
    BookText,
    Calendar,
    CalendarDays,
    ClipboardCheck,
    ClipboardList,
    FileEdit,
    GraduationCap,
    Layers,
    Link2,
    MapPin,
    Megaphone,
    School,
    ShieldCheck,
    UserCheck,
    Users,
} from "lucide-react";

import type { AdminDashboardData } from "@/types/dashboard";
import {
    AttendanceSummaryCard,
    DiaryEntriesList,
    EmptyState,
    HomeworkList,
    RecentNoticesCard,
    SectionCard,
    StatCard,
    formatDisplayDate,
} from "./dashboard-shared";

interface AdminDashboardProps {
    data: AdminDashboardData;
}

const MANAGEMENT_SHORTCUTS = [
    {
        label: "Students",
        href: "/dashboard/students",
        description: "Manage student profiles & enrollments",
        icon: GraduationCap,
    },
    {
        label: "Teachers",
        href: "/dashboard/teachers",
        description: "Manage teacher profiles & status",
        icon: UserCheck,
    },
    {
        label: "Parents",
        href: "/dashboard/parents",
        description: "Manage parent & guardian profiles",
        icon: Users,
    },
    {
        label: "Parent-Student Links",
        href: "/dashboard/parent-student-links",
        description: "Link parents with enrolled students",
        icon: Link2,
    },
    {
        label: "Classes",
        href: "/dashboard/classes",
        description: "Manage grade levels & academic years",
        icon: School,
    },
    {
        label: "Sections",
        href: "/dashboard/sections",
        description: "Manage class sections & divisions",
        icon: Layers,
    },
    {
        label: "Subjects",
        href: "/dashboard/subjects",
        description: "Manage curriculum subjects & codes",
        icon: BookOpen,
    },
    {
        label: "Teacher Assignments",
        href: "/dashboard/teacher-assignments",
        description: "Assign teachers to classes & subjects",
        icon: ClipboardList,
    },
    {
        label: "Attendance",
        href: "/dashboard/attendance",
        description: "Mark & review school-wide attendance",
        icon: ClipboardCheck,
    },
    {
        label: "Daily Diary",
        href: "/dashboard/daily-diary",
        description: "Review & manage daily diary entries",
        icon: BookText,
    },
    {
        label: "Homework",
        href: "/dashboard/homework",
        description: "Manage assignments & evaluations",
        icon: FileEdit,
    },
    {
        label: "Exams",
        href: "/dashboard/exams",
        description: "Schedule exams, enter marks, and publish results",
        icon: Award,
    },
    {
        label: "Timetable",
        href: "/dashboard/timetable",
        description: "Manage weekly class timetables",
        icon: CalendarDays,
    },
    {
        label: "Activities",
        href: "/dashboard/activities",
        description: "Create, publish, and manage school events and activities",
        icon: Calendar,
    },
    {
        label: "Notices",
        href: "/dashboard/notices",
        description: "Publish and manage school-wide notices and announcements",
        icon: Megaphone,
    },
] as const;

const ATTENDANCE_BADGES: Record<string, string> = {
    present: "bg-emerald-50 text-emerald-700",
    absent: "bg-rose-50 text-rose-700",
    late: "bg-amber-50 text-amber-700",
    excused: "bg-sky-50 text-sky-700",
};

const ACTIVITY_STATUS_BADGES: Record<string, string> = {
    draft: "bg-amber-50 text-amber-700",
    published: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-rose-50 text-rose-700",
    completed: "bg-sky-50 text-sky-700",
};

const ACTIVITY_AUDIENCE_LABELS: Record<string, string> = {
    all: "All",
    students: "Students",
    teachers: "Teachers",
    parents: "Parents",
    selected_classes: "Selected classes",
};

const formatActivityBadgeLabel = (value: string): string =>
    ACTIVITY_AUDIENCE_LABELS[value] ??
    value
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

export default function AdminDashboard({ data }: AdminDashboardProps) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    Admin Dashboard
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    School-wide overview of profiles, academics, attendance, homework, and recent activity.
                </p>
            </div>

            {/* System-wide Statistics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <StatCard
                    title="Students"
                    value={data.studentsStats.total}
                    subtitle={`${data.studentsStats.active} active • ${data.studentsStats.inactive} inactive`}
                    icon={<GraduationCap className="h-5 w-5" />}
                />
                <StatCard
                    title="Teachers"
                    value={data.teachersStats.total}
                    subtitle={`${data.teachersStats.active} active • ${data.teachersStats.inactive} inactive`}
                    icon={<UserCheck className="h-5 w-5" />}
                />
                <StatCard
                    title="Parents & Links"
                    value={data.parentsStats.total}
                    subtitle={`${data.parentsStats.active} active • ${data.parentsStats.inactive} inactive • ${data.parentsStats.linksCount} links`}
                    icon={<Users className="h-5 w-5" />}
                />
                <StatCard
                    title="Academics"
                    value={data.academicsStats.classes}
                    subtitle={`${data.academicsStats.activeClasses}/${data.academicsStats.classes} classes active • ${data.academicsStats.activeSections}/${data.academicsStats.sections} sections active • ${data.academicsStats.activeSubjects}/${data.academicsStats.subjects} subjects active`}
                    icon={<BookOpen className="h-5 w-5" />}
                />
                <StatCard
                    title="System Users"
                    value={data.usersStats.total}
                    subtitle={`${data.usersStats.active} active • ${data.usersStats.inactive} inactive`}
                    icon={<ShieldCheck className="h-5 w-5" />}
                />
            </div>

            {/* Attendance Overview */}
            <div className="grid gap-6 lg:grid-cols-2">
                <AttendanceSummaryCard
                    title="Today's Attendance"
                    description={
                        data.todayAttendance.percentage !== null
                            ? `Attendance rate today: ${data.todayAttendance.percentage}%`
                            : "No attendance records marked for today yet"
                    }
                    summary={data.todayAttendance.summary}
                />
                <AttendanceSummaryCard
                    title="Overall Attendance"
                    description={
                        data.attendanceOverview.percentage !== null
                            ? `Cumulative attendance rate: ${data.attendanceOverview.percentage}%`
                            : "No cumulative attendance records available"
                    }
                    summary={data.attendanceOverview.summary}
                />
            </div>

            {/* Class-wise & Recent Attendance */}
            <div className="grid gap-6 lg:grid-cols-2">
                <SectionCard
                    title="Class-wise Attendance"
                    description="Cumulative attendance breakdown by class"
                >
                    {data.classAttendance.length === 0 ? (
                        <EmptyState
                            title="No class attendance data"
                            description="Class-wise attendance summaries will appear once attendance is marked."
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <thead>
                                    <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                                        <th className="py-2 pr-3">Class</th>
                                        <th className="px-2 py-2">Present</th>
                                        <th className="px-2 py-2">Absent</th>
                                        <th className="px-2 py-2">Late</th>
                                        <th className="pl-2 py-2 text-right">Rate</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {data.classAttendance.map((row) => (
                                        <tr key={row.classId}>
                                            <td className="py-2.5 pr-3 font-medium text-gray-900">
                                                {row.className}
                                            </td>
                                            <td className="px-2 py-2.5 text-emerald-700">
                                                {row.present}
                                            </td>
                                            <td className="px-2 py-2.5 text-rose-700">
                                                {row.absent}
                                            </td>
                                            <td className="px-2 py-2.5 text-amber-700">
                                                {row.late}
                                            </td>
                                            <td className="pl-2 py-2.5 text-right font-semibold text-gray-900">
                                                {row.percentage}%
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/attendance"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View All Attendance
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>

                <SectionCard
                    title="Recent Attendance"
                    description="Latest student attendance records across the school"
                >
                    {data.recentAttendance.length === 0 ? (
                        <EmptyState
                            title="No recent attendance"
                            description="Recent attendance records will appear here once marked."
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
                                            {att.studentName}{" "}
                                            {att.studentCode && (
                                                <span className="font-mono text-xs text-gray-500">
                                                    ({att.studentCode})
                                                </span>
                                            )}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {att.className ?? "Class"}
                                            {att.sectionName
                                                ? ` - ${att.sectionName}`
                                                : ""}{" "}
                                            • {formatDisplayDate(att.date)}
                                        </p>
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
                </SectionCard>
            </div>

            {/* Homework Overview */}
            <SectionCard
                title="Homework & Evaluation Overview"
                description="School-wide homework assignments and student submission statuses"
            >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="rounded-lg bg-gray-50 p-3.5">
                        <p className="text-xs font-medium text-gray-500">
                            Total Homework
                        </p>
                        <p className="mt-1 text-2xl font-bold text-gray-900">
                            {data.homeworkStats.totalHomework}
                        </p>
                    </div>
                    <div className="rounded-lg bg-blue-50 p-3.5">
                        <p className="text-xs font-medium text-blue-700">
                            Total Submissions
                        </p>
                        <p className="mt-1 text-2xl font-bold text-blue-900">
                            {data.homeworkStats.totalSubmissions}
                        </p>
                    </div>
                    <div className="rounded-lg bg-amber-50 p-3.5">
                        <p className="text-xs font-medium text-amber-700">
                            Pending Evaluation
                        </p>
                        <p className="mt-1 text-2xl font-bold text-amber-900">
                            {data.homeworkStats.pendingEvaluation}
                        </p>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-3.5">
                        <p className="text-xs font-medium text-emerald-700">
                            Evaluated
                        </p>
                        <p className="mt-1 text-2xl font-bold text-emerald-900">
                            {data.homeworkStats.evaluated}
                        </p>
                    </div>
                    <div className="rounded-lg bg-rose-50 p-3.5">
                        <p className="text-xs font-medium text-rose-700">
                            Returned
                        </p>
                        <p className="mt-1 text-2xl font-bold text-rose-900">
                            {data.homeworkStats.returned}
                        </p>
                    </div>
                </div>
            </SectionCard>

            {/* Exam Overview */}
            <SectionCard
                title="Exam Overview"
                description="School-wide exam counts by status"
            >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="rounded-lg bg-gray-50 p-3.5">
                        <p className="text-xs font-medium text-gray-500">
                            Total Exams
                        </p>
                        <p className="mt-1 text-2xl font-bold text-gray-900">
                            {data.examStats.total}
                        </p>
                    </div>
                    <div className="rounded-lg bg-amber-50 p-3.5">
                        <p className="text-xs font-medium text-amber-700">
                            Draft
                        </p>
                        <p className="mt-1 text-2xl font-bold text-amber-900">
                            {data.examStats.draft}
                        </p>
                    </div>
                    <div className="rounded-lg bg-blue-50 p-3.5">
                        <p className="text-xs font-medium text-blue-700">
                            Scheduled
                        </p>
                        <p className="mt-1 text-2xl font-bold text-blue-900">
                            {data.examStats.scheduled}
                        </p>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-3.5">
                        <p className="text-xs font-medium text-emerald-700">
                            Published
                        </p>
                        <p className="mt-1 text-2xl font-bold text-emerald-900">
                            {data.examStats.published}
                        </p>
                    </div>
                    <div className="rounded-lg bg-purple-50 p-3.5">
                        <p className="text-xs font-medium text-purple-700">
                            Upcoming
                        </p>
                        <p className="mt-1 text-2xl font-bold text-purple-900">
                            {data.examStats.upcoming}
                        </p>
                    </div>
                </div>
                <p className="mt-3 text-xs text-gray-500">
                    Upcoming counts scheduled and published exams that have
                    not ended yet, so it overlaps the scheduled and
                    published counts above.
                </p>
            </SectionCard>

            {/* Management Shortcuts */}
            <SectionCard
                title="Management Shortcuts"
                description="Quick navigation to school administration modules"
            >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {MANAGEMENT_SHORTCUTS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="group flex items-start justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/50 p-4 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                            >
                                <div className="flex items-start gap-3">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900 group-hover:text-blue-700">
                                            {item.label}
                                        </p>
                                        <p className="mt-0.5 text-xs text-gray-500">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
                            </Link>
                        );
                    })}
                </div>
            </SectionCard>

            {/* Academic Activity Overview */}
            <div className="grid gap-6 lg:grid-cols-2">
                <SectionCard
                    title="Recently Added Students"
                    description="Latest student enrollments"
                >
                    {data.recentStudents.length === 0 ? (
                        <EmptyState
                            title="No students yet"
                            description="Newly created student profiles will appear here."
                        />
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {data.recentStudents.map((stu) => (
                                <li
                                    key={stu.id}
                                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            <Link
                                                href={`/dashboard/students/${stu.id}`}
                                                className="hover:text-blue-700 hover:underline"
                                            >
                                                {stu.name}
                                            </Link>{" "}
                                            <span className="font-mono text-xs text-gray-500">
                                                ({stu.studentCode})
                                            </span>
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {stu.className ?? "Unassigned"}
                                            {stu.sectionName
                                                ? ` - ${stu.sectionName}`
                                                : ""}{" "}
                                            • {formatDisplayDate(stu.createdAt)}
                                        </p>
                                    </div>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                            stu.isActive
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-gray-100 text-gray-600"
                                        }`}
                                    >
                                        {stu.isActive ? "Active" : "Inactive"}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/students"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View All Students
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>

                <SectionCard
                    title="Recently Added Teachers"
                    description="Latest teacher profiles"
                >
                    {data.recentTeachers.length === 0 ? (
                        <EmptyState
                            title="No teachers yet"
                            description="Newly created teacher profiles will appear here."
                        />
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {data.recentTeachers.map((teacher) => (
                                <li
                                    key={teacher.id}
                                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            <Link
                                                href={`/dashboard/teachers/${teacher.id}`}
                                                className="hover:text-blue-700 hover:underline"
                                            >
                                                {teacher.name}
                                            </Link>{" "}
                                            <span className="font-mono text-xs text-gray-500">
                                                ({teacher.employeeId})
                                            </span>
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {teacher.designation ?? "Teacher"} •{" "}
                                            {formatDisplayDate(teacher.createdAt)}
                                        </p>
                                    </div>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                            teacher.isActive
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-gray-100 text-gray-600"
                                        }`}
                                    >
                                        {teacher.isActive ? "Active" : "Inactive"}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/teachers"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View All Teachers
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <DiaryEntriesList
                    entries={data.recentDiaryEntries}
                    emptyDescription="Recent classroom diary entries will appear here."
                />
                <HomeworkList
                    items={data.recentHomework}
                    title="Recent Homework"
                    description="Recently created homework assignments"
                    emptyTitle="No recent homework"
                    emptyDescription="Recently created homework assignments will appear here."
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <SectionCard
                    title="Recent Homework Submissions & Evaluations"
                    description="Latest student submissions and grading updates"
                >
                    {data.recentSubmissions.length === 0 ? (
                        <EmptyState
                            title="No submissions yet"
                            description="Student homework submissions and evaluations will appear here."
                        />
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {data.recentSubmissions.map((sub) => (
                                <li
                                    key={sub.id}
                                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            {sub.studentName} — {sub.homeworkTitle}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            Submitted{" "}
                                            {formatDisplayDate(sub.submittedAt)}
                                            {sub.marks !== null &&
                                            sub.maxMarks !== null
                                                ? ` • Marks: ${sub.marks}/${sub.maxMarks}`
                                                : ""}
                                        </p>
                                    </div>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                            sub.evaluationStatus === "evaluated"
                                                ? "bg-emerald-50 text-emerald-700"
                                                : sub.evaluationStatus ===
                                                    "returned"
                                                  ? "bg-amber-50 text-amber-700"
                                                  : "bg-blue-50 text-blue-700"
                                        }`}
                                    >
                                        {sub.evaluationStatus}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/homework"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View All Submissions
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>

                <SectionCard
                    title="Recent Parent-Student Links"
                    description="Latest guardian and student linking activity"
                >
                    {data.recentParentLinks.length === 0 ? (
                        <EmptyState
                            title="No parent-student links yet"
                            description="Parent-student links will appear here once created."
                        />
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {data.recentParentLinks.map((link) => (
                                <li
                                    key={link.id}
                                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            {link.parentName} → {link.studentName}
                                        </p>
                                        <p className="text-xs capitalize text-gray-500">
                                            Relationship: {link.relationship}
                                        </p>
                                    </div>
                                    <span className="text-xs text-gray-500">
                                        {formatDisplayDate(link.createdAt)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/parent-student-links"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View All Parent-Student Links
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>
            </div>

            <SectionCard
                title="Recent School Activities"
                description="Latest scheduled and recent school activities"
            >
                {data.recentActivities.length === 0 ? (
                    <EmptyState
                        title="No activities recorded"
                        description="School activities will appear here once created by an activity coordinator."
                    />
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {data.recentActivities.map((activity) => (
                            <li
                                key={activity.id}
                                className="py-3 first:pt-0 last:pb-0"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                                ACTIVITY_STATUS_BADGES[
                                                    activity.status
                                                ] ?? "bg-gray-100 text-gray-600"
                                            }`}
                                        >
                                            {formatActivityBadgeLabel(activity.status)}
                                        </span>
                                        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                                            {formatActivityBadgeLabel(
                                                activity.targetAudience
                                            )}
                                        </span>
                                        <h4 className="font-medium text-gray-900">
                                            {activity.title}
                                        </h4>
                                    </div>
                                    <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                        <Calendar className="h-3.5 w-3.5" />
                                        {formatDisplayDate(activity.date)}
                                    </span>
                                </div>
                                <p className="mt-1 text-sm text-gray-600">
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

            <RecentNoticesCard notices={data.recentNotices} />
        </div>
    );
}
