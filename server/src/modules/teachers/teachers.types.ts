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

export interface MyClassAssignmentItem {
    id: string;
    classId: string;
    className: string;
    academicYear: string | null;
    sectionId: string;
    sectionName: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
}

export interface MyClassStudentItem {
    id: string;
    studentId: string;
    name: string;
    rollNumber: number;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
}

export interface TeacherMyClassesResult {
    hasProfile: boolean;
    isActive: boolean;
    assignments: MyClassAssignmentItem[];
    students: MyClassStudentItem[];
}
