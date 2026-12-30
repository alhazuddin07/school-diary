"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    GraduationCap,
    LayoutDashboard,
    LogOut,
    Menu,
    User,
    X,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { toast } from "@/components/ui/toast";
import { ROLE_LABELS, isUserRole } from "@/types/dashboard";

const PUBLIC_LINKS = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
] as const;

export default function PublicNavbar() {
    const pathname = usePathname();
    const router = useRouter();
    const { data: session, isPending } = authClient.useSession();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const isAuthenticated = Boolean(session?.user);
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
        setIsMobileMenuOpen(false);
        router.push("/sign-in");
        router.refresh();
    };

    const navLinkClass = (active: boolean) =>
        `rounded-lg px-3 py-2 text-sm font-medium transition ${
            active
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`;

    return (
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <div className="flex items-center gap-8">
                    <Link
                        href="/"
                        className="flex items-center gap-2.5 text-slate-900"
                    >
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
                            <GraduationCap className="h-5 w-5" />
                        </span>
                        <span className="text-lg font-bold tracking-tight">
                            School Diary
                        </span>
                    </Link>

                    <nav className="hidden items-center gap-1 md:flex">
                        {PUBLIC_LINKS.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={navLinkClass(pathname === link.href)}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </nav>
                </div>

                {/* Desktop right actions */}
                <div className="hidden items-center gap-3 md:flex">
                    {isPending ? (
                        <span className="text-sm text-slate-400">Loading...</span>
                    ) : isAuthenticated && session ? (
                        <>
                            <Link
                                href="/dashboard"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                            >
                                <LayoutDashboard className="h-4 w-4" />
                                Dashboard
                            </Link>

                            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                                <User className="h-4 w-4 text-slate-500" />
                                <div className="leading-tight">
                                    <p className="text-xs font-semibold text-slate-900">
                                        {session.user.name}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        {userRole ? ROLE_LABELS[userRole] : "User"}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleLogout}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                            >
                                <LogOut className="h-4 w-4" />
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                href="/sign-in"
                                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                            >
                                Login
                            </Link>
                            <Link
                                href="/sign-up"
                                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
                            >
                                Sign Up
                            </Link>
                        </>
                    )}
                </div>

                {/* Mobile menu button */}
                <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                    aria-label="Toggle public navigation"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 md:hidden"
                >
                    {isMobileMenuOpen ? (
                        <X className="h-5 w-5" />
                    ) : (
                        <Menu className="h-5 w-5" />
                    )}
                </button>
            </div>

            {/* Mobile dropdown */}
            {isMobileMenuOpen && (
                <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
                    <nav className="flex flex-col space-y-1">
                        {PUBLIC_LINKS.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className={navLinkClass(pathname === link.href)}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="mt-4 border-t border-slate-100 pt-4">
                        {isPending ? (
                            <p className="text-sm text-slate-400">Loading...</p>
                        ) : isAuthenticated && session ? (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2.5 rounded-lg bg-slate-50 p-2.5">
                                    <User className="h-4 w-4 text-slate-500" />
                                    <div>
                                        <p className="text-sm font-semibold text-slate-900">
                                            {session.user.name}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {userRole ? ROLE_LABELS[userRole] : "User"}
                                        </p>
                                    </div>
                                </div>

                                <Link
                                    href="/dashboard"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                >
                                    <LayoutDashboard className="h-4 w-4" />
                                    Dashboard
                                </Link>

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                                >
                                    <LogOut className="h-4 w-4" />
                                    Logout
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2">
                                <Link
                                    href="/sign-in"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="rounded-lg border border-slate-200 px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Login
                                </Link>
                                <Link
                                    href="/sign-up"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-blue-700"
                                >
                                    Sign Up
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
