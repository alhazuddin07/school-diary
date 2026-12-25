import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import type { AuthenticatedUser } from "../../types/auth.types.js";
import AppError from "../../utils/app-error.js";
import { getDhakaDateKey } from "../../utils/date-utils.js";
import {
    NOTICE_AUDIENCES,
    NOTICE_CATEGORIES,
    NOTICE_STATUSES,
    type NoticeAudience,
    type NoticeCategory,
    type NoticeClassSummary,
    type NoticeFormOptions,
    type NoticeItem,
    type NoticeStatus,
    type PaginatedNoticesResult,
} from "./notices.types.js";
import type {
    CreateNoticeInput,
    ListNoticesQuery,
    UpdateNoticeInput,
} from "./notices.validation.js";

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

const toDateKey = (value: unknown): string | null => {
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
    }
    if (value instanceof Date) {
        return value.toISOString().slice(0, 10);
    }
    return null;
};

const toIsoOrNull = (value: unknown): string | null => {
    if (value instanceof Date) return value.toISOString();
    if (typeof value === "string") return value;
    return null;
};

const getTodayKey = (): string => getDhakaDateKey();

const normalizeCategory = (val: unknown): NoticeCategory => {
    return typeof val === "string" &&
        (NOTICE_CATEGORIES as readonly string[]).includes(val)
        ? (val as NoticeCategory)
        : "general";
};

const normalizeAudience = (val: unknown): NoticeAudience => {
    return typeof val === "string" &&
        (NOTICE_AUDIENCES as readonly string[]).includes(val)
        ? (val as NoticeAudience)
        : "all";
};

const normalizeStatus = (val: unknown): NoticeStatus => {
    return typeof val === "string" &&
        (NOTICE_STATUSES as readonly string[]).includes(val)
        ? (val as NoticeStatus)
        : "draft";
};

const validateAndDedupeClassIds = async (
    rawClassIds: string[]
): Promise<ObjectId[]> => {
    const uniqueIds = Array.from(new Set(rawClassIds)).map((id) =>
        toObjectId(id, "classId")
    );
    if (uniqueIds.length === 0) return [];

    const existing = await getCollection(COLLECTIONS.CLASSES)
        .find({ _id: { $in: uniqueIds }, isActive: { $ne: false } })
        .project({ _id: 1 })
        .toArray();

    if (existing.length !== uniqueIds.length) {
        throw new AppError(
            "One or more selected classes do not exist or are inactive.",
            400
        );
    }

    return uniqueIds;
};

