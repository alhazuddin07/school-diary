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

export interface PaginatedTeachersResponse {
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

export interface CreateTeacherPayload {
    userId: string;
    employeeId: string;
    designation?: string;
    qualification?: string;
    phoneNumber?: string;
    address?: string;
    joiningDate?: string;
    employmentStatus: EmploymentStatus;
}

export interface UpdateTeacherPayload {
    employeeId?: string;
    designation?: string;
    qualification?: string;
    phoneNumber?: string;
    address?: string;
    joiningDate?: string;
    employmentStatus?: EmploymentStatus;
}

export interface ListTeachersParams {
    search?: string;
    status?: "all" | "active" | "inactive";
    employmentStatus?: "all" | EmploymentStatus;
    page?: number;
    limit?: number;
    sortBy?: "name" | "employeeId" | "joiningDate" | "createdAt";
    sortOrder?: "asc" | "desc";
}

export interface TeacherAssignmentItem {
    id: string;
    teacherId: string;
    teacherName: string | null;
    teacherEmployeeId: string | null;
    teacherIsActive: boolean;
    classId: string;
    className: string | null;
    academicYear: string | null;
    classIsActive: boolean;
    sectionId: string;
    sectionName: string | null;
    sectionIsActive: boolean;
    subjectId: string;
    subjectName: string | null;
    subjectCode: string | null;
    subjectIsActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface PaginatedTeacherAssignmentsResponse {
    assignments: TeacherAssignmentItem[];
    pagination: TeacherPaginationMeta;
}

export interface AssignmentTeacherOption {
    id: string;
    name: string;
    employeeId: string;
    isActive: boolean;
}

export interface AssignmentClassOption {
    id: string;
    name: string;
    academicYear: string;
    isActive: boolean;
}

export interface AssignmentSectionOption {
    id: string;
    classId: string;
    name: string;
    isActive: boolean;
}

export interface AssignmentSubjectOption {
    id: string;
    name: string;
    code: string;
    isActive: boolean;
}

export interface TeacherAssignmentFormOptions {
    teachers: AssignmentTeacherOption[];
    classes: AssignmentClassOption[];
    sections: AssignmentSectionOption[];
    subjects: AssignmentSubjectOption[];
}

export interface CreateTeacherAssignmentPayload {
    teacherId: string;
    classId: string;
    sectionId: string;
    subjectId: string;
}

export interface UpdateTeacherAssignmentPayload {
    teacherId?: string;
    classId?: string;
    sectionId?: string;
    subjectId?: string;
}

export interface ListTeacherAssignmentsParams {
    search?: string;
    teacherId?: string;
    classId?: string;
    sectionId?: string;
    subjectId?: string;
    page?: number;
    limit?: number;
    sortBy?: "createdAt" | "teacherName" | "className" | "subjectName";
    sortOrder?: "asc" | "desc";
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
