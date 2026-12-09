/**
 * Name rules for editing a user's name from the admin Users page. They match
 * the app's src/app/shared/utils/name-validators.ts, so a name saved here
 * passes the app's own form when that person next edits their profile.
 */

/** Longest first or last name. firestore.rules caps both at 50. */
const NAME_PART_MAX_LENGTH = 50;

/** Longest full name. firestore.rules caps it at 100. */
const FULL_NAME_MAX_LENGTH = 100;

/** Letters in any script, combining marks, spaces, hyphens, periods, both apostrophes. */
const NAME_CHARS = /^[\p{L}\p{M} '’.-]+$/u;
const HAS_LETTER = /\p{L}/u;

/** Trimmed, whitespace collapsed, Unicode NFC: a name as the app saves it. */
export function normalizeName(value: string | null | undefined): string {
  return String(value ?? '').trim().replace(/\s+/g, ' ').normalize('NFC');
}

/** fullName as the app saves it: first and last joined. */
export function joinName(firstName: string, lastName: string): string {
  return normalizeName(`${firstName} ${lastName}`);
}

/** What's wrong with a first and last name, or null when both can be saved. */
export function nameProblem(firstName: string, lastName: string): string | null {
  const parts: [string, string][] = [[firstName, 'First name'], [lastName, 'Last name']];
  for (const [value, label] of parts) {
    const name = normalizeName(value);
    if (!name) return `Enter a ${label.toLowerCase()}.`;
    if (!NAME_CHARS.test(name) || !HAS_LETTER.test(name)) {
      return `${label} can only use letters, spaces, hyphens, apostrophes and periods.`;
    }
    if (Array.from(name).length > NAME_PART_MAX_LENGTH) {
      return `${label} can be at most ${NAME_PART_MAX_LENGTH} characters.`;
    }
  }
  if (Array.from(joinName(firstName, lastName)).length > FULL_NAME_MAX_LENGTH) {
    return `First and last name together can be at most ${FULL_NAME_MAX_LENGTH} characters.`;
  }
  return null;
}
