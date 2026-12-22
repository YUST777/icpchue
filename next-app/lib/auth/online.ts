/**
 * Online members are people from outside Horus University who signed up with Google. A row in online_members is what
 * makes an account an online one. The two sides never meet: not on a board, in the arena or in a statistic.
 */

/** SQL that keeps one side of the accounts. `user` is the column with the account's id. */
export const sideClause = (online: boolean, user = 'u.id') => `AND ${online ? '' : 'NOT '}EXISTS (SELECT 1 FROM online_members o WHERE o.user_id = ${user})`;

/** The id in a profile link: a Horus student ID, or an online member's own id. */
export const isPublicId = (id: string) => /^(\d{7,10}|g[0-9a-f]{10})$/.test(id);

/** SQL for the name others see: what an online member wrote, or what a Horus member picked, or the registered one. */
export const shownName = (user = 'u.id', name = 'a.name', online = 'om') => `COALESCE(${online}.display_name, (SELECT mn.shown_name FROM member_names mn WHERE mn.user_id = ${user}), ${name})`;
/** SQL for the username someone picked, or null. */
export const usernameOf = (user = 'u.id') => `(SELECT mn.username FROM member_names mn WHERE mn.user_id = ${user})`;

/** Starts with a letter and never looks like a public id, so a profile link has one meaning. */
export const isUsername = (name: string) => /^[a-z][a-z0-9_]{2,19}$/.test(name) && !isPublicId(name);
const KEPT = /^(admin|administrator|root|system|official|staff|support|help|owner|founder|mentor|instructor|moderator|contact|null|undefined|icpc.*|hue|horus)\d*$/;
/** What is wrong with a username, in words for the member. */
export function usernameProblem(name: string): string | null {
    if (name.length < 3 || name.length > 20) return 'A username has 3 to 20 characters.';
    if (!/^[a-z]/.test(name)) return 'Start with an English letter.';
    if (!/^[a-z0-9_]+$/.test(name)) return 'Use English letters, numbers and _ only.';
    return isUsername(name) && !KEPT.test(name) ? null : 'This username is not available.';
}

/** Letters of any alphabet, no digits or symbols, so a name can never look like an encrypted value or a link. */
export function cleanName(raw: unknown): string | null {
    const name = String(raw ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
    return name.length >= 2 && name.length <= 40 && /^\p{L}[\p{L}\p{M} .'’-]*$/u.test(name) ? name : null;
}

const CODES = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MQ MR MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NZ OM PA PE PF PG PH PK PL PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE ZA ZM ZW'.split(' ');
const names = new Intl.DisplayNames(['en'], { type: 'region' });
export const countryName = (code?: string | null) => (code && CODES.includes(code) ? names.of(code) ?? code : undefined);
export const cleanCountry = (raw: unknown) => (CODES.includes(raw as string) ? (raw as string) : null);
export const COUNTRIES = CODES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, 'en'));
