"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    Bell,
    GraduationCap,
    Home,
    LogOut,
    PanelLeft,
    User,
} from "lucide-react";

import { useSidebar } from "@/components/sidebar-context";
import { toast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";
import { ROLE_LABELS, isUserRole } from "@/types/dashboard";

export default function DashboardHeader() {
    const router = useRouter();
    const { data: session, isPending } = authClient.useSession();
    const { toggleMobileSidebar } = useSidebar();
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

    const userRole = isUserRole(session?.user.role) ? session.user.role : null;

    const handleLogout = async () => {
        const { error } = await authClient.signOut();

        if (error) {
            toast.add({
                title: "Sign out failed",
                description:
                    error.message || "Unable to sign out. Please try again.",
            });
            return;
        }

        toast.add({
            title: "Signed out",
            description: "You have been signed out successfully.",
        });
        setIsNotificationsOpen(false);
        router.push("/sign-in");
        router.refresh();
    };

    return (
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={toggleMobileSidebar}
                    aria-label="Toggle dashboard sidebar"
                    className="inline-flex items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 lg:hidden"
                >
                    <PanelLeft className="h-5 w-5" />
                </button>

                <Link href="/dashboard" className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                        <GraduationCap className="h-4 w-4" />
                    </span>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-bold text-gray-900 sm:text-lg">
                                School Diary
                            </h1>
                            {userRole && (
                                <span className="hidden rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 sm:inline-block">
                                    {ROLE_LABELS[userRole]}
                                </span>
                            )}
                        </div>
                        <p className="hidden text-xs text-gray-500 sm:block">
                            {isPending
                                ? "Loading..."
                                : `Welcome back, ${session?.user.name ?? "User"}`}
                        </p>
                    </div>
                </Link>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
                <Link
                    href="/"
                    aria-label="Back to Home Page"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-100 hover:text-gray-900"
                >
                    <Home className="h-4 w-4" />
                    <span className="hidden sm:inline">Back to Home</span>
                </Link>

                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setIsNotificationsOpen((prev) => !prev)}
                        aria-label="Notifications"
                        className="rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                    >
                        <Bell className="h-5 w-5" />
                    </button>

                    {isNotificationsOpen && (
                        <div className="absolute right-0 mt-2 w-72 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
                            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                                <p className="text-sm font-semibold text-gray-900">
                                    Notifications
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setIsNotificationsOpen(false)}
                                    className="text-xs text-gray-400 hover:text-gray-600"
                                >
                                    Close
                                </button>
                            </div>
                            <p className="py-4 text-center text-xs text-gray-500">
                                No notifications yet.
                            </p>
                        </div>
                    )}
                </div>

                <div className="hidden items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 md:flex">
                    <User className="h-4 w-4 text-gray-500" />
                    <div className="leading-tight">
                        <p className="text-xs font-semibold text-gray-900">
                            {isPending ? "Loading..." : session?.user.name ?? "User"}
                        </p>
                        <p className="text-[11px] text-gray-500">
                            {userRole ? ROLE_LABELS[userRole] : "User"}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Logout</span>
                </button>
            </div>
        </header>
    );
}
