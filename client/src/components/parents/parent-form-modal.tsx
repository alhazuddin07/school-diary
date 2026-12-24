"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { createParent, updateParent } from "@/lib/parents-api";
import type { ParentFormOptions, ParentItem } from "@/types/parent";

interface ParentFormModalProps {
    isOpen: boolean;
    mode: "create" | "edit";
    options: ParentFormOptions;
    initialParent?: ParentItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface ParentFormContentProps {
    mode: "create" | "edit";
    options: ParentFormOptions;
    initialParent?: ParentItem | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

function ParentFormContent({
    mode,
    options,
    initialParent,
    onClose,
    onSuccess,
}: ParentFormContentProps) {
    const isEdit = mode === "edit" && Boolean(initialParent);

    const [userId, setUserId] = useState(
        isEdit && initialParent ? initialParent.userId : ""
    );
    const [phoneNumber, setPhoneNumber] = useState(
        isEdit && initialParent ? (initialParent.phoneNumber ?? "") : ""
    );
    const [address, setAddress] = useState(
        isEdit && initialParent ? (initialParent.address ?? "") : ""
    );
    const [occupation, setOccupation] = useState(
        isEdit && initialParent ? (initialParent.occupation ?? "") : ""
    );

    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (mode === "create" && !userId) {
            setFormError("Please select an existing parent user account.");
            return;
        }
        if (!phoneNumber.trim()) {
            setFormError("Phone number is required.");
            return;
        }
        if (!address.trim()) {
            setFormError("Address is required.");
            return;
        }

        try {
            setIsSubmitting(true);

            if (mode === "create") {
                await createParent({
                    userId,
                    phoneNumber: phoneNumber.trim(),
                    address: address.trim(),
                    ...(occupation.trim()
                        ? { occupation: occupation.trim() }
                        : {}),
                });
                onSuccess("Parent profile created successfully.");
            } else if (initialParent) {
                await updateParent(initialParent.id, {
                    phoneNumber: phoneNumber.trim(),
                    address: address.trim(),
                    ...(occupation.trim()
                        ? { occupation: occupation.trim() }
                        : {}),
                });
                onSuccess("Parent profile updated successfully.");
            }

            onClose();
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Failed to save parent profile."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            {mode === "create"
                                ? "Add Parent Profile"
                                : "Edit Parent Profile"}
                        </h2>
                        <p className="text-xs text-gray-500">
                            {mode === "create"
                                ? "Link an existing parent-role user account to a parent profile."
                                : "Update parent contact and occupation details."}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {formError && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {formError}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    {mode === "create" ? (
                        <div>
                            <label
                                htmlFor="parent-user"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Parent User Account *
                            </label>
                            <select
                                id="parent-user"
                                value={userId}
                                onChange={(e) => setUserId(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="">
                                    Select a parent user...
                                </option>
                                {options.parentUsers.map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.name} ({u.email})
                                    </option>
                                ))}
                            </select>
                            {options.parentUsers.length === 0 && (
                                <p className="mt-1 text-xs text-amber-600">
                                    No unlinked active user accounts with role &quot;parent&quot; were found.
                                </p>
                            )}
                        </div>
                    ) : (
                        initialParent && (
                            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                                <p className="text-xs font-medium text-gray-500">
                                    Linked User Account
                                </p>
                                <p className="text-sm font-semibold text-gray-900">
                                    {initialParent.name} ({initialParent.email})
                                </p>
                            </div>
                        )
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="parent-phone"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Phone Number *
                            </label>
                            <input
                                id="parent-phone"
                                type="text"
                                placeholder="e.g. +880 1700-000000"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="parent-occupation"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Occupation
                            </label>
                            <input
                                id="parent-occupation"
                                type="text"
                                placeholder="e.g. Engineer"
                                value={occupation}
                                onChange={(e) => setOccupation(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="parent-address"
                            className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                            Address *
                        </label>
                        <textarea
                            id="parent-address"
                            rows={2}
                            placeholder="Enter residential address"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-gray-200 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSubmitting
                                ? "Saving..."
                                : mode === "create"
                                  ? "Create Parent"
                                  : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function ParentFormModal({
    isOpen,
    mode,
    options,
    initialParent,
    onClose,
    onSuccess,
}: ParentFormModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <ParentFormContent
            key={`${mode}-${initialParent?.id ?? "new"}`}
            mode={mode}
            options={options}
            initialParent={initialParent}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
}
