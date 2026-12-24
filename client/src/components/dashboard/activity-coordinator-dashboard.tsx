import { Calendar, MapPin, Sparkles, Users } from "lucide-react";

import type { ActivityCoordinatorDashboardData } from "@/types/dashboard";
import {
    EmptyState,
    SectionCard,
    StatCard,
    formatDisplayDate,
} from "./dashboard-shared";

interface ActivityCoordinatorDashboardProps {
    data: ActivityCoordinatorDashboardData;
}

export default function ActivityCoordinatorDashboard({
    data,
}: ActivityCoordinatorDashboardProps) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    Activity Coordinator Dashboard
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    Overview of school activities, upcoming events, and registered participants.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                <StatCard
                    title="Total Activities"
                    value={data.totalActivities}
                    icon={<Sparkles className="h-5 w-5" />}
                />
                <StatCard
                    title="Upcoming Activities"
                    value={data.upcomingActivitiesCount}
                    icon={<Calendar className="h-5 w-5" />}
                />
                <StatCard
                    title="Registered Participants"
                    value={data.registeredParticipantsCount}
                    icon={<Users className="h-5 w-5" />}
                />
            </div>

            <SectionCard
                title="Upcoming Activities"
                description="Scheduled co-curricular and school events"
            >
                {data.upcomingActivities.length === 0 ? (
                    <EmptyState
                        title="No upcoming activities"
                        description="Upcoming activities will appear here once scheduled."
                    />
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {data.upcomingActivities.map((activity) => (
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