const enrichNotices = async (docs: Document[]): Promise<NoticeItem[]> => {
    if (docs.length === 0) return [];

    const userIds: ObjectId[] = [];
    const classIds: ObjectId[] = [];
    const seenUsers = new Set<string>();
    const seenClasses = new Set<string>();

    for (const doc of docs) {
        if (
            doc.createdBy instanceof ObjectId &&
            !seenUsers.has(doc.createdBy.toString())
        ) {
            seenUsers.add(doc.createdBy.toString());
            userIds.push(doc.createdBy);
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
        userDocs.map((u) => [u._id.toString(), String(u.name ?? "Staff")])
    );
    const classMap = new Map<string, NoticeClassSummary>(
        classDocs.map((c) => [
            c._id.toString(),
            {
                id: c._id.toString(),
                name: String(c.name ?? ""),
                academicYear: String(c.academicYear ?? ""),
            },
        ])
    );

    const todayKey = getTodayKey();

    return docs.map((doc) => {
        const docClassIds: string[] = Array.isArray(doc.classIds)
            ? doc.classIds
                  .filter((id): id is ObjectId => id instanceof ObjectId)
                  .map((id) => id.toString())
            : [];
        const publishAtKey = toDateKey(doc.publishAtKey ?? doc.publishAt);
        const expiryDateKey = toDateKey(doc.expiryDateKey ?? doc.expiryDate);
        const createdByStr =
            doc.createdBy instanceof ObjectId ? doc.createdBy.toString() : "";

        return {
            id: doc._id.toString(),
            title: String(doc.title ?? ""),
            content: String(doc.content ?? ""),
            category: normalizeCategory(doc.category),
            targetAudience: normalizeAudience(doc.targetAudience),
            classIds: docClassIds,
            classes: docClassIds
                .map((cid) => classMap.get(cid))
                .filter((c): c is NoticeClassSummary => Boolean(c)),
            status: normalizeStatus(doc.status),
            publishAt: toIsoOrNull(doc.publishAt),
            publishAtKey,
            expiryDate: toIsoOrNull(doc.expiryDate),
            expiryDateKey,
            isExpired: Boolean(expiryDateKey && expiryDateKey < todayKey),
            createdBy: createdByStr,
            createdByName: createdByStr ? userMap.get(createdByStr) ?? null : null,
            createdAt: toIsoOrNull(doc.createdAt),
            updatedAt: toIsoOrNull(doc.updatedAt),
        };
    });
};

const getNoticeViewerFilter = async (
    user: AuthenticatedUser
): Promise<{ filter: Filter<Document>; empty: boolean }> => {
    const userObjectId = toObjectId(user.id, "userId");

    if (user.role === "admin") {
        return { filter: {}, empty: false };
    }

    if (user.role === "activityCoordinator") {
        return {
            filter: { createdBy: userObjectId },
            empty: false,
        };
    }

    const startOfToday = toDateFromKey(getTodayKey());
    const endOfToday = toDateFromKey(getTodayKey());
    endOfToday.setUTCHours(23, 59, 59, 999);

    const visibilityClauses: Filter<Document>[] = [
        { status: "published" },
        {
            $or: [
                { publishAt: { $exists: false } },
                { publishAt: null },
                { publishAt: { $lte: endOfToday } },
            ],
        },
        {
            $or: [
                { expiryDate: { $exists: false } },
                { expiryDate: null },
                { expiryDate: { $gte: startOfToday } },
            ],
        },
    ];

    if (user.role === "teacher") {
        const teacherProfile = await getCollection(COLLECTIONS.TEACHERS).findOne(
            { userId: userObjectId },
            { projection: { _id: 1, isActive: 1 } }
        );
        const assignedClassIds: ObjectId[] = [];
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
            filter: { $and: [...visibilityClauses, { $or: audienceOr }] },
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
            filter: { $and: [...visibilityClauses, { $or: audienceOr }] },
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

        const childClassIds: ObjectId[] = [];
        if (studentIds.length > 0) {
            const activeChildren = await getCollection(COLLECTIONS.STUDENTS)
                .find({ _id: { $in: studentIds }, isActive: { $ne: false } })
                .project({ classId: 1 })
                .toArray();
            const seen = new Set<string>();
            for (const c of activeChildren) {
                if (c.classId instanceof ObjectId && !seen.has(c.classId.toString())) {
                    seen.add(c.classId.toString());
                    childClassIds.push(c.classId);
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
            filter: { $and: [...visibilityClauses, { $or: audienceOr }] },
            empty: false,
        };
    }

    return { filter: {}, empty: true };
};

const verifyNoticeOwnership = async (
    user: AuthenticatedUser,
    noticeId: string
): Promise<Document> => {
    const noticeObjectId = toObjectId(noticeId, "notice ID");
    const doc = await getCollection(COLLECTIONS.NOTICES).findOne({
        _id: noticeObjectId,
    });
    if (!doc) {
        throw new AppError("Notice not found.", 404);
    }

    if (user.role === "activityCoordinator") {
        const userObjectId = toObjectId(user.id, "userId");
        if (
            !(doc.createdBy instanceof ObjectId) ||
            !doc.createdBy.equals(userObjectId)
        ) {
            throw new AppError(
                "You can only manage notices that you created.",
                403
            );
        }
    }

    return doc;
};

export const getNoticeFormOptions = async (): Promise<NoticeFormOptions> => {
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

export const createNotice = async (
    user: AuthenticatedUser,
    input: CreateNoticeInput
): Promise<NoticeItem> => {
    const userObjectId = toObjectId(user.id, "userId");
    const classObjectIds =
        input.targetAudience === "selected_classes"
            ? await validateAndDedupeClassIds(input.classIds)
            : [];

    const now = new Date();
    const effectivePublishKey =
        input.publishAt ??
        (input.status === "published" ? getTodayKey() : undefined);

    if (
        effectivePublishKey &&
        input.expiryDate &&
        input.expiryDate < effectivePublishKey
    ) {
        throw new AppError(
            "Expiry date cannot be earlier than publish date.",
            400
        );
    }

    const doc: Record<string, unknown> = {
        title: input.title,
        content: input.content,
        category: input.category,
        targetAudience: input.targetAudience,
        classIds: classObjectIds,
        status: input.status,
        createdBy: userObjectId,
        createdAt: now,
        updatedAt: now,
    };

    if (effectivePublishKey) {
        doc.publishAt = toDateFromKey(effectivePublishKey);
        doc.publishAtKey = effectivePublishKey;
    }
    if (input.expiryDate) {
        doc.expiryDate = toDateFromKey(input.expiryDate);
        doc.expiryDateKey = input.expiryDate;
    }

    const result = await getCollection(COLLECTIONS.NOTICES).insertOne(doc);
    const created = await getCollection(COLLECTIONS.NOTICES).findOne({
        _id: result.insertedId,
    });
    const [enriched] = await enrichNotices(created ? [created] : []);
    return enriched;
};

export const listNotices = async (
    user: AuthenticatedUser,
    query: ListNoticesQuery
): Promise<PaginatedNoticesResult> => {
    const { filter: baseFilter, empty } = await getNoticeViewerFilter(user);
    if (empty) {
        return {
            notices: [],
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

    if (query.category !== "all") {
        conditions.push({ category: query.category });
    }
    if (query.targetAudience !== "all") {
        conditions.push({ targetAudience: query.targetAudience });
    }
    if (query.status !== "all") {
        if (
            user.role !== "admin" &&
            user.role !== "activityCoordinator" &&
            query.status !== "published"
        ) {
            return {
                notices: [],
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

    if (
        (user.role === "admin" || user.role === "activityCoordinator") &&
        query.includeExpired === false
    ) {
        // Admin/coordinator sees all unless filtered; no extra restriction needed
    }

    if (query.search) {
        const regex = new RegExp(escapeRegex(query.search), "i");
        conditions.push({ $or: [{ title: regex }, { content: regex }] });
    }

    const finalFilter: Filter<Document> =
        conditions.length > 0 ? { $and: conditions } : {};

    const sortFieldMap: Record<string, string> = {
        publishAt: "publishAt",
        createdAt: "createdAt",
        title: "title",
        expiryDate: "expiryDate",
    };
    const sortField = sortFieldMap[query.sortBy] ?? "publishAt";
    const sortDir = query.sortOrder === "asc" ? 1 : -1;

    const noticesCol = getCollection(COLLECTIONS.NOTICES);
    const total = await noticesCol.countDocuments(finalFilter);
    const totalPages = Math.ceil(total / query.limit);
    const skip = (query.page - 1) * query.limit;

    const docs = await noticesCol
        .find(finalFilter)
        .sort({ [sortField]: sortDir, createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(query.limit)
        .toArray();

    const notices = await enrichNotices(docs);

    return {
        notices,
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const getNoticeByIdForUser = async (
    user: AuthenticatedUser,
    noticeId: string
): Promise<NoticeItem> => {
    const noticeObjectId = toObjectId(noticeId, "notice ID");
    const { filter: baseFilter, empty } = await getNoticeViewerFilter(user);

    if (empty) {
        throw new AppError("Notice not found or access denied.", 403);
    }

    const existing = await getCollection(COLLECTIONS.NOTICES).findOne({
        _id: noticeObjectId,
    });
    if (!existing) {
        throw new AppError("Notice not found.", 404);
    }

    const authorized = await getCollection(COLLECTIONS.NOTICES).findOne({
        $and: [{ _id: noticeObjectId }, baseFilter],
    });
    if (!authorized) {
        throw new AppError(
            "You do not have permission to view this notice.",
            403
        );
    }

    const [enriched] = await enrichNotices([authorized]);
    return enriched;
};

export const updateNotice = async (
    user: AuthenticatedUser,
    noticeId: string,
    input: UpdateNoticeInput
): Promise<NoticeItem> => {
    const existing = await verifyNoticeOwnership(user, noticeId);

    const nextPublishKey =
        input.publishAt !== undefined
            ? input.publishAt
            : toDateKey(existing.publishAtKey ?? existing.publishAt) ?? undefined;
    const nextExpiryKey =
        input.expiryDate !== undefined
            ? input.expiryDate
            : toDateKey(existing.expiryDateKey ?? existing.expiryDate) ?? undefined;

    if (nextPublishKey && nextExpiryKey && nextExpiryKey < nextPublishKey) {
        throw new AppError(
            "Expiry date cannot be earlier than publish date.",
            400
        );
    }

    const nextAudience =
        input.targetAudience ?? normalizeAudience(existing.targetAudience);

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

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (input.title !== undefined) updateFields.title = input.title;
    if (input.content !== undefined) updateFields.content = input.content;
    if (input.category !== undefined) updateFields.category = input.category;
    if (input.targetAudience !== undefined) {
        updateFields.targetAudience = input.targetAudience;
    }
    if (nextClassIds !== undefined) updateFields.classIds = nextClassIds;
    if (input.status !== undefined) updateFields.status = input.status;
    if (input.publishAt !== undefined) {
        updateFields.publishAt = toDateFromKey(input.publishAt);
        updateFields.publishAtKey = input.publishAt;
    }
    if (input.expiryDate !== undefined) {
        updateFields.expiryDate = toDateFromKey(input.expiryDate);
        updateFields.expiryDateKey = input.expiryDate;
    }

    const noticeObjectId = toObjectId(noticeId, "notice ID");
    await getCollection(COLLECTIONS.NOTICES).updateOne(
        { _id: noticeObjectId },
        { $set: updateFields }
    );

    const updated = await getCollection(COLLECTIONS.NOTICES).findOne({
        _id: noticeObjectId,
    });
    const [enriched] = await enrichNotices(updated ? [updated] : []);
    return enriched;
};

export const publishNotice = async (
    user: AuthenticatedUser,
    noticeId: string
): Promise<NoticeItem> => {
    const existing = await verifyNoticeOwnership(user, noticeId);
    const noticeObjectId = toObjectId(noticeId, "notice ID");

    const todayKey = getTodayKey();
    const publishKey =
        toDateKey(existing.publishAtKey ?? existing.publishAt) ?? todayKey;

    await getCollection(COLLECTIONS.NOTICES).updateOne(
        { _id: noticeObjectId },
        {
            $set: {
                status: "published",
                publishAt: toDateFromKey(publishKey),
                publishAtKey: publishKey,
                updatedAt: new Date(),
            },
        }
    );

    const updated = await getCollection(COLLECTIONS.NOTICES).findOne({
        _id: noticeObjectId,
    });
    const [enriched] = await enrichNotices(updated ? [updated] : []);
    return enriched;
};

export const archiveNotice = async (
    user: AuthenticatedUser,
    noticeId: string
): Promise<NoticeItem> => {
    await verifyNoticeOwnership(user, noticeId);
    const noticeObjectId = toObjectId(noticeId, "notice ID");

    await getCollection(COLLECTIONS.NOTICES).updateOne(
        { _id: noticeObjectId },
        { $set: { status: "archived", updatedAt: new Date() } }
    );

    const updated = await getCollection(COLLECTIONS.NOTICES).findOne({
        _id: noticeObjectId,
    });
    const [enriched] = await enrichNotices(updated ? [updated] : []);
    return enriched;
};

export const deleteNotice = async (
    user: AuthenticatedUser,
    noticeId: string
): Promise<void> => {
    await verifyNoticeOwnership(user, noticeId);
    const noticeObjectId = toObjectId(noticeId, "notice ID");
    await getCollection(COLLECTIONS.NOTICES).deleteOne({
        _id: noticeObjectId,
    });
};
