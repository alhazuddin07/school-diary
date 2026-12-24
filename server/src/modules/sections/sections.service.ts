import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import type {
    PaginatedSectionsResult,
    SectionItem,
} from "./sections.types.js";
import type {
    CreateSectionInput,
    ListSectionsQuery,
    UpdateSectionInput,
    UpdateSectionStatusInput,
} from "./sections.validation.js";

const escapeRegex = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const toObjectId = (id: string, label: string = "ID"): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, 400);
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

const mapSectionDoc = (doc: Document): SectionItem => ({
    id: doc._id.toString(),
    classId: doc.classId.toString(),
    className: typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
    academicYear:
        typeof doc.classDoc?.academicYear === "string"
            ? doc.classDoc.academicYear
            : null,
    name: String(doc.name ?? ""),
    isActive: doc.isActive !== false,
    studentCount: typeof doc.studentCount === "number" ? doc.studentCount : 0,
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

const buildSectionLookupStages = (): Document[] => [
    {
        $lookup: {
            from: COLLECTIONS.CLASSES,
            localField: "classId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1, academicYear: 1 } }],
            as: "classDoc",
        },
    },
    { $unwind: { path: "$classDoc", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.STUDENTS,
            localField: "_id",
            foreignField: "sectionId",
            pipeline: [{ $project: { _id: 1 } }],
            as: "studentsList",
        },
    },
    {
        $addFields: {
            studentCount: { $size: "$studentsList" },
        },
    },
    {
        $project: {
            studentsList: 0,
        },
    },
];

const ensureClassExists = async (classObjectId: ObjectId): Promise<void> => {
    const classDoc = await getCollection(COLLECTIONS.CLASSES).findOne(
        { _id: classObjectId },
        { projection: { _id: 1 } }
    );

    if (!classDoc) {
        throw new AppError("Referenced class was not found.", 404);
    }
};

const ensureUniqueSectionInClass = async (
    classObjectId: ObjectId,
    name: string,
    excludeId?: ObjectId
): Promise<void> => {
    const filter: Filter<Document> = {
        classId: classObjectId,
        name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
    };

    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    const existing = await getCollection(COLLECTIONS.SECTIONS).findOne(filter, {
        projection: { _id: 1 },
    });

    if (existing) {
        throw new AppError(
            "A section with this name already exists in the selected class.",
            409
        );
    }
};

export const getSectionById = async (id: string): Promise<SectionItem> => {
    const sectionObjectId = toObjectId(id, "section ID");

    const docs = await getCollection(COLLECTIONS.SECTIONS)
        .aggregate([
            { $match: { _id: sectionObjectId } },
            ...buildSectionLookupStages(),
        ])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Section not found.", 404);
    }

    return mapSectionDoc(docs[0]);
};

export const createSection = async (
    input: CreateSectionInput
): Promise<SectionItem> => {
    const classObjectId = toObjectId(input.classId, "classId");

    await ensureClassExists(classObjectId);
    await ensureUniqueSectionInClass(classObjectId, input.name);

    const now = new Date();
    const result = await getCollection(COLLECTIONS.SECTIONS).insertOne({
        classId: classObjectId,
        name: input.name,
        isActive: true,
        createdAt: now,
        updatedAt: now,
    });

    return getSectionById(result.insertedId.toString());
};

export const listSections = async (
    query: ListSectionsQuery
): Promise<PaginatedSectionsResult> => {
    const matchFilter: Filter<Document> = {};

    if (query.classId) {
        matchFilter.classId = toObjectId(query.classId, "classId");
    }

    if (query.status === "active") {
        matchFilter.isActive = { $ne: false };
    } else if (query.status === "inactive") {
        matchFilter.isActive = false;
    }

    const pipeline: Document[] = [
        { $match: matchFilter },
        ...buildSectionLookupStages(),
    ];

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        pipeline.push({
            $match: {
                $or: [{ name: regex }, { "classDoc.name": regex }],
            },
        });
    }

    const sortDirection = query.sortOrder === "asc" ? 1 : -1;
    const sortFieldMap: Record<ListSectionsQuery["sortBy"], string> = {
        name: "name",
        className: "classDoc.name",
        createdAt: "createdAt",
    };

    pipeline.push({
        $sort: {
            [sortFieldMap[query.sortBy]]: sortDirection,
            _id: sortDirection,
        },
    });

    const skip = (query.page - 1) * query.limit;

    pipeline.push({
        $facet: {
            metadata: [{ $count: "total" }],
            items: [{ $skip: skip }, { $limit: query.limit }],
        },
    });

    const [result] = await getCollection(COLLECTIONS.SECTIONS)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>(pipeline)
        .toArray();

    const total = result?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        sections: (result?.items ?? []).map(mapSectionDoc),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateSection = async (
    id: string,
    input: UpdateSectionInput
): Promise<SectionItem> => {
    const sectionObjectId = toObjectId(id, "section ID");
    const sectionsCol = getCollection(COLLECTIONS.SECTIONS);

    const existing = await sectionsCol.findOne({ _id: sectionObjectId });
    if (!existing) {
        throw new AppError("Section not found.", 404);
    }

    const nextClassId = input.classId
        ? toObjectId(input.classId, "classId")
        : (existing.classId as ObjectId);
    const nextName = input.name ?? String(existing.name ?? "");

    if (input.classId) {
        await ensureClassExists(nextClassId);
    }

    await ensureUniqueSectionInClass(nextClassId, nextName, sectionObjectId);

    const updateFields: Document = {
        updatedAt: new Date(),
    };

    if (input.classId !== undefined) {
        updateFields.classId = nextClassId;
    }
    if (input.name !== undefined) {
        updateFields.name = input.name;
    }

    await sectionsCol.updateOne(
        { _id: sectionObjectId },
        { $set: updateFields }
    );

    return getSectionById(id);
};

export const updateSectionStatus = async (
    id: string,
    input: UpdateSectionStatusInput
): Promise<SectionItem> => {
    const sectionObjectId = toObjectId(id, "section ID");

    const result = await getCollection(COLLECTIONS.SECTIONS).updateOne(
        { _id: sectionObjectId },
        {
            $set: {
                isActive: input.isActive,
                updatedAt: new Date(),
            },
        }
    );

    if (result.matchedCount === 0) {
        throw new AppError("Section not found.", 404);
    }

    return getSectionById(id);
};
