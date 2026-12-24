export type EmploymentStatus = "full-time" | "part-time" | "contract";

export interface TeacherAssignmentSummary {
    id: string;
    classId: string;
    className: string | null;
    academicYear: string | null;
    sectionId: string;
    sectionName: string | null;
    subjectId: string;
    subjectName: string | null;
    subjectCode: string | null;
}

export interface TeacherItem {
    id: string;
    userId: string;
    name: string;
    email: string;
    employeeId: string;
    designation: string | null;
    qualification: string | null;
    phoneNumber: string | null;
    address: string | null;
    joiningDate: string | null;
    employmentStatus: EmploymentStatus;
    isActive: boolean;
    assignmentCount: number;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface TeacherDetailItem extends TeacherItem {
    assignments: TeacherAssignmentSummary[];
}

export interface TeacherPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedTeachersResult {
    teachers: TeacherItem[];
    pagination: TeacherPaginationMeta;
}

export interface TeacherUserOption {
    id: string;
    name: string;
    email: string;
    hasProfile: boolean;
}

export interface TeacherFormOptions {
    teacherUsers: TeacherUserOption[];
}
