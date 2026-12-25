import type { UserRole } from "@/types/dashboard";

export interface DashboardNavItem {
    label: string;
    href: string;
    icon: string;
    description: string;
}

export const ROLE_NAV_ITEMS: Record<UserRole, DashboardNavItem[]> = {
    admin: [
        {
            label: "Dashboard",
            href: "/dashboard",
            icon: "LayoutDashboard",
            description: "School-wide overview and statistics.",
        },
        {
            label: "Students",
            href: "/dashboard/students",
            icon: "GraduationCap",
            description: "Manage enrolled students and profiles.",
        },
        {
            label: "Teachers",
            href: "/dashboard/teachers",
            icon: "UserCheck",
            description: "Manage teacher accounts and profiles.",
        },
        {
            label: "Parents",
            href: "/dashboard/parents",
            icon: "Users",
            description: "Manage parent accounts and student links.",
        },
        {
            label: "Parent-Student Links",
            href: "/dashboard/parent-student-links",
            icon: "Link2",
            description: "Link parents and guardians to student profiles.",
        },
        {
            label: "Classes",
            href: "/dashboard/classes",
            icon: "School",
            description: "Configure academic classes and year groups.",
        },
        {
            label: "Sections",
            href: "/dashboard/sections",
            icon: "Layers",
            description: "Manage class sections and divisions.",
        },
        {
            label: "Subjects",
            href: "/dashboard/subjects",
            icon: "BookOpen",
            description: "Manage curriculum subjects and codes.",
        },
        {
            label: "Teacher Assignments",
            href: "/dashboard/teacher-assignments",
            icon: "ClipboardList",
            description: "Assign teachers to classes, sections, and subjects.",
        },
        {
            label: "Attendance",
            href: "/dashboard/attendance",
            icon: "ClipboardCheck",
            description: "Mark and review school-wide student attendance.",
        },
        {
            label: "Daily Diary",
            href: "/dashboard/daily-diary",
            icon: "BookText",
            description: "Create and manage daily classroom diary entries.",
        },
        {
            label: "Homework",
            href: "/dashboard/homework",
            icon: "FileEdit",
            description: "Create and manage student homework assignments.",
        },
        {
            label: "Exams",
            href: "/dashboard/exams",
            icon: "FileQuestion",
            description: "Schedule exams, enter marks, and publish results.",
        },
        {
            label: "Timetable",
            href: "/dashboard/timetable",
            icon: "CalendarClock",
            description: "Manage weekly class and teacher schedules.",
        },
        {
            label: "Activities",
            href: "/dashboard/activities",
            icon: "Sparkles",
            description: "Create, publish, and manage school events and activities.",
        },
        {
            label: "Notices",
            href: "/dashboard/notices",
            icon: "Megaphone",
            description: "Publish and manage school-wide notices and announcements.",
        },
        {
            label: "Reports",
            href: "/dashboard/reports",
            icon: "BarChart3",
            description: "View school-wide academic and attendance reports.",
        },
        {
            label: "Settings",
            href: "/dashboard/settings",
            icon: "Settings",
            description: "Configure system and school preferences.",
        },
    ],
    teacher: [
        {
            label: "Dashboard",
            href: "/dashboard",
            icon: "LayoutDashboard",
            description: "Your teaching overview and daily summary.",
        },
        {
            label: "My Classes",
            href: "/dashboard/my-classes",
            icon: "School",
            description: "View classes and sections assigned to you.",
        },
        {
            label: "Daily Diary",
            href: "/dashboard/daily-diary",
            icon: "BookText",
            description: "Post and review daily classroom diary entries.",
        },
        {
            label: "Attendance",
            href: "/dashboard/attendance",
            icon: "ClipboardCheck",
            description: "Mark and review student attendance.",
        },
        {
            label: "Homework",
            href: "/dashboard/homework",
            icon: "FileEdit",
            description: "Assign and review class homework.",
        },
        {
            label: "Exams",
            href: "/dashboard/exams",
            icon: "FileQuestion",
            description: "Enter and manage marks for assigned exams.",
        },
        {
            label: "Timetable",
            href: "/dashboard/timetable",
            icon: "CalendarClock",
            description: "View your weekly teaching schedule.",
        },
        {
            label: "Leave Applications",
            href: "/dashboard/leave-applications",
            icon: "CalendarOff",
            description: "Review student leave requests.",
        },
        {
            label: "Activities",
            href: "/dashboard/activities",
            icon: "Sparkles",
            description: "View published school events and class activities.",
        },
        {
            label: "Notices",
            href: "/dashboard/notices",
            icon: "Megaphone",
            description: "Read published notices and announcements.",
        },
    ],
    student: [
        {
            label: "Dashboard",
            href: "/dashboard",
            icon: "LayoutDashboard",
            description: "Your academic overview and upcoming tasks.",
        },
        {
            label: "My Diary",
            href: "/dashboard/my-diary",
            icon: "BookText",
            description: "Read daily diary updates from your teachers.",
        },
        {
            label: "My Attendance",
            href: "/dashboard/my-attendance",
            icon: "ClipboardCheck",
            description: "Check your attendance history and summary.",
        },
        {
            label: "Leave Applications",
            href: "/dashboard/leave-applications",
            icon: "CalendarOff",
            description: "Submit and track your leave applications.",
        },
        {
            label: "Homework",
            href: "/dashboard/homework",
            icon: "FileEdit",
            description: "View assigned homework and due dates.",
        },
        {
            label: "Study Planner",
            href: "/dashboard/study-planner",
            icon: "CalendarClock",
            description: "Organize your personal study schedule.",
        },
        {
            label: "Exams",
            href: "/dashboard/exams",
            icon: "FileQuestion",
            description: "View upcoming exam schedules.",
        },
        {
            label: "Results",
            href: "/dashboard/results",
            icon: "Award",
            description: "View your published exam results and grades.",
        },
        {
            label: "Timetable",
            href: "/dashboard/timetable",
            icon: "CalendarClock",
            description: "View your weekly class timetable.",
        },
        {
            label: "Activities",
            href: "/dashboard/activities",
            icon: "Sparkles",
            description: "Explore and register for school activities.",
        },
        {
            label: "Notices",
            href: "/dashboard/notices",
            icon: "Megaphone",
            description: "Read official notices and class announcements.",
        },
    ],
    parent: [
        {
            label: "Dashboard",
            href: "/dashboard",
            icon: "LayoutDashboard",
            description: "Overview of your linked children.",
        },
        {
            label: "My Children",
            href: "/dashboard/my-children",
            icon: "Users",
            description: "View profiles of your linked children.",
        },
        {
            label: "Attendance",
            href: "/dashboard/attendance",
            icon: "ClipboardCheck",
            description: "Monitor your children's attendance.",
        },
        {
            label: "Daily Diary",
            href: "/dashboard/daily-diary",
            icon: "BookText",
            description: "Read daily diary entries for your children's classes.",
        },
        {
            label: "Homework",
            href: "/dashboard/homework",
            icon: "FileEdit",
            description: "Track your children's homework assignments.",
        },
        {
            label: "Leave Applications",
            href: "/dashboard/leave-applications",
            icon: "CalendarOff",
            description: "Submit and track leave requests for your children.",
        },
        {
            label: "Results",
            href: "/dashboard/results",
            icon: "Award",
            description: "View your children's academic results.",
        },
        {
            label: "Timetable",
            href: "/dashboard/timetable",
            icon: "CalendarClock",
            description: "View your children's weekly class routines.",
        },
        {
            label: "Activities",
            href: "/dashboard/activities",
            icon: "Sparkles",
            description: "View published school events for your children.",
        },
        {
            label: "Notices",
            href: "/dashboard/notices",
            icon: "Megaphone",
            description: "Read published notices for parents and your children.",
        },
    ],
    activityCoordinator: [
        {
            label: "Dashboard",
            href: "/dashboard",
            icon: "LayoutDashboard",
            description: "Overview of school activities and participation.",
        },
        {
            label: "Activities",
            href: "/dashboard/activities",
            icon: "Sparkles",
            description: "Create and manage co-curricular activities.",
        },
        {
            label: "Notices",
            href: "/dashboard/notices",
            icon: "Megaphone",
            description: "Create and manage your notices and announcements.",
        },
        {
            label: "Participants",
            href: "/dashboard/participants",
            icon: "Users",
            description: "View and manage registered activity participants.",
        },
        {
            label: "Activity Attendance",
            href: "/dashboard/activity-attendance",
            icon: "ClipboardCheck",
            description: "Track attendance for scheduled activities.",
        },
    ],
};

/**
 * Checks if a user with `role` is permitted to access `pathname`
 * based on the role's navigation configuration.
 */
export const isRoleAllowedOnPath = (role: UserRole, pathname: string): boolean => {
    const items = ROLE_NAV_ITEMS[role];
    return items.some(
        (item) =>
            item.href === pathname ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`))
    );
};

/**
 * Finds the matching nav item metadata for a role and pathname.
 */
export const getNavItemForRolePath = (
    role: UserRole,
    pathname: string
): DashboardNavItem | null => {
    return ROLE_NAV_ITEMS[role].find((item) => item.href === pathname) ?? null;
};

/**
 * Checks whether a pathname exists in any role's dashboard navigation.
 */
export const isKnownDashboardPath = (pathname: string): boolean => {
    return Object.values(ROLE_NAV_ITEMS).some((items) =>
        items.some((item) => item.href === pathname)
    );
};
