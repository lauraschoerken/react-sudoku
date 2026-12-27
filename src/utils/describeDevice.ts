const BROWSERS: [RegExp, string][] = [
	[/Edg(e|A|iOS)?\//, 'Edge'],
	[/OPR\/|Opera/, 'Opera'],
	[/SamsungBrowser\//, 'Samsung Internet'],
	[/Firefox\/|FxiOS\//, 'Firefox'],
	[/Chrome\/|CriOS\//, 'Chrome'],
	[/Safari\//, 'Safari'],
]

const SYSTEMS: [RegExp, string][] = [
	[/iPhone/, 'iPhone'],
	[/iPad/, 'iPad'],
	[/Android/, 'Android'],
	[/Windows/, 'Windows'],
	[/Mac OS X|Macintosh/, 'Mac'],
	[/Linux/, 'Linux'],
]

const find = (list: [RegExp, string][], text: string) =>
	list.find(([pattern]) => pattern.test(text))?.[1]

/** «Chrome · Windows» a partir de lo que envía el navegador, o null si no se reconoce. */
export function describeDevice(userAgent?: string | null): string | null {
	if (!userAgent) return null
	const parts = [find(BROWSERS, userAgent), find(SYSTEMS, userAgent)].filter(Boolean)
	return parts.length > 0 ? parts.join(' · ') : null
}
