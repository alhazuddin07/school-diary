
import type { Document } from "mongodb";
import { getDatabase } from "./database.js";
import { COLLECTIONS } from "./collections.js";

const objectId = { bsonType: "objectId" };
const string = { bsonType: "string" };
const number = { bsonType: "number" };
const boolean = { bsonType: "bool" };
const date = { bsonType: "date" };

const schemas: Record<string, Document> = {
    [COLLECTIONS.USERS]: {
        bsonType: "object",
        required: ["name", "email", "role"],
        properties: {
            name: string,
            email: string,
            role: {
                enum: [
                    "admin",
                    "teacher",
                    "student",
                    "parent",
                    "activityCoordinator",
                ],
            },
            image: string,
            isActive: boolean,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.STUDENTS]: {
        bsonType: "object",
        required: ["userId", "studentId", "classId", "sectionId", "rollNumber"],
        properties: {
            userId: objectId,
            studentId: string,
            classId: objectId,
            sectionId: objectId,
            rollNumber: number,
            dateOfBirth: date,
            gender: string,
            address: string,
            admissionDate: date,
            isActive: boolean,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.PARENTS]: {
        bsonType: "object",
        required: ["userId"],
        properties: {
            userId: objectId,
            phoneNumber: string,
            address: string,
            occupation: string,
            isActive: boolean,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.PARENT_STUDENTS]: {
        bsonType: "object",
        required: ["parentId", "studentId", "relationship"],
        properties: {
            parentId: objectId,
            studentId: objectId,
            relationship: {
                enum: ["father", "mother", "guardian", "other"],
            },
            isPrimary: boolean,
            isEmergencyContact: boolean,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.CLASSES]: {
        bsonType: "object",
        required: ["name", "academicYear"],
        properties: {
            name: string,
            academicYear: string,
            isActive: boolean,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.SECTIONS]: {
        bsonType: "object",
        required: ["classId", "name"],
        properties: {
            classId: objectId,
            name: string,
            isActive: boolean,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.SUBJECTS]: {
        bsonType: "object",
        required: ["name", "code"],
        properties: {
            name: string,
            normalizedName: string,
            code: string,
            normalizedCode: string,
            classIds: {
                bsonType: "array",
                items: objectId,
            },
            isActive: boolean,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.TEACHERS]: {
        bsonType: "object",
        required: ["userId", "employeeId"],
        properties: {
            userId: objectId,
            employeeId: string,
            normalizedEmployeeId: string,
            designation: string,
            qualification: string,
            phoneNumber: string,
            address: string,
            joiningDate: date,
            employmentStatus: {
                enum: ["full-time", "part-time", "contract"],
            },
            isActive: boolean,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.TEACHER_ASSIGNMENTS]: {
        bsonType: "object",
        required: ["teacherId", "classId", "sectionId", "subjectId"],
        properties: {
            teacherId: objectId,
            classId: objectId,
            sectionId: objectId,
            subjectId: objectId,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.DAILY_DIARIES]: {
        bsonType: "object",
        required: ["teacherId", "classId", "sectionId", "subjectId", "date", "title", "content"],
        properties: {
            teacherId: objectId,
            createdBy: objectId,
            classId: objectId,
            sectionId: objectId,
            subjectId: objectId,
            date,
            dateKey: string,
            title: string,
            content: string,
            classwork: string,
            homeworkInstructions: string,
            notes: string,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.ATTENDANCE]: {
        bsonType: "object",
        required: ["studentId", "classId", "sectionId", "markedBy", "date", "status"],
        properties: {
            studentId: objectId,
            classId: objectId,
            sectionId: objectId,
            markedBy: objectId,
            date,
            dateKey: string,
            status: {
                enum: ["present", "absent", "late", "excused"],
            },
            remarks: string,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.LEAVE_APPLICATIONS]: {
        bsonType: "object",
        required: ["studentId", "submittedBy", "startDate", "endDate", "reason", "status"],
        properties: {
            studentId: objectId,
            submittedBy: objectId,
            startDate: date,
            endDate: date,
            reason: string,
            status: {
                enum: ["pending", "approved", "rejected"],
            },
            reviewedBy: objectId,
            createdAt: date,
        },
    },

    [COLLECTIONS.HOMEWORK]: {
        bsonType: "object",
        required: ["teacherId", "classId", "sectionId", "subjectId", "title", "description", "dueDate"],
        properties: {
            teacherId: objectId,
            createdBy: objectId,
            classId: objectId,
            sectionId: objectId,
            subjectId: objectId,
            title: string,
            description: string,
            assignedDate: date,
            assignedDateKey: string,
            dueDate: date,
            dueDateKey: string,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.HOMEWORK_SUBMISSIONS]: {
        bsonType: "object",
        required: ["homeworkId", "studentId", "content"],
        properties: {
            homeworkId: objectId,
            studentId: objectId,
            content: string,
            fileUrl: string,
            submittedAt: date,
            createdAt: date,
            updatedAt: date,
            marks: number,
            maxMarks: number,
            feedback: string,
            evaluationStatus: {
                enum: ["pending", "evaluated", "returned"],
            },
            evaluatedBy: objectId,
            evaluatedAt: date,
            evaluationHistory: {
                bsonType: "array",
                items: {
                    bsonType: "object",
                    properties: {
                        action: {
                            enum: ["evaluated", "returned"],
                        },
                        marks: number,
                        maxMarks: number,
                        feedback: string,
                        evaluatedBy: objectId,
                        evaluatedAt: date,
                    },
                },
            },
        },
    },

    [COLLECTIONS.STUDY_PLANS]: {
        bsonType: "object",
        required: ["studentId", "title", "subjectId", "date", "startTime", "endTime", "status"],
        properties: {
            studentId: objectId,
            title: string,
            subjectId: objectId,
            date,
            startTime: string,
            endTime: string,
            status: {
                enum: ["pending", "completed"],
            },
        },
    },

    [COLLECTIONS.EXAMS]: {
        bsonType: "object",
        required: ["name", "classId", "academicYear", "startDate", "endDate"],
        properties: {
            name: string,
            examType: {
                enum: [
                    "unit_test",
                    "midterm",
                    "final",
                    "quiz",
                    "practical",
                    "other",
                ],
            },
            classId: objectId,
            sectionId: objectId,
            subjectIds: {
                bsonType: "array",
                items: objectId,
            },
            academicYear: string,
            startDate: date,
            endDate: date,
            examDateKey: string,
            totalMarks: number,
            passMarks: number,
            status: {
                enum: ["draft", "scheduled", "published"],
            },
            createdBy: objectId,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.RESULTS]: {
        bsonType: "object",
        required: ["examId", "studentId", "subjectId", "marksObtained", "totalMarks", "grade"],
        properties: {
            examId: objectId,
            studentId: objectId,
            subjectId: objectId,
            marksObtained: number,
            totalMarks: number,
            passMarks: number,
            percentage: number,
            grade: string,
            isPassed: boolean,
            feedback: string,
            enteredBy: objectId,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.ACTIVITIES]: {
        bsonType: "object",
        required: ["title", "description", "coordinatorId", "date", "location"],
        properties: {
            title: string,
            description: string,
            activityType: {
                enum: [
                    "academic",
                    "cultural",
                    "sports",
                    "competition",
                    "meeting",
                    "celebration",
                    "other",
                ],
            },
            coordinatorId: objectId,
            createdBy: objectId,
            date,
            eventDateKey: string,
            startTime: string,
            endTime: string,
            location: string,
            targetAudience: {
                enum: [
                    "all",
                    "students",
                    "teachers",
                    "parents",
                    "selected_classes",
                ],
            },
            classIds: {
                bsonType: "array",
                items: objectId,
            },
            status: {
                enum: ["draft", "published", "cancelled", "completed"],
            },
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.ACTIVITY_PARTICIPANTS]: {
        bsonType: "object",
        required: ["activityId", "studentId", "status"],
        properties: {
            activityId: objectId,
            studentId: objectId,
            status: {
                enum: ["registered", "cancelled", "attended", "absent"],
            },
            registeredAt: date,
            cancelledAt: date,
            attendanceMarkedBy: objectId,
            attendanceMarkedAt: date,
            createdAt: date,
            updatedAt: date,
            history: {
                bsonType: "array",
                items: {
                    bsonType: "object",
                    properties: {
                        action: string,
                        status: string,
                        actorId: objectId,
                        timestamp: date,
                    },
                },
            },
        },
    },

    [COLLECTIONS.NOTICES]: {
        bsonType: "object",
        required: [
            "title",
            "content",
            "category",
            "targetAudience",
            "status",
            "createdBy",
        ],
        properties: {
            title: string,
            content: string,
            category: {
                enum: [
                    "general",
                    "academic",
                    "exam",
                    "event",
                    "holiday",
                    "urgent",
                    "other",
                ],
            },
            targetAudience: {
                enum: [
                    "all",
                    "students",
                    "teachers",
                    "parents",
                    "selected_classes",
                ],
            },
            classIds: {
                bsonType: "array",
                items: objectId,
            },
            status: {
                enum: ["draft", "published", "archived"],
            },
            publishAt: date,
            publishAtKey: string,
            expiryDate: date,
            expiryDateKey: string,
            createdBy: objectId,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.TIMETABLES]: {
        bsonType: "object",
        required: [
            "classId",
            "sectionId",
            "subjectId",
            "teacherId",
            "dayOfWeek",
            "startTime",
            "endTime",
        ],
        properties: {
            classId: objectId,
            sectionId: objectId,
            subjectId: objectId,
            teacherId: objectId,
            dayOfWeek: {
                enum: [
                    "monday",
                    "tuesday",
                    "wednesday",
                    "thursday",
                    "friday",
                    "saturday",
                    "sunday",
                ],
            },
            startTime: string,
            endTime: string,
            room: string,
            createdBy: objectId,
            createdAt: date,
            updatedAt: date,
        },
    },

    [COLLECTIONS.NOTIFICATIONS]: {
        bsonType: "object",
        required: ["userId", "title", "message", "isRead", "createdAt"],
        properties: {
            userId: objectId,
            title: string,
            message: string,
            isRead: boolean,
            createdAt: date,
        },
    },

    [COLLECTIONS.SCHOOL_SETTINGS]: {
        bsonType: "object",
        required: ["key", "schoolInfo", "academic", "attendance", "system"],
        properties: {
            key: string,
            schoolInfo: { bsonType: "object" },
            academic: { bsonType: "object" },
            attendance: { bsonType: "object" },
            system: { bsonType: "object" },
            updatedBy: objectId,
            createdAt: date,
            updatedAt: date,
        },
    },
};

export const applyDatabaseSchemas = async (): Promise<void> => {
    const db = getDatabase();

    try {
        for (const [collectionName, schema] of Object.entries(schemas)) {
            const collectionExists = await db
                .listCollections({ name: collectionName })
                .hasNext();

            if (!collectionExists) {
                await db.createCollection(collectionName, {
                    validator: {
                        $jsonSchema: schema,
                    },
                    validationLevel: "strict",
                    validationAction: "error",
                });
            } else {
                await db.command({
                    collMod: collectionName,
                    validator: {
                        $jsonSchema: schema,
                    },
                    validationLevel: "strict",
                    validationAction: "error",
                });
            }
        }

        console.log("MongoDB collection schemas applied successfully.");
    } catch (error) {
        console.error("Failed to apply MongoDB collection schemas:", error);
        throw error;
    }
};
