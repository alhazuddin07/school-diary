"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import ActivityCoordinatorDashboard from "@/components/dashboard/activity-coordinator-dashboard";
import AdminDashboard from "@/components/dashboard/admin-dashboard";
import ParentDashboard from "@/components/dashboard/parent-dashboard";
import StudentDashboard from "@/components/dashboard/student-dashboard";
import TeacherDashboard from "@/components/dashboard/teacher-dashboard";
import { DashboardApiError, fetchDashboardData } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { isUserRole, type DashboardData } from "@/types/dashboard";

export default function DashboardPage() {
    const { data: session, isPending } = authClient.useSession();

    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
    const [isLoadingData, setIsLoadingData] = useState(true);
    const [isSwitchingChild, setIsSwitchingChild] = useState(false);
    const [errorState, setErrorState] = useState<{
        message: string;
        status?: number;
    } | null>(null);
    const [retryCounter, setRetryCounter] = useState(0);

    useEffect(() => {
        if (isPending || !session) {
            return;
        }

        let isCancelled = false;
        let isRecovering = false;
        const requestedStudentId = selectedStudentId;

        fetchDashboardData(requestedStudentId)
            .then((data) => {
                if (!isCancelled) {
                    setDashboardData(data);
                    setErrorState(null);
                }
            })
            .catch((error) => {
                if (isCancelled) {
                    return;
                }

                const status =
                    error instanceof DashboardApiError ? error.status : undefined;

                const isForbiddenChildSelection =
                    requestedStudentId !== null && status === 403;

                if (isForbiddenChildSelection) {
                    // Selected child is no longer accessible: clear the
                    // selection so this effect refetches the default
                    // all-children dashboard instead of surfacing an
                    // error that Retry would loop on.
                    isRecovering = true;
                    setErrorState(null);
                    setSelectedStudentId(null);
                    return;
                }

                setErrorState({
                    message:
                        error instanceof Error
                            ? error.message
                            : "Unable to load dashboard.",
                    status,
                });
            })
            .finally(() => {
                if (!isCancelled && !isRecovering) {
                    setIsLoadingData(false);
                    setIsSwitchingChild(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, session, selectedStudentId, retryCounter]);

    const handleRetry = () => {
        setIsLoadingData(true);
        setErrorState(null);
        setRetryCounter((prev) => prev + 1);
    };

    const handleSelectStudent = (studentId: string | null) => {
        setIsSwitchingChild(true);
        setSelectedStudentId(studentId);
    };

    const sessionRole = isUserRole(session?.user.role) ? session.user.role : null;

    if (isLoadingData) {
        return (
            <div className="space-y-6 animate-pulse">
                <div className="space-y-2">
                    <div className="h-7 w-52 rounded-lg bg-gray-200" />
                    <div className="h-4 w-80 rounded-lg bg-gray-100" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((item) => (
                        <div
                            key={item}
                            className="h-28 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                        >
                            <div className="h-4 w-24 rounded bg-gray-200" />
                            <div className="mt-4 h-8 w-16 rounded bg-gray-200" />
                        </div>
                    ))}
                </div>
                <div className="grid gap-6 lg:grid-cols-2">
                    <div className="h-56 rounded-xl border border-gray-200 bg-white p-6 shadow-sm" />
                    <div className="h-56 rounded-xl border border-gray-200 bg-white p-6 shadow-sm" />
                </div>
            </div>
        );
    }

    if (errorState) {
        if (errorState.status === 401) {
            return (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
                    <div>
                        <p className="font-semibold">
                            Session expired or authentication required
                        </p>
                        <p className="mt-1 text-xs text-amber-800">
                            {errorState.message} Please sign in again to access your dashboard.
                        </p>
                    </div>
                    <Link
                        href="/sign-in"
                        className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                        Sign In
                    </Link>
                </div>
            );
        }

        if (errorState.status === 403) {
            return (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
                    <p className="font-semibold">Access denied</p>
                    <p className="mt-1 text-xs text-rose-700">
                        {errorState.message} Please contact your school administrator if you believe this is an error.
                    </p>
                </div>
            );
        }

        return (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                <span>{errorState.message}</span>
                <button
                    type="button"
                    onClick={handleRetry}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                    Retry
                </button>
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
