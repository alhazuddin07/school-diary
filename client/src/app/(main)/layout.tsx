import type { ReactNode } from "react";

import PublicNavbar from "@/components/public-navbar";

export default function MainLayout({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
            <PublicNavbar />

            <main className="flex-1">{children}</main>

            <footer className="border-t border-slate-200 bg-white">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
                    <p>School Diary – School Student Digital Diary</p>
                    <p>Connecting students, teachers, parents, and staff.</p>
                </div>
            </footer>
        </div>
    );
}
