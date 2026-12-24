export interface DailyDiaryItem {
    id: string;
    teacherId: string;
    teacherName: string | null;
    teacherEmployeeId: string | null;
    createdBy: string | null;
    classId: string;
    className: string | null;
    sectionId: string;
    sectionName: string | null;
    subjectId: string;
    subjectName: string | null;
    subjectCode: string | null;
    date: string;
    dateKey: string;
    title: string;
    content: string;
    classwork: string | null;
    homeworkInstructions: string | null;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface DailyDiaryPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedDailyDiariesResponse {
    entries: DailyDiaryItem[];
    pagination: DailyDiaryPaginationMeta;
}

export interface DiaryClassOption {
    id: string;
    name: string;
    academicYear: string;
}

export interface DiarySectionOption {
    id: string;
    classId: string;
    name: string;
}

export interface DiarySubjectOption {
    id: string;
    name: string;
    code: string;
}

export interface DiaryTeacherOption {
    id: string;
    name: string;
    employeeId: string;
}

export interface DiaryAssignmentCombo {
    teacherId: string;
    classId: string;
    sectionId: string;
    subjectId: string;
}

export interface DiaryChildOption {
    studentId: string;
    studentCode: string;
    name: string;
    classId: string;
    sectionId: string;
    className: string | null;
    sectionName: string | null;
}

export interface DailyDiaryFormOptions {
    classes: DiaryClassOption[];
    sections: DiarySectionOption[];
    subjects: DiarySubjectOption[];
    teachers: DiaryTeacherOption[];
    assignments: DiaryAssignmentCombo[];
    children: DiaryChildOption[];
}

export interface CreateDailyDiaryPayload {
    teacherId?: string;
    classId: string;
    sectionId: string;
    subjectId: string;
    date: string;
    title: string;
    content: string;
    classwork: string;
    homeworkInstructions?: string;
    notes?: string;
}

export interface UpdateDailyDiaryPayload {
    classId?: string;
    sectionId?: string;
    subjectId?: string;
    date?: string;
    title?: string;
    content?: string;
    classwork?: string;
    homeworkInstructions?: string;
    notes?: string;
}

export interface ListDailyDiariesParams {
    search?: string;
    classId?: string;
    sectionId?: string;
    subjectId?: string;
    teacherId?: string;
    studentId?: string;
    date?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
    sortBy?: "date" | "title" | "createdAt";
    sortOrder?: "asc" | "desc";
}
