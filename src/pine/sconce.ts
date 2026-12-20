import type { SconceCard } from '../types.js';

export const PINE_SEATS = [
    { mention: '@Pine PM', seat: 'pine/pm', role: 'pm' },
    { mention: '@Pine Auditor', seat: 'pine/auditor', role: 'auditor' },
    { mention: '@Pine MAPs.Pro', seat: 'pine/maps.pro', role: 'maps.pro' },
    { mention: '@Pine Oscilator.Pro', seat: 'pine/oscilator.pro', role: 'oscilator.pro' },
    { mention: '@Pine Finger.Prints.Pro', seat: 'pine/finger.prints.pro', role: 'finger.prints.pro' },
    { mention: '@Pine Pivot.Module', seat: 'pine/pivot.module', role: 'pivot.module' },
] as const;

export function normalizeSeat(seat?: string | null): string | undefined {
    if (!seat) {
        return undefined;
    }
    const trimmed = seat.trim();
    const found = PINE_SEATS.find((row) =>
        row.seat === trimmed ||
        row.mention.toLowerCase() === trimmed.toLowerCase() ||
        row.role === trimmed.replace(/^@?pine[./ ]?/i, '').toLowerCase()
    );
    return found?.seat ?? trimmed;
}

export function grabLevel(value?: string | null): 'grab1' | 'grab2' | 'grab3' {
    if (value === 'grab2' || value === 'grab3') {
        return value;
    }
    return 'grab1';
}

export function buildSconceCard(opts: {
    id: string;
    title: string;
    body: string;
    seat?: string;
    grab_level?: string;
    windows?: Array<{ id: string; label: string; body: string }>;
}): SconceCard {
    const grab = grabLevel(opts.grab_level);
    const windows = opts.windows && opts.windows.length > 0
        ? opts.windows
        : [{ id: 'summary', label: opts.title, body: opts.body }];
    return {
        v: 1,
        kind: 'text',
        id: opts.id,
        title: opts.title,
        seat: normalizeSeat(opts.seat),
        grab_level: grab,
        body: opts.body,
        windows,
    };
}

export function formatToolText(dense: string, card: SconceCard | null, includeCard: boolean): string {
    if (!includeCard || !card) {
        return dense;
    }
    return `${dense}\n\n---\nSCONCE_CARD\n${JSON.stringify(card, null, 2)}\n`;
}
