"use client";

import Link from "next/link";
import { notFound, usePathname } from "next/navigation";
import { Clock } from "lucide-react";

import {
    getNavItemForRolePath,
    isKnownDashboardPath,
} from "@/config/dashboard-nav";
import { authClient } from "@/lib/auth-client";
import { isUserRole } from "@/types/dashboard";

export default function DashboardSectionPlaceholderPage() {
    const pathname = usePathname();
    const { data: session } = authClient.useSession();

    if (!isKnownDashboardPath(pathname)) {
        notFound();
    }

    const userRole = isUserRole(session?.user.role) ? session.user.role : null;
    const navItem = userRole ? getNavItemForRolePath(userRole, pathname) : null;

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    {navItem?.label ?? "Module"}
                </h2>
                {navItem?.description && (
                    <p className="mt-1 text-sm text-gray-600">
                        {navItem.description}
                    </p>
                )}
            </div>

            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                    <Clock className="h-6 w-6" />
                </div>

                <span className="mt-4 inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                    Coming Soon
                </span>

                <h3 className="mt-3 text-lg font-semibold text-gray-900">
                    {navItem?.label ?? "This section"} is not implemented yet
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                    This module is scheduled for an upcoming step. Once its backend API and UI are built, it will appear here.
                </p>

                <Link
                    href="/dashboard"
                    className="mt-6 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                    Return to Dashboard
                </Link>
            </div>
        </div>
    );
}
