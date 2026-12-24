import Link from "next/link";
import { ShieldCheck, Users, BookOpen } from "lucide-react";

const PILLARS = [
    {
        title: "Role-Based Access",
        description:
            "Each user receives a dedicated workspace tailored to their responsibilities—whether admin, teacher, student, parent, or activity coordinator.",
        icon: ShieldCheck,
    },
    {
        title: "Transparent Communication",
        description:
            "Daily diaries, homework, and attendance updates keep teachers, students, and parents informed without paper diaries getting lost.",
        icon: BookOpen,
    },
    {
        title: "School Community",
        description:
            "From academic classes to co-curricular activities, everyone stays connected in one unified digital platform.",
        icon: Users,
    },
] as const;

export default function AboutPage() {
    return (
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                    About School Diary
                </h1>
                <p className="mt-4 text-base leading-relaxed text-slate-600">
                    School Diary is a digital student diary and school communication platform designed to replace manual paper diaries with a reliable, role-aware web application.
                </p>

                <div className="mt-10 grid gap-6 sm:grid-cols-3">
                    {PILLARS.map((pillar) => {
                        const Icon = pillar.icon;
                        return (
                            <div
                                key={pillar.title}
                                className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                            >
                                <Icon className="h-6 w-6 text-blue-600" />
                                <h2 className="mt-3 text-base font-semibold text-slate-900">
                                    {pillar.title}
                                </h2>
                                <p className="mt-1.5 text-sm text-slate-600">
                                    {pillar.description}
                                </p>
                            </div>
                        );
                    })}
                </div>

                <div className="mt-10 flex flex-wrap gap-3">
                    <Link
                        href="/contact"
                        className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        Contact Us
                    </Link>
                    <Link
                        href="/"
                        className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
