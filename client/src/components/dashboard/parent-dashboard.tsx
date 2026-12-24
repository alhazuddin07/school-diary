import { BookOpen, ClipboardCheck, FileText, Users } from "lucide-react";

import type { ParentDashboardData } from "@/types/dashboard";
import {
    AttendanceSummaryCard,
    DiaryEntriesList,
    EmptyState,
    HomeworkList,
    SectionCard,
    StatCard,
} from "./dashboard-shared";

interface ParentDashboardProps {
    data: ParentDashboardData;
}

export default function ParentDashboard({ data }: ParentDashboardProps) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    Parent Dashboard
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    Overview of your linked children&apos;s attendance, diary entries, and upcoming homework.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Linked Children"
                    value={data.linkedChildren.length}
                    icon={<Users className="h-5 w-5" />}
                />
                <StatCard
                    title="Attendance Records"
                    value={data.attendanceSummary.total}
                    icon={<ClipboardCheck className="h-5 w-5" />}
                />
                <StatCard
                    title="Recent Diary Entries"
                    value={data.recentDiaryEntries.length}
                    icon={<FileText className="h-5 w-5" />}
                />
                <StatCard
                    title="Upcoming Homework"
                    value={data.upcomingHomework.length}
                    icon={<BookOpen className="h-5 w-5" />}
                />
            </div>

            <SectionCard
                title="Linked Children"
                description="Students linked to your parent account"
            >
                {data.linkedChildren.length === 0 ? (
                    <EmptyState
                        title="No linked children"
                        description="No students are currently linked to your account. Please contact the school administrator."
                    />
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {data.linkedChildren.map((child) => (
                            <div
                                key={child.studentId}
                                className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                            >
                                <h4 className="font-semibold text-gray-900">
                                    {child.name}
                                </h4>
                                <p className="mt-1 text-xs text-gray-500">
                                    Student ID: {child.studentCode || "N/A"}
                                </p>
                                <p className="mt-1 text-xs text-gray-600">
                                    {child.className ?? "Unassigned Class"}
                                    {child.sectionName ? ` - ${child.sectionName}` : ""}
                                    {child.rollNumber ? ` • Roll #${child.rollNumber}` : ""}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </SectionCard>

            <AttendanceSummaryCard
                title="Children's Attendance Summary"
                description="Combined attendance summary across your linked children"
                summary={data.attendanceSummary}
            />

            <div className="grid gap-6 lg:grid-cols-2">
                <DiaryEntriesList
                    entries={data.recentDiaryEntries}
                    emptyDescription="No diary entries are available for your linked children."
                />
                <HomeworkList
                    items={data.upcomingHomework}
                    emptyDescription="No upcoming homework is due for your linked children."
                />
            </div>
        </div>
    );
}
