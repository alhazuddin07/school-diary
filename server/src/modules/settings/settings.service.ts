import { ObjectId, type Document } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import {
    DATE_FORMATS,
    DEFAULT_ATTENDANCE_STATUSES,
    type DateFormatOption,
    type DefaultAttendanceStatus,
    type SchoolSettingsData,
} from "./settings.types.js";
import type { UpdateSettingsInput } from "./settings.validation.js";

const SETTINGS_KEY = "default";

const DEFAULT_SETTINGS: SchoolSettingsData = {
    schoolInfo: {
        schoolName: "School Diary Academy",
        address: "Dhaka, Bangladesh",
        contactEmail: "info@schooldiary.edu",
        phoneNumber: "+880 1700-000000",
    },
    academic: {
        currentAcademicYear: String(new Date().getFullYear()),
        academicSession: "January – December",
        gradingSystemLabel: "Standard Letter Grade (A+ to F)",
        defaultPassPercentage: 33,
    },
    attendance: {
        schoolStartTime: "08:00",
        lateThresholdMinutes: 15,
        countLateAsPresent: true,
        defaultStatus: "present",
    },
    system: {
        timezone: "Asia/Dhaka",
        dateFormat: "YYYY-MM-DD",
        maintenanceMode: false,
    },
    updatedAt: null,
};

const toIsoOrNull = (val: unknown): string | null => {
    if (val instanceof Date) return val.toISOString();
    if (typeof val === "string") {
        const parsed = new Date(val);
        return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
    }
    return null;
};

const mapSettingsDoc = (doc: Document | null): SchoolSettingsData => {
    if (!doc) {
        return {
            schoolInfo: { ...DEFAULT_SETTINGS.schoolInfo },
            academic: { ...DEFAULT_SETTINGS.academic },
            attendance: { ...DEFAULT_SETTINGS.attendance },
            system: { ...DEFAULT_SETTINGS.system },
            updatedAt: null,
        };
    }

    const si = (doc.schoolInfo ?? {}) as Partial<SchoolSettingsData["schoolInfo"]>;
    const ac = (doc.academic ?? {}) as Partial<SchoolSettingsData["academic"]>;
    const at = (doc.attendance ?? {}) as Partial<SchoolSettingsData["attendance"]>;
    const sy = (doc.system ?? {}) as Partial<SchoolSettingsData["system"]>;

    const dateFormat: DateFormatOption =
        typeof sy.dateFormat === "string" &&
        (DATE_FORMATS as readonly string[]).includes(sy.dateFormat)
            ? (sy.dateFormat as DateFormatOption)
            : DEFAULT_SETTINGS.system.dateFormat;

    const defaultStatus: DefaultAttendanceStatus =
        typeof at.defaultStatus === "string" &&
        (DEFAULT_ATTENDANCE_STATUSES as readonly string[]).includes(
            at.defaultStatus
        )
            ? (at.defaultStatus as DefaultAttendanceStatus)
            : DEFAULT_SETTINGS.attendance.defaultStatus;

    return {
        schoolInfo: {
            schoolName:
                typeof si.schoolName === "string" && si.schoolName
                    ? si.schoolName
                    : DEFAULT_SETTINGS.schoolInfo.schoolName,
            address:
                typeof si.address === "string" && si.address
                    ? si.address
                    : DEFAULT_SETTINGS.schoolInfo.address,
            contactEmail:
                typeof si.contactEmail === "string" && si.contactEmail
                    ? si.contactEmail
                    : DEFAULT_SETTINGS.schoolInfo.contactEmail,
            phoneNumber:
                typeof si.phoneNumber === "string" && si.phoneNumber
                    ? si.phoneNumber
                    : DEFAULT_SETTINGS.schoolInfo.phoneNumber,
        },
        academic: {
            currentAcademicYear:
                typeof ac.currentAcademicYear === "string" &&
                ac.currentAcademicYear
                    ? ac.currentAcademicYear
                    : DEFAULT_SETTINGS.academic.currentAcademicYear,
            academicSession:
                typeof ac.academicSession === "string" && ac.academicSession
                    ? ac.academicSession
                    : DEFAULT_SETTINGS.academic.academicSession,
            gradingSystemLabel:
                typeof ac.gradingSystemLabel === "string" &&
                ac.gradingSystemLabel
                    ? ac.gradingSystemLabel
                    : DEFAULT_SETTINGS.academic.gradingSystemLabel,
            defaultPassPercentage:
                typeof ac.defaultPassPercentage === "number"
                    ? ac.defaultPassPercentage
                    : DEFAULT_SETTINGS.academic.defaultPassPercentage,
        },
        attendance: {
            schoolStartTime:
                typeof at.schoolStartTime === "string" && at.schoolStartTime
                    ? at.schoolStartTime
                    : DEFAULT_SETTINGS.attendance.schoolStartTime,
            lateThresholdMinutes:
                typeof at.lateThresholdMinutes === "number"
                    ? at.lateThresholdMinutes
                    : DEFAULT_SETTINGS.attendance.lateThresholdMinutes,
            countLateAsPresent:
                typeof at.countLateAsPresent === "boolean"
                    ? at.countLateAsPresent
                    : DEFAULT_SETTINGS.attendance.countLateAsPresent,
            defaultStatus,
        },
        system: {
            timezone:
                typeof sy.timezone === "string" && sy.timezone
                    ? sy.timezone
                    : DEFAULT_SETTINGS.system.timezone,
            dateFormat,
            maintenanceMode:
                typeof sy.maintenanceMode === "boolean"
                    ? sy.maintenanceMode
                    : DEFAULT_SETTINGS.system.maintenanceMode,
        },
        updatedAt: toIsoOrNull(doc.updatedAt),
    };
};

export const getSchoolSettings = async (): Promise<SchoolSettingsData> => {
    const doc = await getCollection(COLLECTIONS.SCHOOL_SETTINGS).findOne({
        key: SETTINGS_KEY,
    });
    return mapSettingsDoc(doc);
};

export const updateSchoolSettings = async (
    userId: string,
    input: UpdateSettingsInput
): Promise<SchoolSettingsData> => {
    if (!ObjectId.isValid(userId)) {
        throw new AppError("Invalid user ID format.", 400);
    }

    const col = getCollection(COLLECTIONS.SCHOOL_SETTINGS);
    const existing = await col.findOne({ key: SETTINGS_KEY });
    const current = mapSettingsDoc(existing);
    const now = new Date();

    const nextDoc: Document = {
        key: SETTINGS_KEY,
        schoolInfo: input.schoolInfo ?? current.schoolInfo,
        academic: input.academic ?? current.academic,
        attendance: input.attendance ?? current.attendance,
        system: input.system ?? current.system,
        updatedBy: new ObjectId(userId),
        updatedAt: now,
    };

    await col.updateOne(
        { key: SETTINGS_KEY },
        {
            $set: nextDoc,
            $setOnInsert: { createdAt: now },
        },
        { upsert: true }
    );

    const saved = await col.findOne({ key: SETTINGS_KEY });
    return mapSettingsDoc(saved);
};
