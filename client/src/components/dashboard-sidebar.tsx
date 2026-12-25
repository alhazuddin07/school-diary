"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Award,
    BarChart3,
    BookOpen,
    BookText,
    CalendarClock,
    CalendarOff,
    ClipboardCheck,
    ClipboardList,
    FileEdit,
    FileQuestion,
    GraduationCap,
    Layers,
    LayoutDashboard,
    Link2,
    Megaphone,
    School,
    Settings,
    Sparkles,
    UserCheck,
    Users,
    X,
    type LucideIcon,
} from "lucide-react";

import { useSidebar } from "@/components/sidebar-context";
import { ROLE_NAV_ITEMS } from "@/config/dashboard-nav";
import { ROLE_LABELS, type UserRole } from "@/types/dashboard";

const ICON_MAP: Record<string, LucideIcon> = {
    Award,
    BarChart3,
    BookOpen,
    BookText,
    CalendarClock,
    CalendarOff,
    ClipboardCheck,
    ClipboardList,
    FileEdit,
    FileQuestion,
    GraduationCap,
    Layers,
    LayoutDashboard,
    Link2,
    Megaphone,
    School,
    Settings,
    Sparkles,
    UserCheck,
    Users,
};

interface DashboardSidebarProps {
    role: UserRole;
}

export default function DashboardSidebar({ role }: DashboardSidebarProps) {
    const pathname = usePathname();
    const { isMobileSidebarOpen, closeMobileSidebar } = useSidebar();

    const navItems = ROLE_NAV_ITEMS[role];

    const renderNavContent = () => (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3.5">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Portal
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                        {ROLE_LABELS[role]}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={closeMobileSidebar}
                    aria-label="Close sidebar"
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                {navItems.map((item) => {
                    const Icon = ICON_MAP[item.icon] ?? LayoutDashboard;
                    const isActive = pathname === item.href;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={closeMobileSidebar}
                            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                                isActive
                                    ? "bg-blue-50 text-blue-700"
                                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                            }`}
                        >
                            <Icon
                                className={`h-4 w-4 shrink-0 ${
                                    isActive ? "text-blue-600" : "text-gray-400"
                                }`}
                            />
                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className="hidden w-64 shrink-0 border-r border-gray-200 bg-white lg:block">
                <div className="sticky top-16 h-[calc(100vh-4rem)]">
                    {renderNavContent()}
                </div>
            </aside>

            {/* Mobile Drawer */}
            {isMobileSidebarOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-gray-900/40"
                        onClick={closeMobileSidebar}
                        aria-hidden="true"
                    />
                    <aside className="relative z-10 w-64 max-w-[80vw] bg-white shadow-xl">
                        {renderNavContent()}
                    </aside>
                </div>
            )}
        </>
    );
}
