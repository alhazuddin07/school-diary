"use client";

import TimetableWorkspace from "@/components/timetable/timetable-workspace";
import { authClient } from "@/lib/auth-client";
import { isUserRole } from "@/types/dashboard";

export default function TimetablePage() {
    const { data: session, isPending } = authClient.useSession();

    if (isPending) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading timetable...
            </div>
        );
    }

    const role = isUserRole(session?.user.role) ? session.user.role : null;

    if (!role) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                Unable to verify your role permissions.
            </div>
        );
    }

    return <TimetableWorkspace userRole={role} />;
}
