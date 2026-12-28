import {
    BookOpen,
    ClipboardCheck,
    FileText,
    GraduationCap,
    Users,
} from "lucide-react";

import type { ParentDashboardData } from "@/types/dashboard";
import {
    AttendanceSummaryCard,
    DiaryEntriesList,
    EmptyState,
    PublishedActivitiesCard,
    PublishedResultsCard,
    RecentNoticesCard,
    SectionCard,
    StatCard,
    TodayTimetableCard,
    formatDisplayDate,
} from "./dashboard-shared";

interface ParentDashboardProps {
    data: ParentDashboardData;
    isSwitchingChild?: boolean;
    onSelectStudent: (studentId: string | null) => void;
}

export default function ParentDashboard({
    data,
    isSwitchingChild = false,
    onSelectStudent,
}: ParentDashboardProps) {
    // Displayed scope always follows the data currently rendered. The
    // pending selection lives in the page's fetch state, so during a
    // child switch the previous child's labels stay in place (content
    // dimmed) until the new payload arrives with its selectedStudentId.
    const selectedStudentId = data.selectedStudentId;
    const selectedChild = selectedStudentId
        ? data.linkedChildren.find(
              (child) => child.studentId === selectedStudentId
          ) ?? null
        : null;

    const attendanceRate =
        data.attendanceSummary.total > 0
            ? `${Math.round(
                  ((data.attendanceSummary.present +
                      data.attendanceSummary.late) /
                      data.attendanceSummary.total) *
                      100
              )}%`
            : "—";

    const scopeLabel = selectedChild
        ? selectedChild.name
        : "your linked children";

    const showChildAttribution =
        !selectedChild && data.linkedChildren.length > 1;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        Parent Dashboard
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Overview of {scopeLabel}&apos;s attendance, diary entries, and upcoming homework.
                    </p>
                </div>

                {data.linkedChildren.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => onSelectStudent(null)}
                            disabled={isSwitchingChild}
                            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                                selectedStudentId === null
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                            }`}
                        >
                            All Children ({data.linkedChildren.length})
                        </button>
                        {data.linkedChildren.map((child) => (
                            <button
                                key={child.studentId}
                                type="button"
                                onClick={() => onSelectStudent(child.studentId)}
                                disabled={isSwitchingChild}
                                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                                    selectedStudentId === child.studentId
                                        ? "bg-blue-600 text-white shadow-sm"
                                        : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                                }`}
                            >
                                {child.name}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {!data.hasProfile && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Your parent profile has not been set up yet. Please contact the school administrator to create your parent profile and link your children.
                </div>
            )}

            {data.hasProfile && !data.isActive && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    Your parent profile is currently inactive. Please contact your school administrator for assistance.
                </div>
            )}

            {data.inactiveLinkedCount > 0 && (
                <div className="rounded-xl border border-gray-200 bg-gray-100 p-4 text-xs text-gray-600">
                    {data.inactiveLinkedCount} linked student record
                    {data.inactiveLinkedCount > 1 ? "s are" : " is"} currently inactive or unavailable and excluded from this overview.
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Linked Children"
                    value={data.linkedChildren.length}
                    subtitle={
                        selectedChild
                            ? `Viewing ${selectedChild.name}`
                            : "Active linked students"
                    }
                    icon={<Users className="h-5 w-5" />}
                />
                <StatCard
                    title="Attendance Records"
                    value={data.attendanceSummary.total}
                    subtitle={
                        data.attendanceSummary.total > 0
                            ? `${attendanceRate} attendance rate`
                            : "No records yet"
                    }
                    icon={<ClipboardCheck className="h-5 w-5" />}
                />
                <StatCard
                    title="Recent Diary Entries"
                    value={data.recentDiaryEntries.length}
                    subtitle={selectedChild ? selectedChild.className ?? undefined : undefined}
                    icon={<FileText className="h-5 w-5" />}
                />
                <StatCard
                    title="Upcoming Homework"
                    value={data.upcomingHomework.length}
                    subtitle="Due today or later"
                    icon={<BookOpen className="h-5 w-5" />}
                />
            </div>

            <SectionCard
                title="Children Overview"
                description={
                    data.linkedChildren.length > 1
                        ? "Select a child to filter attendance, diary entries, and homework"
                        : "Students linked to your parent account"
                }
            >
                {data.linkedChildren.length === 0 ? (
                    <EmptyState
                        title="No linked children"
                        description="No active students are currently linked to your account. Please contact the school administrator."
                    />
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {data.linkedChildren.map((child) => {
                            const isSelected =
                                selectedStudentId === child.studentId;

                            return (
                                <div
                                    key={child.studentId}
                                    className={`rounded-xl border p-4 transition ${
                                        isSelected
                                            ? "border-blue-500 bg-blue-50/40 ring-2 ring-blue-100"
                                            : "border-gray-200 bg-gray-50"
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h4 className="font-semibold text-gray-900">
                                                {child.name}
                                            </h4>
                                            <p className="mt-0.5 text-xs text-gray-500">
                                                Student ID:{" "}
                                                {child.studentCode || "N/A"}
                                            </p>
                                        </div>
                                        {child.relationship && (
                                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium capitalize text-blue-700">
                                                {child.relationship}
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-2 text-xs text-gray-600">
                                        {child.className ?? "Unassigned Class"}
                                        {child.sectionName
                                            ? ` - ${child.sectionName}`
                                            : ""}
                                        {child.rollNumber
                                            ? ` • Roll #${child.rollNumber}`
                                            : ""}
                                    </p>

                                    {(child.isPrimary ||
                                        child.isEmergencyContact) && (
                                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                                            {child.isPrimary && (
                                                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                                    Primary Guardian
                                                </span>
                                            )}
                                            {child.isEmergencyContact && (
                                                <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                                    Emergency Contact
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {data.linkedChildren.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onSelectStudent(
                                                    isSelected
                                                        ? null
                                                        : child.studentId
                                                )
                                            }
                                            disabled={isSwitchingChild}
                                            className={`mt-3 w-full rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                isSelected
                                                    ? "bg-blue-600 text-white hover:bg-blue-700"
                                                    : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
                                            }`}
                                        >
                                            {isSelected
                                                ? "Showing This Child (Click for All)"
                                                : "View Child Details"}
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </SectionCard>

            <div className={isSwitchingChild ? "opacity-60 transition" : ""}>
                <div className="space-y-6">
                    <AttendanceSummaryCard
                        title={
                            selectedChild
                                ? `${selectedChild.name}'s Attendance Summary`
                                : "Children's Attendance Summary"
                        }
                        description={
                            selectedChild
                                ? `Attendance record for ${selectedChild.name}`
                                : "Combined attendance summary across your linked children"
                        }
                        summary={data.attendanceSummary}
                    />

                    <div className="grid gap-6 lg:grid-cols-2">
                        <DiaryEntriesList
                            entries={data.recentDiaryEntries}
                            showChildAttribution={showChildAttribution}
                            emptyDescription={
                                selectedChild
                                    ? `No diary entries are available for ${selectedChild.name}.`
                                    : "No diary entries are available for your linked children."
                            }
                        />
                        <SectionCard
                            title="Upcoming Homework"
                            description="Assignments with upcoming due dates"
                        >
                            {data.upcomingHomework.length === 0 ? (
                                <EmptyState
                                    title="No upcoming homework"
                                    description={
                                        selectedChild
                                            ? `No upcoming homework is due for ${selectedChild.name}.`
                                            : "No upcoming homework is due for your linked children."
                                    }
                                />
                            ) : (
                                <ul className="divide-y divide-gray-100">
                                    {data.upcomingHomework.map((hw) => (
                                        <li
                                            key={hw.id}
                                            className="py-3 first:pt-0 last:pb-0"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <h4 className="font-medium text-gray-900">
                                                    {hw.title}
                                                </h4>
                                                <div className="flex items-center gap-1.5">
                                                    {!hw.childSubmissions
                                                        ?.length &&
                                                        hw.isSubmitted !==
                                                            undefined && (
                                                            <span
                                                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                                    hw.isSubmitted
                                                                        ? "bg-emerald-50 text-emerald-700"
                                                                        : "bg-amber-50 text-amber-700"
                                                                }`}
                                                            >
                                                                {hw.isSubmitted
                                                                    ? "Submitted"
                                                                    : "Pending"}
                                                            </span>
                                                        )}
                                                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                                                        Due{" "}
                                                        {formatDisplayDate(
                                                            hw.dueDate
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                            {hw.description && (
                                                <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                                                    {hw.description}
                                                </p>
                                            )}
                                            <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500">
                                                {showChildAttribution &&
                                                    hw.childNames?.length ? (
                                                    <span className="rounded bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                                                        {hw.childNames.join(
                                                            ", "
                                                        )}
                                                    </span>
                                                ) : null}
                                                {hw.subjectName && (
                                                    <span className="rounded bg-gray-100 px-2 py-0.5">
                                                        {hw.subjectName}
                                                    </span>
                                                )}
                                                {hw.className && (
                                                    <span className="rounded bg-gray-100 px-2 py-0.5">
                                                        {hw.className}
                                                        {hw.sectionName
                                                            ? ` - ${hw.sectionName}`
                                                            : ""}
                                                    </span>
                                                )}
                                            </div>
                                            {hw.childSubmissions &&
                                                hw.childSubmissions.length >
                                                    0 && (
                                                    <div className="mt-2 space-y-1.5">
                                                        {hw.childSubmissions.map(
                                                            (cs) => (
                                                                <div
                                                                    key={
                                                                        cs.studentId
                                                                    }
                                                                    className="flex flex-wrap items-center gap-2 text-xs"
                                                                >
                                                                    <span className="font-semibold text-gray-900">
                                                                        {
                                                                            cs.studentName
                                                                        }
                                                                    </span>
                                                                    <span
                                                                        className={`rounded-full px-2.5 py-0.5 font-medium ${
                                                                            cs.evaluationStatus ===
                                                                            "evaluated"
                                                                                ? "bg-emerald-100 text-emerald-800"
                                                                                : cs.evaluationStatus ===
                                                                                    "returned"
                                                                                  ? "bg-amber-100 text-amber-800"
                                                                                  : cs.isSubmitted
                                                                                    ? "bg-blue-50 text-blue-700"
                                                                                    : "bg-amber-50 text-amber-700"
                                                                        }`}
                                                                    >
                                                                        {cs.evaluationStatus ===
                                                                        "evaluated"
                                                                            ? "Evaluated"
                                                                            : cs.evaluationStatus ===
                                                                                "returned"
                                                                              ? "Returned"
                                                                              : cs.isSubmitted
                                                                                ? "Submitted (Pending)"
                                                                                : "Pending"}
                                                                    </span>
                                                                    {cs.evaluationStatus ===
                                                                        "evaluated" &&
                                                                        cs.marks !==
                                                                            null &&
                                                                        cs.maxMarks !==
                                                                            null && (
                                                                            <span className="font-semibold text-emerald-700">
                                                                                {
                                                                                    cs.marks
                                                                                }{" "}
                                                                                /{" "}
                                                                                {
                                                                                    cs.maxMarks
                                                                                }
                                                                                {cs.percentage !==
                                                                                null
                                                                                    ? ` (${cs.percentage}%)`
                                                                                    : ""}
                                                                            </span>
                                                                        )}
                                                                    {cs.feedback && (
                                                                        <span className="text-gray-500">
                                                                            Feedback:{" "}
                                                                            {
                                                                                cs.feedback
                                                                            }
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </SectionCard>
                    </div>

                    <SectionCard
                        title="Upcoming Exams"
                        description={
                            selectedChild
                                ? `Scheduled exams for ${selectedChild.name}`
                                : "Scheduled exams for your linked children"
                        }
                    >
                        {data.upcomingExams.length === 0 ? (
                            <EmptyState
                                title="No upcoming exams"
                                description={
                                    selectedChild
                                        ? `No upcoming exams are scheduled for ${selectedChild.name}.`
                                        : "No upcoming exams are scheduled for your linked children."
                                }
                            />
                        ) : (
                            <ul className="divide-y divide-gray-100">
                                {data.upcomingExams.map((exam) => (
                                    <li
                                        key={exam.id}
                                        className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
                                    >
                                        <div>
                                            <h4 className="flex items-center gap-1.5 font-medium text-gray-900">
                                                <GraduationCap className="h-4 w-4 text-purple-600" />
                                                {exam.name}
                                            </h4>
                                            <p className="mt-0.5 text-xs text-gray-500">
                                                {showChildAttribution &&
                                                exam.childNames?.length ? (
                                                    <>
                                                        <span className="font-medium text-blue-700">
                                                            {exam.childNames.join(
                                                                ", "
                                                            )}
                                                        </span>
                                                        {" • "}
                                                    </>
                                                ) : null}
                                                {exam.className
                                                    ? `${exam.className}${
                                                          exam.sectionName
                                                              ? ` - ${exam.sectionName}`
                                                              : ""
                                                      } • `
                                                    : ""}
                                                Academic Year:{" "}
                                                {exam.academicYear}
                                            </p>
                                            {exam.subjectNames?.length ? (
                                                <div className="mt-1.5 flex flex-wrap gap-2 text-xs text-gray-500">
                                                    {exam.subjectNames.map(
                                                        (subject, index) => (
                                                            <span
                                                                key={`${subject}-${index}`}
                                                                className="rounded bg-gray-100 px-2 py-0.5"
                                                            >
                                                                {subject}
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                            ) : null}
                                        </div>
                                        <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700">
                                            {formatDisplayDate(
                                                exam.startDate
                                            )}{" "}
                                            –{" "}
                                            {formatDisplayDate(exam.endDate)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>

                    <TodayTimetableCard
                        items={data.todayTimetable}
                        showChildAttribution={showChildAttribution}
                        description="Today's class periods for your linked children"
                    />

                    <PublishedResultsCard
                        results={data.recentPublishedResults}
                        description="Published exam results for your linked children"
                    />

                    <PublishedActivitiesCard
                        activities={data.publishedActivities}
                        description={
                            data.linkedChildren.length > 0
                                ? "Published school events for parents and your linked children"
                                : "Published school events for parents"
                        }
                    />

                    <RecentNoticesCard
                        notices={data.recentNotices}
                        description={
                            data.linkedChildren.length > 0
                                ? "Published notices for parents and your linked children"
                                : "Published notices for parents"
                        }
                    />
                </div>
            </div>
        </div>
    );
}
