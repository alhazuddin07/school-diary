
import { Router } from "express";

import activitiesRouter from "../modules/activities/activities.route.js";
import attendanceRouter from "../modules/attendance/attendance.route.js";
import classesRouter from "../modules/classes/classes.route.js";
import dailyDiariesRouter from "../modules/daily-diaries/daily-diaries.route.js";
import dashboardRouter from "../modules/dashboard/dashboard.route.js";
import examsRouter from "../modules/exams/exams.route.js";
import homeworkRouter from "../modules/homework/homework.route.js";
import leavesRouter from "../modules/leaves/leaves.route.js";
import noticesRouter from "../modules/notices/notices.route.js";
import parentStudentLinksRouter from "../modules/parent-student-links/parent-student-links.route.js";
import parentsRouter from "../modules/parents/parents.route.js";
import reportsRouter from "../modules/reports/reports.route.js";
import sectionsRouter from "../modules/sections/sections.route.js";
import settingsRouter from "../modules/settings/settings.route.js";
import studentsRouter from "../modules/students/students.route.js";
import studyPlansRouter from "../modules/study-plans/study-plans.route.js";
import subjectsRouter from "../modules/subjects/subjects.route.js";
import teacherAssignmentsRouter from "../modules/teacher-assignments/teacher-assignments.route.js";
import teachersRouter from "../modules/teachers/teachers.route.js";
import timetableRouter from "../modules/timetable/timetable.route.js";
import healthRouter from "./health.route.js";

const router = Router();

// API version 1
const v1Router = Router();

// Health check
v1Router.use(healthRouter);

// Role-based dashboard
v1Router.use("/dashboard", dashboardRouter);

// Student management (admin)
v1Router.use("/students", studentsRouter);

// Class & Section management (admin)
v1Router.use("/classes", classesRouter);
v1Router.use("/sections", sectionsRouter);

// Subject management (admin)
v1Router.use("/subjects", subjectsRouter);

// Teacher & Assignment management (admin)
v1Router.use("/teachers", teachersRouter);
v1Router.use("/teacher-assignments", teacherAssignmentsRouter);

// Parent & Parent-Student Link management (admin)
v1Router.use("/parents", parentsRouter);
v1Router.use("/parent-student-links", parentStudentLinksRouter);

// Attendance management
v1Router.use("/attendance", attendanceRouter);

// Daily Diary management
v1Router.use("/daily-diaries", dailyDiariesRouter);

// Homework management
v1Router.use("/homework", homeworkRouter);

// Leave Applications management
v1Router.use("/leave-applications", leavesRouter);

// School Events & Activities management
v1Router.use("/activities", activitiesRouter);

// Notices & Announcements management
v1Router.use("/notices", noticesRouter);

// Exams & Results management
v1Router.use("/exams", examsRouter);

// Timetable management
v1Router.use("/timetable", timetableRouter);

// Student Study Planner
v1Router.use("/study-plans", studyPlansRouter);

// Admin Reports
v1Router.use("/reports", reportsRouter);

// Admin Settings
v1Router.use("/settings", settingsRouter);

// Mount versioned routes
router.use("/v1", v1Router);

export default router;
