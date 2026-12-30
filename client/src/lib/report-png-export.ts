import type {
    AcademicPerformanceReportResult,
    AttendanceReportResult,
    StudentOverviewReportResult,
} from "@/types/report";

const SCALE = 2;
const WIDTH = 1120;
const PADDING = 40;
const CONTENT_WIDTH = WIDTH - PADDING * 2;
const FONT_FAMILY =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

function triggerPngDownload(canvas: HTMLCanvasElement, filename: string): void {
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function createHiDpiCanvas(logicalHeight: number): {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
} {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH * SCALE;
    canvas.height = Math.ceil(logicalHeight) * SCALE;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Canvas 2D context is unavailable.");
    }
    ctx.scale(SCALE, SCALE);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, WIDTH, logicalHeight);
    return { canvas, ctx };
}

function drawRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function truncateText(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number
): string {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let out = text;
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
        out = out.slice(0, -1);
    }
    return `${out}…`;
}

function drawHeader(
    ctx: CanvasRenderingContext2D,
    title: string,
    subtitle: string,
    filters: string[]
): number {
    let y = PADDING;

    ctx.fillStyle = "#1d4ed8";
    ctx.font = `700 12px ${FONT_FAMILY}`;
    ctx.fillText("SCHOOL DIARY • ADMIN REPORT", PADDING, y + 12);
    y += 26;

    ctx.fillStyle = "#111827";
    ctx.font = `700 24px ${FONT_FAMILY}`;
    ctx.fillText(title, PADDING, y + 20);
    y += 32;

    ctx.fillStyle = "#4b5563";
    ctx.font = `400 13px ${FONT_FAMILY}`;
    ctx.fillText(subtitle, PADDING, y + 12);
    y += 24;

    // Applied filters box
    const filterLine =
        filters.length > 0 ? filters.join("   •   ") : "No filters applied";
    drawRoundedRect(ctx, PADDING, y, CONTENT_WIDTH, 36, 8);
    ctx.fillStyle = "#f9fafb";
    ctx.fill();
    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#374151";
    ctx.font = `500 12px ${FONT_FAMILY}`;
    ctx.fillText(
        truncateText(ctx, `Filters: ${filterLine}`, CONTENT_WIDTH - 24),
        PADDING + 12,
        y + 22
    );

    return y + 54;
}

function drawSummaryCards(
    ctx: CanvasRenderingContext2D,
    y: number,
    cards: { label: string; value: string; color?: string }[]
): number {
    const gap = 14;
    const cardW = (CONTENT_WIDTH - gap * (cards.length - 1)) / cards.length;
    const cardH = 74;

    cards.forEach((card, idx) => {
        const x = PADDING + idx * (cardW + gap);
        drawRoundedRect(ctx, x, y, cardW, cardH, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#e5e7eb";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = "#6b7280";
        ctx.font = `500 12px ${FONT_FAMILY}`;
        ctx.fillText(truncateText(ctx, card.label, cardW - 24), x + 14, y + 24);

        ctx.fillStyle = card.color ?? "#111827";
        ctx.font = `700 22px ${FONT_FAMILY}`;
        ctx.fillText(truncateText(ctx, card.value, cardW - 24), x + 14, y + 55);
    });

    return y + cardH + 24;
}

interface TableColumn {
    header: string;
    width: number;
    align?: "left" | "right";
}

function drawTable(
    ctx: CanvasRenderingContext2D,
    startY: number,
    title: string,
    columns: TableColumn[],
    rows: { cells: string[]; colors?: (string | undefined)[] }[]
): number {
    let y = startY;

    ctx.fillStyle = "#111827";
    ctx.font = `600 15px ${FONT_FAMILY}`;
    ctx.fillText(title, PADDING, y + 14);
    y += 26;

    const headerH = 36;
    const rowH = 34;

    // Header bar
    ctx.fillStyle = "#f3f4f6";
    ctx.fillRect(PADDING, y, CONTENT_WIDTH, headerH);
    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = 1;
    ctx.strokeRect(PADDING, y, CONTENT_WIDTH, headerH);

    ctx.fillStyle = "#4b5563";
    ctx.font = `600 11px ${FONT_FAMILY}`;
    let colX = PADDING + 12;
    for (const col of columns) {
        const text = col.header.toUpperCase();
        if (col.align === "right") {
            ctx.textAlign = "right";
            ctx.fillText(text, colX + col.width - 16, y + 22);
            ctx.textAlign = "left";
        } else {
            ctx.fillText(truncateText(ctx, text, col.width - 12), colX, y + 22);
        }
        colX += col.width;
    }
    y += headerH;

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
        const row = rows[rIdx];
        ctx.fillStyle = rIdx % 2 === 0 ? "#ffffff" : "#f9fafb";
        ctx.fillRect(PADDING, y, CONTENT_WIDTH, rowH);
        ctx.strokeStyle = "#e5e7eb";
        ctx.beginPath();
        ctx.moveTo(PADDING, y + rowH);
        ctx.lineTo(PADDING + CONTENT_WIDTH, y + rowH);
        ctx.stroke();

        ctx.font = `400 12px ${FONT_FAMILY}`;
        let cellX = PADDING + 12;
        columns.forEach((col, cIdx) => {
            const val = row.cells[cIdx] ?? "";
            ctx.fillStyle = row.colors?.[cIdx] ?? "#111827";
            if (col.align === "right") {
                ctx.textAlign = "right";
                ctx.fillText(val, cellX + col.width - 16, y + 21);
                ctx.textAlign = "left";
            } else {
                ctx.fillText(
                    truncateText(ctx, val, col.width - 12),
                    cellX,
                    y + 21
                );
            }
            cellX += col.width;
        });
        y += rowH;
    }

    // Outer table border
    ctx.strokeStyle = "#e5e7eb";
    ctx.strokeRect(
        PADDING,
        startY + 26,
        CONTENT_WIDTH,
        headerH + rows.length * rowH
    );

    return y + 24;
}

