import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import type { ClassItem, PaginatedClassesResult } from "./classes.types.js";
import type {
    CreateClassInput,
    ListClassesQuery,
    UpdateClassInput,
    UpdateClassStatusInput,
} from "./classes.validation.js";

const escapeRegex = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const toObjectId = (id: string): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError("Invalid class ID format.", 400);
    }
    return new ObjectId(id);
};

const toIsoOrNull = (value: unknown): string | null => {
    if (value instanceof Date) {
        return value.toISOString();
    }
    if (typeof value === "string") {
        return value;
    }
    return null;
};

const mapClassDoc = (doc: Document): ClassItem => ({
    id: doc._id.toString(),
    name: String(doc.name ?? ""),
    academicYear: String(doc.academicYear ?? ""),
    isActive: doc.isActive !== false,
    sectionCount: typeof doc.sectionCount === "number" ? doc.sectionCount : 0,
    studentCount: typeof doc.studentCount === "number" ? doc.studentCount : 0,
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

const buildClassCountsStages = (): Document[] => [
    {
        $lookup: {
            from: COLLECTIONS.SECTIONS,
            localField: "_id",
            foreignField: "classId",
            pipeline: [{ $project: { _id: 1 } }],
            as: "sectionsList",
        },
    },
    {
        $lookup: {
            from: COLLECTIONS.STUDENTS,
            localField: "_id",
            foreignField: "classId",
            pipeline: [{ $project: { _id: 1 } }],
            as: "studentsList",
        },
    },
    {
        $addFields: {
            sectionCount: { $size: "$sectionsList" },
            studentCount: { $size: "$studentsList" },
        },
    },
    {
        $project: {
            sectionsList: 0,
            studentsList: 0,
        },
    },
];

const ensureUniqueClass = async (
    name: string,
    academicYear: string,
    excludeId?: ObjectId
): Promise<void> => {
    const filter: Filter<Document> = {
        name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
        academicYear: {
            $regex: `^${escapeRegex(academicYear)}$`,
            $options: "i",
        },
    };

    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    const existing = await getCollection(COLLECTIONS.CLASSES).findOne(filter, {
        projection: { _id: 1 },
    });

    if (existing) {
        throw new AppError(
            "A class with this name already exists in the selected academic year.",
            409
        );
    }
};

export const getClassById = async (id: string): Promise<ClassItem> => {
    const classObjectId = toObjectId(id);

    const docs = await getCollection(COLLECTIONS.CLASSES)
        .aggregate([
            { $match: { _id: classObjectId } },
            ...buildClassCountsStages(),
        ])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Class not found.", 404);
    }

    return mapClassDoc(docs[0]);
};

export const createClass = async (
    input: CreateClassInput
): Promise<ClassItem> => {
    await ensureUniqueClass(input.name, input.academicYear);

    const now = new Date();
    const result = await getCollection(COLLECTIONS.CLASSES).insertOne({
        name: input.name,
        academicYear: input.academicYear,
        isActive: true,
        createdAt: now,
        updatedAt: now,
    });

    return getClassById(result.insertedId.toString());
};

export const listClasses = async (
    query: ListClassesQuery
): Promise<PaginatedClassesResult> => {
    const classesCol = getCollection(COLLECTIONS.CLASSES);
    const matchFilter: Filter<Document> = {};

    if (query.academicYear) {
        matchFilter.academicYear = query.academicYear;
    }

    if (query.status === "active") {
        matchFilter.isActive = { $ne: false };
    } else if (query.status === "inactive") {
        matchFilter.isActive = false;
    }

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        matchFilter.$or = [{ name: regex }, { academicYear: regex }];
    }

    const sortDirection = query.sortOrder === "asc" ? 1 : -1;
    const skip = (query.page - 1) * query.limit;

    const [aggregateResult, distinctYears] = await Promise.all([
        classesCol
            .aggregate<{
                metadata: { total: number }[];
                items: Document[];
            }>([
                { $match: matchFilter },
                {
                    $sort: {
                        [query.sortBy]: sortDirection,
                        _id: sortDirection,
                    },
                },
                {
                    $facet: {
                        metadata: [{ $count: "total" }],
                        items: [
                            { $skip: skip },
                            { $limit: query.limit },
                            ...buildClassCountsStages(),
                        ],
                    },
                },
            ])
            .toArray(),
        classesCol.distinct("academicYear"),
    ]);

    const first = aggregateResult[0];
    const total = first?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    const academicYears = distinctYears
        .filter((y): y is string => typeof y === "string" && y.trim().length > 0)
        .sort((a, b) => b.localeCompare(a));

    return {
        classes: (first?.items ?? []).map(mapClassDoc),
        academicYears,
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateClass = async (
    id: string,
    input: UpdateClassInput
): Promise<ClassItem> => {
    const classObjectId = toObjectId(id);
    const classesCol = getCollection(COLLECTIONS.CLASSES);

    const existing = await classesCol.findOne({ _id: classObjectId });
    if (!existing) {
        throw new AppError("Class not found.", 404);
    }

    const nextName = input.name ?? String(existing.name ?? "");
    const nextAcademicYear =
        input.academicYear ?? String(existing.academicYear ?? "");

    await ensureUniqueClass(nextName, nextAcademicYear, classObjectId);

    const updateFields: Document = {
        updatedAt: new Date(),
    };

    if (input.name !== undefined) {
        updateFields.name = input.name;
    }
    if (input.academicYear !== undefined) {
        updateFields.academicYear = input.academicYear;
    }

    await classesCol.updateOne(
        { _id: classObjectId },
        { $set: updateFields }
    );

    return getClassById(id);
};

export const updateClassStatus = async (
    id: string,
    input: UpdateClassStatusInput
): Promise<ClassItem> => {
    const classObjectId = toObjectId(id);

    const result = await getCollection(COLLECTIONS.CLASSES).updateOne(
        { _id: classObjectId },
        {
            $set: {
                isActive: input.isActive,
                updatedAt: new Date(),
            },
        }
    );

    if (result.matchedCount === 0) {
        throw new AppError("Class not found.", 404);
    }

    return getClassById(id);
};
