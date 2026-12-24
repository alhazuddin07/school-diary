import {
    BookOpen,
    Calendar,
    GraduationCap,
    MapPin,
    UserCheck,
    Users,
} from "lucide-react";

import type { AdminDashboardData } from "@/types/dashboard";
import {
    EmptyState,
    SectionCard,
    StatCard,
    formatDisplayDate,
} from "./dashboard-shared";

interface AdminDashboardProps {
    data: AdminDashboardData;
}

export default function AdminDashboard({ data }: AdminDashboardProps) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    Admin Dashboard
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    School-wide overview of students, teachers, parents, classes, and activities.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Total Students"
                    value={data.totalStudents}
                    icon={<GraduationCap className="h-5 w-5" />}
                />
                <StatCard
                    title="Total Teachers"
                    value={data.totalTeachers}
                    icon={<UserCheck className="h-5 w-5" />}
                />
                <StatCard
                    title="Total Parents"
                    value={data.totalParents}
                    icon={<Users className="h-5 w-5" />}
                />
                <StatCard
                    title="Total Classes"
                    value={data.totalClasses}
                    icon={<BookOpen className="h-5 w-5" />}
                />
            </div>

            <SectionCard
                title="Recent Activities"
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
                                    <h4 className="font-medium text-gray-900">
                                        {activity.title}
                                    </h4>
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
            </SectionCard>
        </div>
    );
}
