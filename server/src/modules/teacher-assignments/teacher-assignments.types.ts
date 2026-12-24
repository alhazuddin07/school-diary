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

export interface AssignmentPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedTeacherAssignmentsResult {
    assignments: TeacherAssignmentItem[];
    pagination: AssignmentPaginationMeta;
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
