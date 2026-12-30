export interface ReportClassOption {
    id: string;
    name: string;
    academicYear: string;
}

export interface ReportSectionOption {
    id: string;
    classId: string;
    name: string;
}

export interface ReportExamOption {
    id: string;
    name: string;
    classId: string;
    sectionId: string | null;
    academicYear: string;
    status: string;
}

export interface ReportFormOptions {
    classes: ReportClassOption[];
    sections: ReportSectionOption[];
    exams: ReportExamOption[];
}

export interface AttendanceReportStudentRow {
    studentId: string;
    studentCode: string;
    studentName: string;
    rollNumber: number;
    className: string | null;
    sectionName: string | null;
    present: number;
    absent: number;
    late: number;
    excused: number;
    total: number;
    attendancePercentage: number;
}

export interface AttendanceReportResult {
    summary: {
        totalStudents: number;
        totalRecords: number;
        present: number;
        absent: number;
        late: number;
        excused: number;
        attendancePercentage: number;
    };
    students: AttendanceReportStudentRow[];
}

export interface AcademicExamBreakdownRow {
    examId: string;
    examName: string;
    className: string | null;
    totalStudents: number;
    totalEntries: number;
    passed: number;
    failed: number;
    averagePercentage: number;
    passPercentage: number;
}

export interface AcademicStudentResultRow {
    id: string;
    examId: string;
    examName: string;
    studentId: string;
    studentCode: string;
    studentName: string;
    rollNumber: number;
    className: string | null;
    sectionName: string | null;
    subjectName: string;
    marksObtained: number;
    totalMarks: number;
    percentage: number;
    grade: string;
    isPassed: boolean;
}

export interface AcademicPerformanceReportResult {
    summary: {
        totalStudents: number;
        totalEntries: number;
        passed: number;
        failed: number;
        averageMarks: number;
        averagePercentage: number;
        passPercentage: number;
    };
    examBreakdown: AcademicExamBreakdownRow[];
    results: AcademicStudentResultRow[];
}

export interface StudentDistributionRow {
    classId: string;
    className: string;
    academicYear: string;
    sectionId: string;
    sectionName: string;
    count: number;
}

export interface GenderDistributionRow {
    gender: string;
    count: number;
}

export interface StudentOverviewReportResult {
    totalActiveStudents: number;
    totalInactiveStudents: number;
    classSectionDistribution: StudentDistributionRow[];
    genderDistribution: GenderDistributionRow[];
}
