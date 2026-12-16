import { getProperty, hasProperty } from "inidot";

/**
 * Record a missing translation key inside `target`, mirroring the nested
 * shape inidot's `setProperty` would build for a dotted key.
 *
 * Translation keys can be dotted paths (e.g. log action field paths like
 * `المرفقات.ملفات طباعة[0]`), and a shorter key may already be recorded as
 * `null` (a plain `t("المرفقات")` miss stores `target.المرفقات = null`).
 * inidot's `setIn` only creates intermediate nodes for `undefined` values,
 * so a later deeper miss walks into that `null` and crashes with
 * `TypeError: null is not an object (evaluating 'cur[key] = value')`.
 * This upgrades `null` (and any other non-object) intermediates to objects
 * instead of walking into them, and drops prototype-polluting segments the
 * same way inidot's parser does.
 */
function recordUnfound(target: Record<string, unknown>, path: string) {
	const segments = path.split(".").filter(Boolean);
	let node: Record<string, unknown> = target;

	for (let i = 0; i < segments.length; i++) {
		const segment = segments[i];
		if (segment === undefined) return;
		if (
			segment === "__proto__" ||
			segment === "prototype" ||
			segment === "constructor"
		)
			return;

		// Last segment: the leaf key of the missing translation.
		if (i === segments.length - 1) {
			node[segment] = null;
			return;
		}

		const child = node[segment];
		if (
			child === null ||
			child === undefined ||
			typeof child !== "object" ||
			Array.isArray(child)
		)
			node[segment] = {};
		node = node[segment] as Record<string, unknown>;
	}
}

function formatUnfoundTranslation(
	input: string,
	language: LanguagesType,
): string {
	input = decodeURI(input);
	if (input.includes(".")) {
		if (input.includes("..")) return input;
		input = input.split(".").pop() ?? "";
	}

	const formatSupportedLanguages: LanguagesType[] = ["en", "es", "fr"];
	if (
		!formatSupportedLanguages.includes(language) ||
		input.toUpperCase() === input
	)
		return input;

	const lowercaseWordsMap: Record<LanguagesType, string[]> = {
		ar: [],
		en: [
			"is",
			"and",
			"or",
			"but",
			"the",
			"an",
			"a",
			"as",
			"at",
			"to",
			"in",
			"on",
		],
		es: [
			"y",
			"o",
			"pero",
			"el",
			"la",
			"los",
			"las",
			"un",
			"una",
			"de",
			"del",
			"al",
			"en",
			"con",
			"por",
			"para",
			"sin",
			"sobre",
		],
		fr: [
			"et",
			"ou",
			"mais",
			"le",
			"la",
			"les",
			"un",
			"une",
			"des",
			"du",
			"de",
			"dans",
			"en",
			"sur",
			"avec",
			"pour",
			"sans",
			"chez",
			"par",
		],
	};

	const lowercaseWords = lowercaseWordsMap[language] ?? lowercaseWordsMap.en;

	if (input.length === 2)
		return lowercaseWords.includes(input.toLowerCase())
			? input.toLowerCase()
			: input.toUpperCase();

	// Split by capital letters and underscores
	const words = input.split(/_(?![A-Z]+)|(?<=[a-z])(?=[A-Z])/);

	// Process each word
	const formattedWords = words.map((word, index) => {
		if (word.charAt(0) === "_") word = word.slice(1);

		if (word.toUpperCase() === word) return word.trim();

		// Capitalize the first character
		if (index === 0 || !lowercaseWords.includes(word.toLowerCase()))
			return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();

		// Check if the word is in the linking or lowercase words and convert to lowercase
		if (lowercaseWords.includes(word.toLowerCase())) return word.toLowerCase();

		// Replace underscores with space
		const wordWithoutUnderscore = word.replace("_", " ");

		// Add space before each capitalized character
		return wordWithoutUnderscore
			.replace(/([A-Z])/g, " $1")
			.trim()
			.toLowerCase();
	});

	// Join the formatted words with spaces
	return formattedWords.join(" ");
}

