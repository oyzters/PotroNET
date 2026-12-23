const HASHTAG = /#([\p{L}\p{N}_]+)/gu;

export type TextPart = { text: string; tag?: string };

export function splitHashtags(text: string): TextPart[] {
    const parts: TextPart[] = [];
    let last = 0;
    for (const match of text.matchAll(HASHTAG)) {
        if (match.index > last) parts.push({ text: text.slice(last, match.index) });
        parts.push({ text: match[0], tag: match[1].toLowerCase() });
        last = match.index + match[0].length;
    }
    if (last < text.length) parts.push({ text: text.slice(last) });
    return parts;
}
