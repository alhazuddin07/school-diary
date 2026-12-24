"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";

import DashboardHeader from "@/components/dashboard-header";
import DashboardSidebar from "@/components/dashboard-sidebar";
import { SidebarProvider } from "@/components/sidebar-context";
import { isRoleAllowedOnPath } from "@/config/dashboard-nav";
import { authClient } from "@/lib/auth-client";
import { isUserRole } from "@/types/dashboard";

export default function DashboardLayout({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const { data: session, isPending } = authClient.useSession();

    useEffect(() => {
        if (!isPending && !session) {
            router.replace("/sign-in");
        }
    }, [isPending, session, router]);

    if (isPending || !session) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <p className="text-sm text-gray-600">Checking authentication...</p>
            </div>
        );
    }

    const userRole = isUserRole(session.user.role) ? session.user.role : null;

    if (!userRole) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
                <div className="max-w-md rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
                    <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
                    <h2 className="mt-3 text-lg font-semibold text-amber-900">
                        Role Not Assigned
                    </h2>
                    <p className="mt-1 text-sm text-amber-800">
                        Your account does not have a valid role assigned. Please contact an administrator.
                    </p>
                </div>
            </div>
        );
    }

    const isAuthorizedForPath = isRoleAllowedOnPath(userRole, pathname);

    return (
        <SidebarProvider>
            <div className="flex min-h-screen flex-col bg-gray-50">
                <DashboardHeader />

                <div className="flex flex-1">
                    <DashboardSidebar role={userRole} />

                    <main className="min-w-0 flex-1 p-4 sm:p-6">
                        <div className="mx-auto max-w-7xl">
                            {isAuthorizedForPath ? (
                                children
                            ) : (
                                <div className="mx-auto max-w-lg rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
                                    <ShieldAlert className="mx-auto h-10 w-10 text-red-500" />
                                    <h2 className="mt-3 text-xl font-bold text-gray-900">
                                        Access Denied
                                    </h2>
                                    <p className="mt-2 text-sm text-gray-600">
                                        You do not have permission to access this section with your current role.
                                    </p>
                                    <Link
                                        href="/dashboard"
                                        className="mt-5 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                                    >
                                        Back to Dashboard
                                    </Link>
                                </div>
                            )}
                        </div>
                    </main>
                </div>
            </div>
        </SidebarProvider>
    );
}
