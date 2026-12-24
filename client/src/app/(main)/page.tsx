import Link from "next/link";
import {
    BookOpen,
    CalendarCheck,
    GraduationCap,
    Sparkles,
    Users,
} from "lucide-react";

const FEATURES = [
    {
        title: "Daily Digital Diary",
        description:
            "Teachers share classroom notes and daily updates so students and parents stay aligned every day.",
        icon: BookOpen,
    },
    {
        title: "Attendance & Homework",
        description:
            "Track attendance summaries, upcoming homework deadlines, and exam schedules in one place.",
        icon: CalendarCheck,
    },
    {
        title: "Parent-Student Connection",
        description:
            "Parents monitor only their linked children's attendance, diary entries, and academic progress.",
        icon: Users,
    },
    {
        title: "School Activities",
        description:
            "Activity coordinators organize co-curricular events and manage student participation.",
        icon: Sparkles,
    },
] as const;

export default function HomePage() {
    return (
        <div>
            {/* Hero Section */}
            <section className="border-b border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
                    <div className="mx-auto max-w-3xl text-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                            <GraduationCap className="h-4 w-4" />
                            School Student Digital Diary
                        </span>

                        <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                            A Smarter Way to Connect School, Home, and Learning
                        </h1>

                        <p className="mt-5 text-lg leading-relaxed text-slate-600">
                            School Diary brings together daily classroom diaries, attendance tracking, homework updates, exam schedules, and school activities into one organized portal.
                        </p>

                        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                            <Link
                                href="/sign-up"
                                className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                            >
                                Get Started
                            </Link>
                            <Link
                                href="/about"
                                className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                Learn More
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                        Built for Every Role in Your School
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 sm:text-base">
                        Dedicated portals for administrators, teachers, students, parents, and activity coordinators.
                    </p>
                </div>

                <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {FEATURES.map((feature) => {
                        const Icon = feature.icon;
                        return (
                            <div
                                key={feature.title}
                                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                            >
                                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                    <Icon className="h-5 w-5" />
                                </span>
                                <h3 className="mt-4 text-base font-semibold text-slate-900">
                                    {feature.title}
                                </h3>
                                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                                    {feature.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