export function exportAttendanceReportPng(
    data: AttendanceReportResult,
    filters: {
        startDate?: string;
        endDate?: string;
        classLabel?: string;
        sectionLabel?: string;
    }
): void {
    const barBoxH = data.summary.totalRecords > 0 ? 102 : 0;
    const tableH = 26 + 36 + data.students.length * 34 + 24;
    const totalH = PADDING + 135 + 98 + barBoxH + tableH + PADDING;

    const { canvas, ctx } = createHiDpiCanvas(totalH);

    const filterLabels = [
        filters.startDate || filters.endDate
            ? `Date Range: ${filters.startDate || "Start"} to ${filters.endDate || "End"}`
            : "Date Range: All Dates",
        `Class: ${filters.classLabel || "All Classes"}`,
        `Section: ${filters.sectionLabel || "All Sections"}`,
        `Generated: ${new Date().toLocaleDateString("en-US")}`,
    ];

    let y = drawHeader(
        ctx,
        "Attendance Report",
        "School-wide student attendance summary and individual breakdown",
        filterLabels
    );

    y = drawSummaryCards(ctx, y, [
        { label: "Students Recorded", value: String(data.summary.totalStudents) },
        { label: "Present", value: String(data.summary.present), color: "#047857" },
        { label: "Absent", value: String(data.summary.absent), color: "#be123c" },
        { label: "Late", value: String(data.summary.late), color: "#b45309" },
        {
            label: "Attendance Rate",
            value: `${data.summary.attendancePercentage}%`,
            color: "#1d4ed8",
        },
    ]);

    if (data.summary.totalRecords > 0) {
        drawRoundedRect(ctx, PADDING, y, CONTENT_WIDTH, 82, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#e5e7eb";
        ctx.stroke();

        ctx.fillStyle = "#111827";
        ctx.font = `600 13px ${FONT_FAMILY}`;
        ctx.fillText(
            `Attendance Status Breakdown (${data.summary.totalRecords} records)`,
            PADDING + 16,
            y + 24
        );

        const barX = PADDING + 16;
        const barY = y + 36;
        const barW = CONTENT_WIDTH - 32;
        const barH = 14;
        const total = data.summary.totalRecords;
        const segments = [
            { count: data.summary.present, color: "#10b981" },
            { count: data.summary.late, color: "#fbbf24" },
            { count: data.summary.excused, color: "#38bdf8" },
            { count: data.summary.absent, color: "#f43f5e" },
        ];

        ctx.fillStyle = "#f3f4f6";
        ctx.fillRect(barX, barY, barW, barH);
        let segX = barX;
        for (const seg of segments) {
            const w = (seg.count / total) * barW;
            if (w > 0) {
                ctx.fillStyle = seg.color;
                ctx.fillRect(segX, barY, w, barH);
                segX += w;
            }
        }

        ctx.fillStyle = "#4b5563";
        ctx.font = `400 12px ${FONT_FAMILY}`;
        ctx.fillText(
            `Present: ${data.summary.present}   •   Late: ${data.summary.late}   •   Excused: ${data.summary.excused}   •   Absent: ${data.summary.absent}`,
            PADDING + 16,
            y + 68
        );

        y += 102;
    }

    drawTable(
        ctx,
        y,
        `Student-wise Attendance (${data.students.length})`,
        [
            { header: "Student Name", width: 270 },
            { header: "ID", width: 130 },
            { header: "Class / Section", width: 240 },
            { header: "Present", width: 95, align: "right" },
            { header: "Absent", width: 95, align: "right" },
            { header: "Late", width: 95, align: "right" },
            { header: "Rate", width: 95, align: "right" },
        ],
        data.students.map((s) => ({
            cells: [
                s.studentName,
                s.studentCode || "—",
                `${s.className ?? "—"}${s.sectionName ? ` - ${s.sectionName}` : ""}`,
                String(s.present),
                String(s.absent),
                String(s.late),
                `${s.attendancePercentage}%`,
            ],
            colors: [
                "#111827",
                "#4b5563",
                "#374151",
                "#047857",
                "#be123c",
                "#b45309",
                "#1d4ed8",
            ],
        }))
    );

    triggerPngDownload(canvas, "attendance-report.png");
}

export function exportAcademicReportPng(
    data: AcademicPerformanceReportResult,
    filters: {
        examLabel?: string;
        classLabel?: string;
        sectionLabel?: string;
    }
): void {
    const examChartH =
        data.examBreakdown.length > 0
            ? 48 + data.examBreakdown.length * 42 + 20
            : 0;
    const tableH = 26 + 36 + data.results.length * 34 + 24;
    const totalH = PADDING + 135 + 98 + examChartH + tableH + PADDING;

    const { canvas, ctx } = createHiDpiCanvas(totalH);

    const filterLabels = [
        `Exam: ${filters.examLabel || "All Exams"}`,
        `Class: ${filters.classLabel || "All Classes"}`,
        `Section: ${filters.sectionLabel || "All Sections"}`,
        `Generated: ${new Date().toLocaleDateString("en-US")}`,
    ];

    let y = drawHeader(
        ctx,
        "Academic Performance Report",
        "Exam-wise pass rates and student-wise marks & grade summary",
        filterLabels
    );

    y = drawSummaryCards(ctx, y, [
        { label: "Total Students", value: String(data.summary.totalStudents) },
        {
            label: "Passed Entries",
            value: String(data.summary.passed),
            color: "#047857",
        },
        {
            label: "Failed Entries",
            value: String(data.summary.failed),
            color: "#be123c",
        },
        { label: "Average Marks", value: String(data.summary.averageMarks) },
        {
            label: "Pass Percentage",
            value: `${data.summary.passPercentage}%`,
            color: "#1d4ed8",
        },
    ]);

    if (data.examBreakdown.length > 0) {
        const boxH = 48 + data.examBreakdown.length * 42;
        drawRoundedRect(ctx, PADDING, y, CONTENT_WIDTH, boxH, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#e5e7eb";
        ctx.stroke();

        ctx.fillStyle = "#111827";
        ctx.font = `600 13px ${FONT_FAMILY}`;
        ctx.fillText("Exam-wise Pass Rate", PADDING + 16, y + 24);

        let barY = y + 42;
        const barW = CONTENT_WIDTH - 32;
        for (const ex of data.examBreakdown) {
            ctx.fillStyle = "#1f2937";
            ctx.font = `500 12px ${FONT_FAMILY}`;
            ctx.fillText(
                `${ex.examName}${ex.className ? ` (${ex.className})` : ""}`,
                PADDING + 16,
                barY + 12
            );

            ctx.textAlign = "right";
            ctx.fillStyle = "#4b5563";
            ctx.fillText(
                `${ex.passPercentage}% pass • Avg ${ex.averagePercentage}%`,
                PADDING + CONTENT_WIDTH - 16,
                barY + 12
            );
            ctx.textAlign = "left";

            ctx.fillStyle = "#f3f4f6";
            ctx.fillRect(PADDING + 16, barY + 20, barW, 10);
            ctx.fillStyle = "#2563eb";
            ctx.fillRect(
                PADDING + 16,
                barY + 20,
                (ex.passPercentage / 100) * barW,
                10
            );

            barY += 42;
        }
        y += boxH + 20;
    }

    drawTable(
        ctx,
        y,
        `Student-wise Results (${data.results.length})`,
        [
            { header: "Student", width: 220 },
            { header: "ID", width: 110 },
            { header: "Exam", width: 190 },
            { header: "Subject", width: 180 },
            { header: "Marks", width: 150, align: "right" },
            { header: "Grade", width: 70, align: "right" },
            { header: "Result", width: 100, align: "right" },
        ],
        data.results.map((r) => ({
            cells: [
                r.studentName,
                r.studentCode || "—",
                r.examName,
                r.subjectName,
                `${r.marksObtained}/${r.totalMarks} (${r.percentage}%)`,
                r.grade,
                r.isPassed ? "Passed" : "Failed",
            ],
            colors: [
                "#111827",
                "#4b5563",
                "#374151",
                "#374151",
                "#111827",
                "#111827",
                r.isPassed ? "#047857" : "#be123c",
            ],
        }))
    );

    triggerPngDownload(canvas, "academic-performance-report.png");
}

export function exportStudentOverviewReportPng(
    data: StudentOverviewReportResult
): void {
    const distRows = data.classSectionDistribution;
    const distChartH = distRows.length > 0 ? 48 + distRows.length * 40 + 20 : 0;
    const genderRows = data.genderDistribution;
    const genderChartH =
        genderRows.length > 0 ? 48 + genderRows.length * 40 + 20 : 0;
    const tableH = 26 + 36 + distRows.length * 34 + 24;
    const totalH = PADDING + 135 + 98 + distChartH + genderChartH + tableH + PADDING;

    const { canvas, ctx } = createHiDpiCanvas(totalH);

    let y = drawHeader(
        ctx,
        "Student Overview Report",
        "Active student enrollment distribution across classes, sections, and gender",
        [`Scope: School-wide`, `Generated: ${new Date().toLocaleDateString("en-US")}`]
    );

    y = drawSummaryCards(ctx, y, [
        {
            label: "Total Active Students",
            value: String(data.totalActiveStudents),
            color: "#047857",
        },
        {
            label: "Inactive Students",
            value: String(data.totalInactiveStudents),
            color: "#4b5563",
        },
        {
            label: "Class & Section Groups",
            value: String(distRows.length),
            color: "#1d4ed8",
        },
    ]);

    if (distRows.length > 0) {
        const boxH = 48 + distRows.length * 40;
        const maxCount = Math.max(1, ...distRows.map((d) => d.count));
        drawRoundedRect(ctx, PADDING, y, CONTENT_WIDTH, boxH, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#e5e7eb";
        ctx.stroke();

        ctx.fillStyle = "#111827";
        ctx.font = `600 13px ${FONT_FAMILY}`;
        ctx.fillText(
            "Enrollment Distribution by Class & Section",
            PADDING + 16,
            y + 24
        );

        let barY = y + 42;
        const barW = CONTENT_WIDTH - 32;
        for (const row of distRows) {
            ctx.fillStyle = "#1f2937";
            ctx.font = `500 12px ${FONT_FAMILY}`;
            ctx.fillText(
                `${row.className} — Section ${row.sectionName}`,
                PADDING + 16,
                barY + 12
            );
            ctx.textAlign = "right";
            ctx.fillStyle = "#374151";
            ctx.fillText(
                `${row.count} ${row.count === 1 ? "student" : "students"}`,
                PADDING + CONTENT_WIDTH - 16,
                barY + 12
            );
            ctx.textAlign = "left";

            ctx.fillStyle = "#f3f4f6";
            ctx.fillRect(PADDING + 16, barY + 19, barW, 10);
            ctx.fillStyle = "#2563eb";
            ctx.fillRect(
                PADDING + 16,
                barY + 19,
                (row.count / maxCount) * barW,
                10
            );
            barY += 40;
        }
        y += boxH + 20;
    }

    if (genderRows.length > 0) {
        const boxH = 48 + genderRows.length * 40;
        drawRoundedRect(ctx, PADDING, y, CONTENT_WIDTH, boxH, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#e5e7eb";
        ctx.stroke();

        ctx.fillStyle = "#111827";
        ctx.font = `600 13px ${FONT_FAMILY}`;
        ctx.fillText(
            "Gender Distribution (Active Students)",
            PADDING + 16,
            y + 24
        );

        let barY = y + 42;
        const barW = CONTENT_WIDTH - 32;
        for (const g of genderRows) {
            const pct =
                data.totalActiveStudents > 0
                    ? Math.round((g.count / data.totalActiveStudents) * 100)
                    : 0;
            const label =
                g.gender.charAt(0).toUpperCase() + g.gender.slice(1);

            ctx.fillStyle = "#1f2937";
            ctx.font = `500 12px ${FONT_FAMILY}`;
            ctx.fillText(label, PADDING + 16, barY + 12);

            ctx.textAlign = "right";
            ctx.fillStyle = "#374151";
            ctx.fillText(
                `${g.count} (${pct}%)`,
                PADDING + CONTENT_WIDTH - 16,
                barY + 12
            );
            ctx.textAlign = "left";

            ctx.fillStyle = "#f3f4f6";
            ctx.fillRect(PADDING + 16, barY + 19, barW, 10);
            ctx.fillStyle = "#4f46e5";
            ctx.fillRect(PADDING + 16, barY + 19, (pct / 100) * barW, 10);
            barY += 40;
        }
        y += boxH + 20;
    }

    drawTable(
        ctx,
        y,
        `Class & Section Breakdown (${distRows.length})`,
        [
            { header: "Class", width: 340 },
            { header: "Academic Year", width: 220 },
            { header: "Section", width: 280 },
            { header: "Active Students", width: 180, align: "right" },
        ],
        distRows.map((d) => ({
            cells: [
                d.className,
                d.academicYear || "—",
                d.sectionName,
                String(d.count),
            ],
        }))
    );

    triggerPngDownload(canvas, "student-overview-report.png");
}
