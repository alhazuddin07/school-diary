import { BookOpen, ClipboardCheck, FileText, School } from "lucide-react";

import type { TeacherDashboardData } from "@/types/dashboard";
import {
    AttendanceSummaryCard,
    DiaryEntriesList,
    EmptyState,
    SectionCard,
    StatCard,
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
                    Your assigned classes, subjects, today&apos;s attendance, and recent diary entries.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Assigned Classes"
                    value={data.assignedClasses.length}
                    icon={<School className="h-5 w-5" />}
                />
                <StatCard
                    title="Assigned Subjects"
                    value={data.assignedSubjects.length}
                    icon={<BookOpen className="h-5 w-5" />}
                />
                <StatCard
                    title="Today's Attendance Marked"
                    value={data.todayAttendanceSummary.total}
                    icon={<ClipboardCheck className="h-5 w-5" />}
                />
                <StatCard
                    title="Recent Diary Entries"
                    value={data.recentDiaryEntries.length}
                    icon={<FileText className="h-5 w-5" />}
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <SectionCard
                    title="Assigned Classes"
                    description="Classes and sections assigned to you"
                >
                    {data.assignedClasses.length === 0 ? (
                        <EmptyState
                            title="No classes assigned"
                            description="Once an administrator assigns classes to you, they will appear here."
                        />
                    ) : (
                        <ul className="grid gap-3 sm:grid-cols-2">
                            {data.assignedClasses.map((cls) => (
                                <li
                                    key={`${cls.classId}-${cls.sectionId}`}
                                    className="rounded-lg border border-gray-200 bg-gray-50 p-3"
                                >
                                    <p className="font-medium text-gray-900">
                                        {cls.className}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        Section: {cls.sectionName}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>

                <SectionCard
                    title="Assigned Subjects"
                    description="Subjects you are teaching"
                >
                    {data.assignedSubjects.length === 0 ? (
                        <EmptyState
                            title="No subjects assigned"
                            description="Your assigned subjects will be listed here."
                        />
                    ) : (
                        <ul className="grid gap-3 sm:grid-cols-2">
                            {data.assignedSubjects.map((subject) => (
                                <li
                                    key={subject.subjectId}
                                    className="rounded-lg border border-gray-200 bg-gray-50 p-3"
                                >
                                    <p className="font-medium text-gray-900">
                                        {subject.name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        Code: {subject.code}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            </div>

            <AttendanceSummaryCard
                title="Today's Attendance Summary"
                description="Attendance records you marked today"
                summary={data.todayAttendanceSummary}
            />

            <DiaryEntriesList
                entries={data.recentDiaryEntries}
                emptyDescription="Diary entries you post for your classes will appear here."
            />
        </div>
    );
}
