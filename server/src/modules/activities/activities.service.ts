import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import type { AuthenticatedUser } from "../../types/auth.types.js";
import AppError from "../../utils/app-error.js";
import {
    ACTIVITY_STATUSES,
    ACTIVITY_TYPES,
    TARGET_AUDIENCES,
    type ActivityClassSummary,
    type ActivityFormOptions,
    type ActivityItem,
    type ActivityStatus,
    type ActivityTargetAudience,
    type ActivityType,
    type PaginatedActivitiesResult,
} from "./activities.types.js";
import type {
    CreateActivityInput,
    ListActivitiesQuery,
    UpdateActivityInput,
} from "./activities.validation.js";

const escapeRegex = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const toObjectId = (id: string, label: string = "ID"): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, 400);
    }
    return new ObjectId(id);
};

const toDateFromKey = (dateKey: string): Date => {
    return new Date(`${dateKey}T00:00:00.000Z`);
};

const toDateKey = (value: unknown): string => {
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
    }
    if (value instanceof Date) {
        return value.toISOString().slice(0, 10);
    }
    return new Date().toISOString().slice(0, 10);
};

const toIsoOrNull = (value: unknown): string | null => {
    if (value instanceof Date) return value.toISOString();
    if (typeof value === "string") return value;
    return null;
};

const normalizeActivityType = (val: unknown): ActivityType => {
    return typeof val === "string" &&
        (ACTIVITY_TYPES as readonly string[]).includes(val)
        ? (val as ActivityType)
        : "other";
};

const normalizeTargetAudience = (val: unknown): ActivityTargetAudience => {
    return typeof val === "string" &&
        (TARGET_AUDIENCES as readonly string[]).includes(val)
        ? (val as ActivityTargetAudience)
        : "all";
};

const normalizeActivityStatus = (val: unknown): ActivityStatus => {
    return typeof val === "string" &&
        (ACTIVITY_STATUSES as readonly string[]).includes(val)
        ? (val as ActivityStatus)
        : "published";
};

const validateAndDedupeClassIds = async (
    rawClassIds: string[]
): Promise<ObjectId[]> => {
    const uniqueIds = Array.from(new Set(rawClassIds)).map((id) =>
        toObjectId(id, "classId")
    );
    if (uniqueIds.length === 0) return [];

    const existingClasses = await getCollection(COLLECTIONS.CLASSES)
        .find({ _id: { $in: uniqueIds }, isActive: { $ne: false } })
        .project({ _id: 1 })
        .toArray();

    if (existingClasses.length !== uniqueIds.length) {
        throw new AppError(
            "One or more selected classes do not exist or are inactive.",
            400
        );
    }

    return uniqueIds;
};

