import type { SconceCard } from '../types.js';
export declare const PINE_SEATS: readonly [{
    readonly mention: "@Pine PM";
    readonly seat: "pine/pm";
    readonly role: "pm";
}, {
    readonly mention: "@Pine Auditor";
    readonly seat: "pine/auditor";
    readonly role: "auditor";
}, {
    readonly mention: "@Pine MAPs.Pro";
    readonly seat: "pine/maps.pro";
    readonly role: "maps.pro";
}, {
    readonly mention: "@Pine Oscilator.Pro";
    readonly seat: "pine/oscilator.pro";
    readonly role: "oscilator.pro";
}, {
    readonly mention: "@Pine Finger.Prints.Pro";
    readonly seat: "pine/finger.prints.pro";
    readonly role: "finger.prints.pro";
}, {
    readonly mention: "@Pine Pivot.Module";
    readonly seat: "pine/pivot.module";
    readonly role: "pivot.module";
}];
export declare function normalizeSeat(seat?: string | null): string | undefined;
export declare function grabLevel(value?: string | null): 'grab1' | 'grab2' | 'grab3';
export declare function buildSconceCard(opts: {
    id: string;
    title: string;
    body: string;
    seat?: string;
    grab_level?: string;
    windows?: Array<{
        id: string;
        label: string;
        body: string;
    }>;
}): SconceCard;
export declare function formatToolText(dense: string, card: SconceCard | null, includeCard: boolean): string;
//# sourceMappingURL=sconce.d.ts.map