/**
 * Interpolate variables into a translation string
 * Supports both {{variable}} and {variable} syntax
 */
function interpolate(text: string, params: Record<string, unknown>): string {
	return text.replace(/\{\{?\s*(\w+)\s*\}?\}/g, (_, key) => {
		return params[key] !== undefined ? String(params[key]) : `{${key}}`;
	});
}

/**
 * Get plural form based on count and language rules
 */
function getPluralForm(
	count: number,
	language: LanguagesType,
): "zero" | "one" | "two" | "few" | "many" | "other" {
	// English pluralization rules
	if (language === "en") {
		if (count === 0) return "zero";
		if (count === 1) return "one";
		return "other";
	}

	// Arabic pluralization rules
	if (language === "ar") {
		if (count === 0) return "zero";
		if (count === 1) return "one";
		if (count === 2) return "two";
		const mod100 = count % 100;
		if (mod100 >= 3 && mod100 <= 10) return "few";
		if (mod100 >= 11 && mod100 <= 99) return "many";
		return "other";
	}

	// French pluralization rules
	if (language === "fr") {
		if (count === 0 || count === 1) return "one";
		return "other";
	}

	// Spanish pluralization rules
	if (language === "es") {
		if (count === 1) return "one";
		return "other";
	}

	// Default
	return count === 1 ? "one" : "other";
}

/**
 * Handle plural translations
 */
function handlePlural(
	translation: unknown,
	count: number,
	language: LanguagesType,
	params?: Record<string, unknown>,
): string {
	if (typeof translation === "string")
		return interpolate(translation, { ...params, count });

	const pluralForm = getPluralForm(count, language);
	const translationRecord =
		translation && typeof translation === "object"
			? (translation as Record<string, unknown>)
			: {};

	// Try to find the exact form, then fallback to more general forms
	for (const form of [pluralForm, "other", "one"]) {
		const value = translationRecord[form];
		if (typeof value === "string") {
			let result = value;
			if (params) {
				result = interpolate(result, { ...params, count });
			}
			return result;
		}
	}

	return String(translation);
}

type TranslationParams = Record<string, unknown> & {
	count?: number;
	returnObjects?: boolean;
};

export default function (
	key: string | number | null | undefined,
	params?: TranslationParams,
): string {
	if (!key) return "";
	if (typeof key !== "string") return String(key);

	const translationsState = useState<TranslationsType>("translations");
	const database = useState<Database>("database");
	const Language = useScopedCookie<LanguagesType>(
		"language",
		database.value?.slug,
	);
	// Marketing pages (and the language picker's first paint) have no language
	// cookie yet. Loading already falls back to English; lookup must use the
	// same default or every key renders as its raw identifier on first visit.
	const language = Language.value ?? "en";

	if (!hasProperty(translationsState.value ?? {}, `${language}.${key}`)) {
		const unfoundTranslationsState = useState<TranslationsType>(
			"unfoundTranslations",
		);
		if (!unfoundTranslationsState.value)
			unfoundTranslationsState.value = {} as TranslationsType;
		recordUnfound(unfoundTranslationsState.value, key);
	}

	let translation =
		getProperty(translationsState.value ?? {}, `${language}.${key}`) ??
		formatUnfoundTranslation(key, language);

	if (params?.returnObjects) return translation;

	// Handle pluralization if count is provided
	if (params?.count !== undefined) {
		translation = handlePlural(translation, params.count, language, params);
	}
	// Handle interpolation if params are provided
	else if (params && typeof translation === "string") {
		translation = interpolate(translation, params);
	}

	// If the value is still not a string (e.g. the key is a parent node with
	// nested translations, like t("form")), return just the key instead of the
	// object it resolved to.
	if (typeof translation !== "string") return key;

	return translation;
}
