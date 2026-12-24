import { Mail, MapPin, Phone } from "lucide-react";

const CONTACT_ITEMS = [
    {
        label: "Email",
        value: "support@schooldiary.edu",
        description: "For general inquiries and account assistance.",
        icon: Mail,
    },
    {
        label: "Phone",
        value: "+880 1700-000000",
        description: "Available Sunday to Thursday, 9:00 AM – 4:00 PM.",
        icon: Phone,
    },
    {
        label: "Office",
        value: "School Administration Building",
        description: "Visit the administration desk for enrollment and parent linking.",
        icon: MapPin,
    },
] as const;

export default function ContactPage() {
    return (
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                    Contact School Diary
                </h1>
                <p className="mt-3 text-base text-slate-600">
                    Need help with student enrollment, parent-child linking, or teacher access? Reach out to the school administration team.
                </p>

                <div className="mt-8 grid gap-6 sm:grid-cols-3">
                    {CONTACT_ITEMS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.label}
                                className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                            >
                                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                    <Icon className="h-5 w-5" />
                                </span>
                                <h2 className="mt-3 text-sm font-semibold text-slate-900">
                                    {item.label}
                                </h2>
                                <p className="mt-1 text-sm font-medium text-blue-700">
                                    {item.value}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    {item.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