const enrichActivities = async (docs: Document[]): Promise<ActivityItem[]> => {
    if (docs.length === 0) return [];

    const userIds: ObjectId[] = [];
    const classIds: ObjectId[] = [];
    const seenUsers = new Set<string>();
    const seenClasses = new Set<string>();

    for (const doc of docs) {
        const ownerId = doc.createdBy ?? doc.coordinatorId;
        if (ownerId instanceof ObjectId && !seenUsers.has(ownerId.toString())) {
            seenUsers.add(ownerId.toString());
            userIds.push(ownerId);
        }
        if (Array.isArray(doc.classIds)) {
            for (const cid of doc.classIds) {
                if (cid instanceof ObjectId && !seenClasses.has(cid.toString())) {
                    seenClasses.add(cid.toString());
                    classIds.push(cid);
                }
            }
        }
    }

    const [userDocs, classDocs] = await Promise.all([
        userIds.length > 0
            ? getCollection(COLLECTIONS.USERS)
                  .find({ _id: { $in: userIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : Promise.resolve([]),
        classIds.length > 0
            ? getCollection(COLLECTIONS.CLASSES)
                  .find(
                      { _id: { $in: classIds } },
                      { projection: { _id: 1, name: 1, academicYear: 1 } }
                  )
                  .toArray()
            : Promise.resolve([]),
    ]);

    const userMap = new Map(
        userDocs.map((u) => [u._id.toString(), String(u.name ?? "Coordinator")])
    );
    const classMap = new Map<string, ActivityClassSummary>(
        classDocs.map((c) => [
            c._id.toString(),
            {
                id: c._id.toString(),
                name: String(c.name ?? ""),
                academicYear: String(c.academicYear ?? ""),
            },
        ])
    );

    return docs.map((doc) => {
        const ownerId = doc.createdBy ?? doc.coordinatorId;
        const ownerIdStr = ownerId instanceof ObjectId ? ownerId.toString() : "";
        const docClassIds: string[] = Array.isArray(doc.classIds)
            ? doc.classIds
                  .filter((id): id is ObjectId => id instanceof ObjectId)
                  .map((id) => id.toString())
            : [];

        return {
            id: doc._id.toString(),
            title: String(doc.title ?? ""),
            description: String(doc.description ?? ""),
            activityType: normalizeActivityType(doc.activityType),
            eventDate: toIsoOrNull(doc.date) ?? new Date().toISOString(),
            eventDateKey: toDateKey(doc.eventDateKey ?? doc.date),
            startTime: String(doc.startTime ?? "09:00"),
            endTime: String(doc.endTime ?? "10:00"),
            venue: String(doc.location ?? ""),
            targetAudience: normalizeTargetAudience(doc.targetAudience),
            classIds: docClassIds,
            classes: docClassIds
                .map((cid) => classMap.get(cid))
                .filter((c): c is ActivityClassSummary => Boolean(c)),
            status: normalizeActivityStatus(doc.status),
            createdBy: ownerIdStr,
            createdByName: ownerIdStr ? userMap.get(ownerIdStr) ?? null : null,
            createdAt: toIsoOrNull(doc.createdAt),
            updatedAt: toIsoOrNull(doc.updatedAt),
        };
    });
};

const getAudienceFilterForViewer = async (
    user: AuthenticatedUser
): Promise<{ filter: Filter<Document>; empty: boolean }> => {
    const userObjectId = toObjectId(user.id, "userId");

    if (user.role === "admin") {
        return { filter: {}, empty: false };
    }

    if (user.role === "activityCoordinator") {
        return {
            filter: {
                $or: [
                    { coordinatorId: userObjectId },
                    { createdBy: userObjectId },
                ],
            },
            empty: false,
        };
    }

    if (user.role === "teacher") {
        const teacherProfile = await getCollection(COLLECTIONS.TEACHERS).findOne(
            { userId: userObjectId },
            { projection: { _id: 1, isActive: 1 } }
        );

        let assignedClassIds: ObjectId[] = [];
        if (teacherProfile && teacherProfile.isActive !== false) {
            const assignments = await getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
                .find({ teacherId: teacherProfile._id })
                .project({ classId: 1 })
                .toArray();
            const seen = new Set<string>();
            for (const a of assignments) {
                if (a.classId instanceof ObjectId && !seen.has(a.classId.toString())) {
                    seen.add(a.classId.toString());
                    assignedClassIds.push(a.classId);
                }
            }
        }

        const audienceOr: Filter<Document>[] = [
            { targetAudience: "all" },
            { targetAudience: "teachers" },
        ];
        if (assignedClassIds.length > 0) {
            audienceOr.push({
                targetAudience: "selected_classes",
                classIds: { $in: assignedClassIds },
            });
        }

        return {
            filter: {
                status: "published",
                $or: audienceOr,
            },
            empty: false,
        };
    }

    if (user.role === "student") {
        const student = await getCollection(COLLECTIONS.STUDENTS).findOne(
            { userId: userObjectId },
            { projection: { _id: 1, classId: 1, isActive: 1 } }
        );

        if (!student || student.isActive === false) {
            return { filter: {}, empty: true };
        }

        const audienceOr: Filter<Document>[] = [
            { targetAudience: "all" },
            { targetAudience: "students" },
        ];
        if (student.classId instanceof ObjectId) {
            audienceOr.push({
                targetAudience: "selected_classes",
                classIds: student.classId,
            });
        }

        return {
            filter: {
                status: "published",
                $or: audienceOr,
            },
            empty: false,
        };
    }

    if (user.role === "parent") {
        const parent = await getCollection(COLLECTIONS.PARENTS).findOne(
            { userId: userObjectId },
            { projection: { _id: 1, isActive: 1 } }
        );
        if (!parent || parent.isActive === false) {
            return { filter: {}, empty: true };
        }

        const links = await getCollection(COLLECTIONS.PARENT_STUDENTS)
            .find({ parentId: parent._id })
            .project({ studentId: 1 })
            .toArray();
        const studentIds = links
            .map((l) => l.studentId)
            .filter((id): id is ObjectId => id instanceof ObjectId);

        let childClassIds: ObjectId[] = [];
        if (studentIds.length > 0) {
            const activeStudents = await getCollection(COLLECTIONS.STUDENTS)
                .find({ _id: { $in: studentIds }, isActive: { $ne: false } })
                .project({ classId: 1 })
                .toArray();
            const seen = new Set<string>();
            for (const s of activeStudents) {
                if (s.classId instanceof ObjectId && !seen.has(s.classId.toString())) {
                    seen.add(s.classId.toString());
                    childClassIds.push(s.classId);
                }
            }
        }

        const audienceOr: Filter<Document>[] = [
            { targetAudience: "all" },
            { targetAudience: "parents" },
        ];
        if (childClassIds.length > 0) {
            audienceOr.push({
                targetAudience: "selected_classes",
                classIds: { $in: childClassIds },
            });
        }

        return {
            filter: {
                status: "published",
                $or: audienceOr,
            },
            empty: false,
        };
    }

    return { filter: {}, empty: true };
};

const verifyActivityOwnership = async (
    user: AuthenticatedUser,
    activityId: string
): Promise<Document> => {
    const activityObjectId = toObjectId(activityId, "activity ID");
    const doc = await getCollection(COLLECTIONS.ACTIVITIES).findOne({
        _id: activityObjectId,
    });

    if (!doc) {
        throw new AppError("Activity not found.", 404);
    }

    if (user.role === "activityCoordinator") {
        const userObjectId = toObjectId(user.id, "userId");
        const ownerId = doc.createdBy ?? doc.coordinatorId;
        if (!(ownerId instanceof ObjectId) || !ownerId.equals(userObjectId)) {
            throw new AppError(
                "You can only manage activities that you created.",
                403
            );
        }
    }

    return doc;
};

export const getActivityFormOptions = async (): Promise<ActivityFormOptions> => {
    const classDocs = await getCollection(COLLECTIONS.CLASSES)
        .find({ isActive: { $ne: false } })
        .sort({ academicYear: -1, name: 1 })
        .toArray();

    return {
        classes: classDocs.map((c) => ({
            id: c._id.toString(),
            name: String(c.name ?? ""),
            academicYear: String(c.academicYear ?? ""),
        })),
    };
};

export const createActivity = async (
    user: AuthenticatedUser,
    input: CreateActivityInput
): Promise<ActivityItem> => {
    const userObjectId = toObjectId(user.id, "userId");
    const classObjectIds =
        input.targetAudience === "selected_classes"
            ? await validateAndDedupeClassIds(input.classIds)
            : [];

    const activitiesCol = getCollection(COLLECTIONS.ACTIVITIES);

    // Prevent duplicate activity with same title + date + startTime by same creator
    const duplicate = await activitiesCol.findOne({
        coordinatorId: userObjectId,
        eventDateKey: input.eventDate,
        startTime: input.startTime,
        title: { $regex: new RegExp(`^${escapeRegex(input.title)}$`, "i") },
    });

    if (duplicate) {
        throw new AppError(
            "An activity with the same title, date, and start time already exists.",
            409
        );
    }

    const now = new Date();
    const result = await activitiesCol.insertOne({
        title: input.title,
        description: input.description,
        activityType: input.activityType,
        coordinatorId: userObjectId,
        createdBy: userObjectId,
        date: toDateFromKey(input.eventDate),
        eventDateKey: input.eventDate,
        startTime: input.startTime,
        endTime: input.endTime,
        location: input.venue,
        targetAudience: input.targetAudience,
        classIds: classObjectIds,
        status: input.status,
        createdAt: now,
        updatedAt: now,
    });

    const created = await activitiesCol.findOne({ _id: result.insertedId });
    const [enriched] = await enrichActivities(created ? [created] : []);
    return enriched;
};

export const listActivities = async (
    user: AuthenticatedUser,
    query: ListActivitiesQuery
): Promise<PaginatedActivitiesResult> => {
    const { filter: baseFilter, empty } = await getAudienceFilterForViewer(user);

    if (empty) {
        return {
            activities: [],
            pagination: {
                page: query.page,
                limit: query.limit,
                total: 0,
                totalPages: 0,
            },
        };
    }

    const conditions: Filter<Document>[] = [];
    if (Object.keys(baseFilter).length > 0) {
        conditions.push(baseFilter);
    }

    if (query.activityType !== "all") {
        conditions.push({ activityType: query.activityType });
    }

    if (query.status !== "all") {
        if (
            user.role !== "admin" &&
            user.role !== "activityCoordinator" &&
            query.status !== "published"
        ) {
            return {
                activities: [],
                pagination: {
                    page: query.page,
                    limit: query.limit,
                    total: 0,
                    totalPages: 0,
                },
            };
        }
        conditions.push({ status: query.status });
    }

    if (query.targetAudience !== "all") {
        conditions.push({ targetAudience: query.targetAudience });
    }

    if (query.startDate || query.endDate) {
        const dateFilter: Record<string, Date> = {};
        if (query.startDate) dateFilter.$gte = toDateFromKey(query.startDate);
        if (query.endDate) {
            const end = toDateFromKey(query.endDate);
            end.setUTCHours(23, 59, 59, 999);
            dateFilter.$lte = end;
        }
        conditions.push({ date: dateFilter });
    }

    if (query.search) {
        const regex = new RegExp(escapeRegex(query.search), "i");
        conditions.push({
            $or: [{ title: regex }, { description: regex }, { location: regex }],
        });
    }

    const finalFilter: Filter<Document> =
        conditions.length > 0 ? { $and: conditions } : {};

    const sortFieldMap: Record<string, string> = {
        eventDate: "date",
        createdAt: "createdAt",
        title: "title",
    };
    const sortField = sortFieldMap[query.sortBy] ?? "date";
    const sortDir = query.sortOrder === "desc" ? -1 : 1;

    const activitiesCol = getCollection(COLLECTIONS.ACTIVITIES);
    const total = await activitiesCol.countDocuments(finalFilter);
    const totalPages = Math.ceil(total / query.limit);
    const skip = (query.page - 1) * query.limit;

    const docs = await activitiesCol
        .find(finalFilter)
        .sort({ [sortField]: sortDir, _id: sortDir })
        .skip(skip)
        .limit(query.limit)
        .toArray();

    const activities = await enrichActivities(docs);

    return {
        activities,
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const getActivityByIdForUser = async (
    user: AuthenticatedUser,
    activityId: string
): Promise<ActivityItem> => {
    const activityObjectId = toObjectId(activityId, "activity ID");
    const { filter: baseFilter, empty } = await getAudienceFilterForViewer(user);

    if (empty) {
        throw new AppError("Activity not found or access denied.", 403);
    }

    const existing = await getCollection(COLLECTIONS.ACTIVITIES).findOne({
        _id: activityObjectId,
    });
    if (!existing) {
        throw new AppError("Activity not found.", 404);
    }

    const authorizedDoc = await getCollection(COLLECTIONS.ACTIVITIES).findOne({
        $and: [{ _id: activityObjectId }, baseFilter],
    });

    if (!authorizedDoc) {
        throw new AppError(
            "You do not have permission to view this activity.",
            403
        );
    }

    const [enriched] = await enrichActivities([authorizedDoc]);
    return enriched;
};

export const updateActivity = async (
    user: AuthenticatedUser,
    activityId: string,
    input: UpdateActivityInput
): Promise<ActivityItem> => {
    const existing = await verifyActivityOwnership(user, activityId);

    const nextStartTime = input.startTime ?? String(existing.startTime ?? "09:00");
    const nextEndTime = input.endTime ?? String(existing.endTime ?? "10:00");
    if (nextEndTime <= nextStartTime) {
        throw new AppError("End time must be later than start time.", 400);
    }

    const nextAudience =
        input.targetAudience ?? normalizeTargetAudience(existing.targetAudience);

    let nextClassIds: ObjectId[] | undefined;
    if (nextAudience === "selected_classes") {
        if (input.classIds !== undefined) {
            nextClassIds = await validateAndDedupeClassIds(input.classIds);
        } else {
            const existingIds = Array.isArray(existing.classIds)
                ? existing.classIds
                : [];
            if (existingIds.length === 0) {
                throw new AppError(
                    "Please select at least one class when target audience is Selected Classes.",
                    400
                );
            }
        }
        if (nextClassIds && nextClassIds.length === 0) {
            throw new AppError(
                "Please select at least one class when target audience is Selected Classes.",
                400
            );
        }
    } else if (input.targetAudience !== undefined || input.classIds !== undefined) {
        nextClassIds = [];
    }

    const updateFields: Record<string, unknown> = {
        updatedAt: new Date(),
    };

    if (input.title !== undefined) updateFields.title = input.title;
    if (input.description !== undefined) updateFields.description = input.description;
    if (input.activityType !== undefined) updateFields.activityType = input.activityType;
    if (input.eventDate !== undefined) {
        updateFields.date = toDateFromKey(input.eventDate);
        updateFields.eventDateKey = input.eventDate;
    }
    if (input.startTime !== undefined) updateFields.startTime = input.startTime;
    if (input.endTime !== undefined) updateFields.endTime = input.endTime;
    if (input.venue !== undefined) updateFields.location = input.venue;
    if (input.targetAudience !== undefined) {
        updateFields.targetAudience = input.targetAudience;
    }
    if (nextClassIds !== undefined) updateFields.classIds = nextClassIds;
    if (input.status !== undefined) updateFields.status = input.status;

    const activityObjectId = toObjectId(activityId, "activity ID");
    await getCollection(COLLECTIONS.ACTIVITIES).updateOne(
        { _id: activityObjectId },
        { $set: updateFields }
    );

    const updated = await getCollection(COLLECTIONS.ACTIVITIES).findOne({
        _id: activityObjectId,
    });
    const [enriched] = await enrichActivities(updated ? [updated] : []);
    return enriched;
};

export const publishActivity = async (
    user: AuthenticatedUser,
    activityId: string
): Promise<ActivityItem> => {
    const existing = await verifyActivityOwnership(user, activityId);

    if (existing.status === "cancelled") {
        throw new AppError(
            "Cancelled activities cannot be published directly.",
            400
        );
    }

    const activityObjectId = toObjectId(activityId, "activity ID");
    await getCollection(COLLECTIONS.ACTIVITIES).updateOne(
        { _id: activityObjectId },
        { $set: { status: "published", updatedAt: new Date() } }
    );

    const updated = await getCollection(COLLECTIONS.ACTIVITIES).findOne({
        _id: activityObjectId,
    });
    const [enriched] = await enrichActivities(updated ? [updated] : []);
    return enriched;
};

export const cancelActivity = async (
    user: AuthenticatedUser,
    activityId: string
): Promise<ActivityItem> => {
    const existing = await verifyActivityOwnership(user, activityId);

    if (existing.status === "completed") {
        throw new AppError("Completed activities cannot be cancelled.", 400);
    }

    const activityObjectId = toObjectId(activityId, "activity ID");
    await getCollection(COLLECTIONS.ACTIVITIES).updateOne(
        { _id: activityObjectId },
        { $set: { status: "cancelled", updatedAt: new Date() } }
    );

    const updated = await getCollection(COLLECTIONS.ACTIVITIES).findOne({
        _id: activityObjectId,
    });
    const [enriched] = await enrichActivities(updated ? [updated] : []);
    return enriched;
};

export const deleteActivity = async (
    user: AuthenticatedUser,
    activityId: string
): Promise<void> => {
    await verifyActivityOwnership(user, activityId);

    const activityObjectId = toObjectId(activityId, "activity ID");
    await Promise.all([
        getCollection(COLLECTIONS.ACTIVITIES).deleteOne({
            _id: activityObjectId,
        }),
        getCollection(COLLECTIONS.ACTIVITY_PARTICIPANTS).deleteMany({
            activityId: activityObjectId,
        }),
    ]);
};
