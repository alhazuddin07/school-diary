import { Calendar, ClipboardList, FileCheck, GraduationCap } from "lucide-react";

import type { StudentDashboardData } from "@/types/dashboard";
import {
    AttendanceSummaryCard,
    DiaryEntriesList,
    EmptyState,
    HomeworkList,
    SectionCard,
    StatCard,
    formatDisplayDate,
} from "./dashboard-shared";

interface StudentDashboardProps {
    data: StudentDashboardData;
}

export default function StudentDashboard({ data }: StudentDashboardProps) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    Student Dashboard
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    Track your attendance, daily diary updates, upcoming homework, and exams.
                </p>
            </div>

            {!data.hasProfile && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Your student profile is not enrolled in a class or section yet. Please contact your school administrator to complete enrollment.
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Total Attendance Days"
                    value={data.attendanceSummary.total}
                    icon={<ClipboardList className="h-5 w-5" />}
                />
                <StatCard
                    title="Recent Diary Entries"
                    value={data.recentDiaryEntries.length}
                    icon={<FileCheck className="h-5 w-5" />}
                />
                <StatCard
                    title="Upcoming Homework"
                    value={data.upcomingHomework.length}
                    icon={<Calendar className="h-5 w-5" />}
                />
                <StatCard
                    title="Upcoming Exams"
                    value={data.upcomingExams.length}
                    icon={<GraduationCap className="h-5 w-5" />}
                />
            </div>

            <AttendanceSummaryCard
                title="Attendance Summary"
                description="Your overall attendance record"
                summary={data.attendanceSummary}
            />

            <div className="grid gap-6 lg:grid-cols-2">
                <DiaryEntriesList
                    entries={data.recentDiaryEntries}
                    emptyDescription="No diary entries have been posted for your class yet."
                />
                <HomeworkList
                    items={data.upcomingHomework}
                    emptyDescription="You have no upcoming homework assignments."
                />
            </div>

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
                                    <h4 className="font-medium text-gray-900">
                                        {exam.name}
                                    </h4>
                                    <p className="text-xs text-gray-500">
                                        {exam.className ? `${exam.className} • ` : ""}
                                        Academic Year: {exam.academicYear}
                                    </p>
                                </div>
                                <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700">
                                    {formatDisplayDate(exam.startDate)} – {formatDisplayDate(exam.endDate)}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </SectionCard>
        </div>
    );
}
