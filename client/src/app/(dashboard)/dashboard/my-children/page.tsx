"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    BookOpen,
    ClipboardCheck,
    FileText,
    GraduationCap,
    HeartHandshake,
    ShieldCheck,
    Trophy,
    Users,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { fetchMyChildren } from "@/lib/parents-api";
import { isUserRole } from "@/types/dashboard";
import type { ParentMyChildrenResult } from "@/types/parent";

export default function MyChildrenPage() {
    const { data: session, isPending } = authClient.useSession();
    const role = isUserRole(session?.user.role) ? session.user.role : null;

    const [data, setData] = useState<ParentMyChildrenResult | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [retryCounter, setRetryCounter] = useState(0);

    useEffect(() => {
        if (isPending || role !== "parent") {
            return;
        }

        let isCancelled = false;

        fetchMyChildren()
            .then((result) => {
                if (!isCancelled) {
                    setData(result);
                    setErrorMessage(null);
                }
            })
            .catch((err) => {
                if (!isCancelled) {
                    setErrorMessage(
                        err instanceof Error
                            ? err.message
                            : "Failed to load your linked children."
                    );
                }
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [isPending, role, retryCounter]);

    if (isPending) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Loading session...
            </div>
        );
    }

    if (role !== "parent") {
        return (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                Only parents can access My Children.
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="space-y-6 animate-pulse">
                <div className="space-y-2">
                    <div className="h-7 w-48 rounded-lg bg-gray-200" />
                    <div className="h-4 w-80 rounded-lg bg-gray-100" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((item) => (
                        <div
                            key={item}
                            className="h-52 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                        />
                    ))}
                </div>
            </div>
        );
    }

    if (errorMessage) {
        return (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                <span>{errorMessage}</span>
                <button
                    type="button"
                    onClick={() => {
                        setIsLoading(true);
                        setErrorMessage(null);
                        setRetryCounter((prev) => prev + 1);
                    }}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                    Retry
                </button>
            </div>
        );
    }

    if (!data) {
        return null;
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        My Children
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        View your active linked children and their academic enrollment details.
                    </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 shadow-sm">
                    <Users className="h-4 w-4 text-blue-600" />
                    <span>
                        {data.children.length}{" "}
                        {data.children.length === 1 ? "Child" : "Children"}{" "}
                        Linked
                    </span>
                </div>
            </div>

            {!data.hasProfile && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Your parent profile has not been set up yet. Please contact the school administrator to create your profile and link your children.
                </div>
            )}

            {data.hasProfile && !data.isActive && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    Your parent profile is currently inactive. Linked children are hidden until reactivated by an administrator.
                </div>
            )}

            {data.children.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-sm">
                    <Users className="h-10 w-10 text-gray-300" />
                    <h3 className="mt-3 text-base font-semibold text-gray-900">
                        No linked children found
                    </h3>
                    <p className="mt-1 max-w-md text-sm text-gray-500">
                        {!data.hasProfile
                            ? "Once your parent profile is created and linked to your children by the school administrator, they will appear here."
                            : !data.isActive
                              ? "Your parent profile is inactive. Please contact the school administrator for assistance."
                              : "There are currently no active children linked to your account. Please contact the school administrator if a link is missing."}
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {data.children.map((child) => (
                        <div
                            key={child.linkId}
                            className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-blue-200"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                            <GraduationCap className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-gray-900">
                                                {child.name}
                                            </h3>
                                            <p className="font-mono text-xs text-gray-500">
                                                ID: {child.studentCode || "—"}
                                            </p>
                                        </div>
                                    </div>

                                    <span
                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                            child.studentIsActive
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-gray-100 text-gray-600"
                                        }`}
                                    >
                                        {child.studentIsActive
                                            ? "Active"
                                            : "Inactive"}
                                    </span>
                                </div>

                                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-gray-50 p-3 text-xs">
                                    <div>
                                        <dt className="text-gray-500">
                                            Class & Section
                                        </dt>
                                        <dd className="mt-0.5 font-semibold text-gray-900">
                                            {child.className ?? "Unassigned"}
                                            {child.sectionName
                                                ? ` — ${child.sectionName}`
                                                : ""}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-gray-500">
                                            Roll Number
                                        </dt>
                                        <dd className="mt-0.5 font-semibold text-gray-900">
                                            #{child.rollNumber}
                                        </dd>
                                    </div>
                                    <div className="col-span-2">
                                        <dt className="text-gray-500">
                                            Relationship
                                        </dt>
                                        <dd className="mt-1 flex flex-wrap items-center gap-1.5">
                                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium capitalize text-indigo-700">
                                                <HeartHandshake className="h-3 w-3" />
                                                {child.relationship}
                                            </span>
                                            {child.isPrimary && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                                                    <ShieldCheck className="h-3 w-3" />
                                                    Primary
                                                </span>
                                            )}
                                            {child.isEmergencyContact && (
                                                <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                                    Emergency Contact
                                                </span>
                                            )}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3 text-xs font-medium">
                                <Link
                                    href="/dashboard/attendance"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-gray-700 hover:bg-gray-50"
                                >
                                    <ClipboardCheck className="h-3.5 w-3.5 text-blue-600" />
                                    Attendance
                                </Link>
                                <Link
                                    href="/dashboard/daily-diary"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-gray-700 hover:bg-gray-50"
                                >
                                    <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                                    Daily Diary
                                </Link>
                                <Link
                                    href="/dashboard/homework"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-gray-700 hover:bg-gray-50"
                                >
                                    <FileText className="h-3.5 w-3.5 text-emerald-600" />
                                    Homework
                                </Link>
                                <Link
                                    href="/dashboard/results"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-gray-700 hover:bg-gray-50"
                                >
                                    <Trophy className="h-3.5 w-3.5 text-purple-600" />
                                    Results
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
