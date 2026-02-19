import { Hono } from 'hono'
import { cors } from 'hono/cors'

const GEOSERVER_BASE_URL = 'https://tubvsig-so2sat-vm1.srv.mwn.de/geoserver/ows'

const REQUEST_TIMEOUT = 30_000

/**
 * CORS 許可オリジン
 *
 * GitHub Pages (本番) と localhost (開発) を許可。
 */
const ALLOWED_ORIGINS = [
	'https://tokadev64.github.io',
	'http://localhost:3000',
	'http://localhost:5173',
]

/**
 * 許可する WFS リクエストタイプ
 *
 * GetFeature のみ許可。Transaction, GetCapabilities 等は拒否。
 */
const ALLOWED_WFS_REQUESTS = new Set(['GetFeature'])

/**
 * レート制限: 1分あたりの最大リクエスト数
 */
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 60

const rateLimitMap = new Map<string, { count: number; resetAt: number }>()

/**
 * IP ベースのレート制限チェック
 *
 * @returns true: 許可, false: 制限超過
 */
export function checkRateLimit(ip: string): boolean {
	const now = Date.now()
	const entry = rateLimitMap.get(ip)

	if (!entry || now >= entry.resetAt) {
		rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
		return true
	}

	if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
		return false
	}

	entry.count++
	return true
}

/**
 * WFS リクエストパラメータを検証
 *
 * service=WFS かつ request=GetFeature のみ許可。
 */
export function validateWfsParams(url: string): { valid: boolean; reason?: string } {
	const parsed = new URL(url)
	const service = parsed.searchParams.get('service')
	const request = parsed.searchParams.get('request')

	if (service !== 'WFS') {
		return { valid: false, reason: 'Only WFS service is allowed' }
	}

	if (!request || !ALLOWED_WFS_REQUESTS.has(request)) {
		return {
			valid: false,
			reason: `Only ${[...ALLOWED_WFS_REQUESTS].join(', ')} requests are allowed`,
		}
	}

	return { valid: true }
}

/**
 * GeoServer へのプロキシ先 URL を構築
 *
 * リクエスト URL のクエリパラメータをそのまま GeoServer に転送する。
 */
export function buildProxyTargetUrl(requestUrl: string): string {
	const url = new URL(requestUrl)
	return `${GEOSERVER_BASE_URL}${url.search}`
}

export const app = new Hono()

// CORS ミドルウェア（GitHub Pages + localhost からのアクセスを許可）
app.use(
	'/api/*',
	cors({
		origin: ALLOWED_ORIGINS,
		allowMethods: ['GET', 'OPTIONS'],
		allowHeaders: ['Content-Type', 'Accept'],
		maxAge: 86400,
	})
)

/**
 * WFS プロキシ
 *
 * GitHub Pages からクロスオリジンでアクセスされる。
 * - CORS ミドルウェアで許可オリジンを制限
 * - WFS GetFeature リクエストのみ許可（SSRF 対策）
 * - IP ベースのレート制限（DDoS 中継防止）
 */
app.get('/api/wfs', async (c) => {
	// レート制限チェック
	const clientIp = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
	if (!checkRateLimit(clientIp)) {
		return c.text('Too Many Requests', 429)
	}

	// WFS パラメータ検証
	const validation = validateWfsParams(c.req.url)
	if (!validation.valid) {
		return c.text(`Bad Request: ${validation.reason}`, 400)
	}

	const targetUrl = buildProxyTargetUrl(c.req.url)

	const controller = new AbortController()
	const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)

	try {
		const upstream = await fetch(targetUrl, {
			headers: { Accept: 'application/json' },
			signal: controller.signal,
		})

		const contentType = upstream.headers.get('Content-Type') || 'application/json'

		return new Response(upstream.body, {
			status: upstream.status,
			headers: { 'Content-Type': contentType },
		})
	} catch (error) {
		if (error instanceof DOMException && error.name === 'AbortError') {
			return c.text('Gateway Timeout', 504)
		}
		return c.text('Bad Gateway', 502)
	} finally {
		clearTimeout(timeoutId)
	}
})

// テスト時にサーバーが起動しないよう、直接実行時のみ起動
if (import.meta.main) {
	Deno.serve(app.fetch)
}
