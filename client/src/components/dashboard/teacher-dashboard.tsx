import Link from "next/link";
import {
    ArrowRight,
    Award,
    BookOpen,
    Calendar,
    ClipboardCheck,
    FileText,
    GraduationCap,
    Layers,
    School,
    Users,
} from "lucide-react";

import type { TeacherDashboardData } from "@/types/dashboard";
import {
    AttendanceSummaryCard,
    DiaryEntriesList,
    EmptyState,
    PublishedActivitiesCard,
    RecentNoticesCard,
    SectionCard,
    StatCard,
    TodayTimetableCard,
    formatDisplayDate,
} from "./dashboard-shared";

interface TeacherDashboardProps {
    data: TeacherDashboardData;
}

export default function TeacherDashboard({ data }: TeacherDashboardProps) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    Teacher Dashboard
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    Overview of your assigned classes, sections, subjects, students, attendance, diary entries, and upcoming homework.
                </p>
            </div>

            {!data.hasProfile && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Your teacher profile has not been set up yet. Please contact the school administrator to create your profile and assign classes.
                </div>
            )}

            {data.hasProfile && !data.isActive && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    Your teacher profile is currently inactive. Teaching assignments and class data are hidden until reactivated by an administrator.
                </div>
            )}

            {/* Overview Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <StatCard
                    title="Assigned Classes"
                    value={data.assignedClassesCount}
                    icon={<School className="h-5 w-5" />}
                />
                <StatCard
                    title="Assigned Sections"
                    value={data.assignedSectionsCount}
                    icon={<Layers className="h-5 w-5" />}
                />
                <StatCard
                    title="Assigned Subjects"
                    value={data.assignedSubjectsCount}
                    icon={<BookOpen className="h-5 w-5" />}
                />
                <StatCard
                    title="Total Students"
                    value={data.totalStudents}
                    icon={<Users className="h-5 w-5" />}
                />
                <StatCard
                    title="Attendance Records"
                    value={data.attendanceSummary.total}
                    subtitle={`Today: ${data.todayAttendanceSummary.total}`}
                    icon={<ClipboardCheck className="h-5 w-5" />}
                />
                <StatCard
                    title="Upcoming Homework"
                    value={data.upcomingHomeworkCount}
                    icon={<FileText className="h-5 w-5" />}
                />
            </div>

            {/* Teaching Assignments */}
            <SectionCard
                title="Teaching Assignments"
                description="Classes, sections, and subjects assigned to you"
            >
                {data.teachingAssignments.length === 0 ? (
                    <EmptyState
                        title="No teaching assignments"
                        description="Once an administrator assigns you to classes and subjects, they will appear here."
                    />
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {data.teachingAssignments.map((assignment) => (
                            <div
                                key={assignment.id}
                                className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <p className="font-semibold text-gray-900">
                                        {assignment.subjectName}
                                    </p>
                                    {assignment.subjectCode && (
                                        <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs font-medium text-blue-700">
                                            {assignment.subjectCode}
                                        </span>
                                    )}
                                    {(assignment.classIsActive === false ||
                                        assignment.sectionIsActive === false ||
                                        assignment.subjectIsActive ===
                                            false) && (
                                        <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                                            Inactive
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1.5 text-xs text-gray-600">
                                    {assignment.className} • Section{" "}
                                    {assignment.sectionName}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </SectionCard>

            {/* Student Overview */}
            <SectionCard
                title="Student Overview"
                description={
                    data.totalStudents > data.students.length
                        ? `Preview: showing ${data.students.length} of ${data.totalStudents} students in your assigned classes and sections`
                        : "Students enrolled in your assigned classes and sections"
                }
            >
                {data.students.length === 0 ? (
                    <EmptyState
                        title="No students in assigned classes"
                        description="Students enrolled in your assigned class and section combinations will appear here."
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3">Student</th>
                                    <th className="px-4 py-3">Student ID</th>
                                    <th className="px-4 py-3">Class</th>
                                    <th className="px-4 py-3">Section</th>
                                    <th className="px-4 py-3">Roll No.</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {data.students.map((student) => (
                                    <tr
                                        key={student.studentId}
                                        className="hover:bg-gray-50/70"
                                    >
                                        <td className="px-4 py-3 font-medium text-gray-900">
                                            <span className="inline-flex items-center gap-2">
                                                <GraduationCap className="h-4 w-4 text-gray-400" />
                                                {student.name}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs text-gray-600">
                                            {student.studentCode || "—"}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">
                                            {student.className ?? "—"}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">
                                            {student.sectionName ?? "—"}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">
                                            #{student.rollNumber}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </SectionCard>

            {/* Attendance Summaries */}
            <div className="grid gap-6 lg:grid-cols-2">
                <AttendanceSummaryCard
                    title="Today's Attendance Summary"
                    description="Attendance across your assigned classes and sections today"
                    summary={data.todayAttendanceSummary}
                    viewAllHref="/dashboard/attendance"
                />
                <AttendanceSummaryCard
                    title="Overall Attendance Summary"
                    description="All attendance records across your assigned classes and sections"
                    summary={data.attendanceSummary}
                    viewAllHref="/dashboard/attendance"
                />
            </div>

            {/* Diary & Homework */}
            <div className="grid gap-6 lg:grid-cols-2">
                <DiaryEntriesList
                    entries={data.recentDiaryEntries}
                    emptyDescription="Diary entries for your assigned classes and subjects will appear here."
                    viewAllHref="/dashboard/daily-diary"
                />

                <SectionCard
                    title="Upcoming Homework"
                    description="Assignments for your assigned classes and subjects"
                >
                    {data.upcomingHomework.length === 0 ? (
                        <EmptyState
                            title="No upcoming homework"
                            description="There is no upcoming homework for your assigned classes and subjects."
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
                                            {hw.submissionCount !==
                                                undefined && (
                                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                                    {hw.submissionCount}{" "}
                                                    submitted
                                                </span>
                                            )}
                                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                                                <Calendar className="h-3 w-3" />
                                                Due{" "}
                                                {formatDisplayDate(hw.dueDate)}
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
                    <div className="mt-4 border-t border-gray-100 pt-3">
                        <Link
                            href="/dashboard/homework"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View All Homework
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </SectionCard>
            </div>

            <SectionCard
                title="Upcoming Exams"
                description="Scheduled exams for your assigned classes and subjects"
            >
                {data.upcomingExams.length === 0 ? (
                    <EmptyState
                        title="No upcoming exams"
                        description="Scheduled or published exams for your assigned classes and subjects will appear here."
                    />
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {data.upcomingExams.map((exam) => (
                            <li
                                key={exam.id}
                                className="py-3 first:pt-0 last:pb-0"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h4 className="flex items-center gap-1.5 font-medium text-gray-900">
                                        <Award className="h-4 w-4 text-purple-600" />
                                        {exam.name}
                                    </h4>
                                    <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700">
                                        {formatDisplayDate(exam.startDate)} –{" "}
                                        {formatDisplayDate(exam.endDate)}
                                    </span>
                                </div>
                                <p className="mt-1 text-xs text-gray-500">
                                    {exam.className
                                        ? `${exam.className} • `
                                        : ""}
                                    {exam.sectionName ?? "All sections"}
                                    {exam.subjectNames &&
                                    exam.subjectNames.length > 0
                                        ? ` • ${exam.subjectNames.join(", ")}`
                                        : ""}
                                    {" • Academic Year: "}
                                    {exam.academicYear}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
                <div className="mt-4 border-t border-gray-100 pt-3">
                    <Link
                        href="/dashboard/exams"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                        View All Exams
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            </SectionCard>

            <TodayTimetableCard
                items={data.todayTimetable}
                description="Your teaching periods scheduled for today"
            />

            <PublishedActivitiesCard
                activities={data.publishedActivities}
                description="Published school events relevant to teachers and your assigned classes"
            />

            <RecentNoticesCard
                notices={data.recentNotices}
                description="Published notices relevant to teachers and your assigned classes"
            />
        </div>
    );
}
