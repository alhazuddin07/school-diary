"use client";

import { useEffect, useState } from "react";

import ActivityCoordinatorDashboard from "@/components/dashboard/activity-coordinator-dashboard";
import AdminDashboard from "@/components/dashboard/admin-dashboard";
import ParentDashboard from "@/components/dashboard/parent-dashboard";
import StudentDashboard from "@/components/dashboard/student-dashboard";
import TeacherDashboard from "@/components/dashboard/teacher-dashboard";
import { fetchDashboardData } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { isUserRole, type DashboardData } from "@/types/dashboard";

export default function DashboardPage() {
    const { data: session, isPending } = authClient.useSession();

    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
    const [isLoadingData, setIsLoadingData] = useState(true);
    const [isSwitchingChild, setIsSwitchingChild] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (isPending || !session) {
            return;
        }

        let isCancelled = false;

        fetchDashboardData(selectedStudentId)
            .then((data) => {
                if (!isCancelled) {
                    setDashboardData(data);
                    setErrorMessage(null);
                }
            })
            .catch((error) => {
                if (!isCancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Unable to load dashboard."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoadingData(false);
                    setIsSwitchingChild(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, session, selectedStudentId]);

    const handleSelectStudent = (studentId: string | null) => {
        setIsSwitchingChild(true);
        setSelectedStudentId(studentId);
    };

    const sessionRole = isUserRole(session?.user.role) ? session.user.role : null;

    if (isLoadingData) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading dashboard data...
            </div>
        );
    }

    if (errorMessage) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                {errorMessage}
            </div>
        );
    }

    if (!dashboardData) {
        return null;
    }

    switch (dashboardData.role) {
        case "admin":
            return <AdminDashboard data={dashboardData} />;
        case "teacher":
            return <TeacherDashboard data={dashboardData} />;
        case "student":
            return <StudentDashboard data={dashboardData} />;
        case "parent":
            return (
                <ParentDashboard
                    data={dashboardData}
                    selectedStudentId={selectedStudentId}
                    isSwitchingChild={isSwitchingChild}
                    onSelectStudent={handleSelectStudent}
                />
            );
        case "activityCoordinator":
            return <ActivityCoordinatorDashboard data={dashboardData} />;
        default:
            return (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
                    Unsupported role: {sessionRole ?? "unknown"}.
                </div>
            );
    }
}
