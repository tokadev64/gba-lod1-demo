/**
 * Nominatim 逆ジオコーディングクライアント
 * OpenStreetMap の Nominatim API を使用して座標から住所情報を取得
 */

/**
 * 住所情報
 */
export interface AddressInfo {
	/** 表示用の完全な住所 */
	displayName: string
	/** 建物名（あれば） */
	buildingName?: string
	/** 町丁目 */
	neighbourhood?: string
	/** 区 */
	quarter?: string
	/** 市区町村 */
	city?: string
	/** 都道府県 */
	state?: string
	/** 国 */
	country?: string
	/** 郵便番号 */
	postcode?: string
}

/**
 * Nominatim API レスポンス
 */
interface NominatimResponse {
	display_name: string
	name?: string
	address?: {
		building?: string
		house_number?: string
		road?: string
		neighbourhood?: string
		quarter?: string
		suburb?: string
		city?: string
		town?: string
		village?: string
		county?: string
		state?: string
		'ISO3166-2-lvl4'?: string
		postcode?: string
		country?: string
		country_code?: string
	}
}

const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org'

/**
 * レート制限: Nominatim利用規約に準拠 (1リクエスト/秒)
 */
const RATE_LIMIT_MS = 1000

/**
 * キャッシュの有効期限 (5分)
 */
const CACHE_TTL_MS = 5 * 60 * 1000

/**
 * キャッシュエントリ
 */
interface CacheEntry {
	data: AddressInfo | null
	timestamp: number
}

/**
 * 座標キャッシュ (小数点4桁で丸めてキー化)
 */
const geocodeCache = new Map<string, CacheEntry>()

/**
 * 最後のリクエスト時刻
 */
let lastRequestTime = 0

/**
 * 座標からキャッシュキーを生成 (小数点4桁で丸め)
 */
export function getCacheKey(lat: number, lng: number): string {
	return `${lat.toFixed(4)},${lng.toFixed(4)}`
}

/**
 * レート制限を適用して待機
 */
async function applyRateLimit(): Promise<void> {
	const now = Date.now()
	const elapsed = now - lastRequestTime
	if (elapsed < RATE_LIMIT_MS) {
		await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_MS - elapsed))
	}
	lastRequestTime = Date.now()
}

/**
 * ISO 3166-2 コードから日本の都道府県名へのマッピング
 */
const JP_PREFECTURE_MAP: Record<string, string> = {
	'JP-01': '北海道',
	'JP-02': '青森県',
	'JP-03': '岩手県',
	'JP-04': '宮城県',
	'JP-05': '秋田県',
	'JP-06': '山形県',
	'JP-07': '福島県',
	'JP-08': '茨城県',
	'JP-09': '栃木県',
	'JP-10': '群馬県',
	'JP-11': '埼玉県',
	'JP-12': '千葉県',
	'JP-13': '東京都',
	'JP-14': '神奈川県',
	'JP-15': '新潟県',
	'JP-16': '富山県',
	'JP-17': '石川県',
	'JP-18': '福井県',
	'JP-19': '山梨県',
	'JP-20': '長野県',
	'JP-21': '岐阜県',
	'JP-22': '静岡県',
	'JP-23': '愛知県',
	'JP-24': '三重県',
	'JP-25': '滋賀県',
	'JP-26': '京都府',
	'JP-27': '大阪府',
	'JP-28': '兵庫県',
	'JP-29': '奈良県',
	'JP-30': '和歌山県',
	'JP-31': '鳥取県',
	'JP-32': '島根県',
	'JP-33': '岡山県',
	'JP-34': '広島県',
	'JP-35': '山口県',
	'JP-36': '徳島県',
	'JP-37': '香川県',
	'JP-38': '愛媛県',
	'JP-39': '高知県',
	'JP-40': '福岡県',
	'JP-41': '佐賀県',
	'JP-42': '長崎県',
	'JP-43': '熊本県',
	'JP-44': '大分県',
	'JP-45': '宮崎県',
	'JP-46': '鹿児島県',
	'JP-47': '沖縄県',
}

/**
 * 座標から住所情報を取得（逆ジオコーディング）
 * - キャッシュ機能付き（5分間有効）
 * - レート制限対応（1リクエスト/秒）
 *
 * @param lat - 緯度
 * @param lng - 経度
 * @returns 住所情報
 */
export async function reverseGeocode(lat: number, lng: number): Promise<AddressInfo | null> {
	const cacheKey = getCacheKey(lat, lng)

	// キャッシュ確認
	const cached = geocodeCache.get(cacheKey)
	if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
		return cached.data
	}

	// レート制限適用
	await applyRateLimit()

	const params = new URLSearchParams({
		format: 'json',
		lat: lat.toString(),
		lon: lng.toString(),
		zoom: '18',
		addressdetails: '1',
	})

	const url = `${NOMINATIM_BASE_URL}/reverse?${params.toString()}`

	try {
		const response = await fetch(url, {
			headers: {
				'User-Agent': 'GlobalBuildingAtlas-Demo/1.0',
				Accept: 'application/json',
			},
		})

		if (!response.ok) {
			console.warn('[geocodeClient] Nominatim request failed:', response.status)
			return null
		}

		const data = (await response.json()) as NominatimResponse

		if (!data.address) {
			// キャッシュにnullも保存（同じ座標への再リクエスト防止）
			geocodeCache.set(cacheKey, { data: null, timestamp: Date.now() })
			return null
		}

		const addr = data.address

		// 都道府県を取得（ISO3166-2-lvl4 コードから都道府県名に変換）
		let state = addr.state
		if (!state && addr['ISO3166-2-lvl4']) {
			const isoCode = addr['ISO3166-2-lvl4']
			state = JP_PREFECTURE_MAP[isoCode] || isoCode
		}

		const result: AddressInfo = {
			displayName: data.display_name,
			buildingName: addr.building || data.name,
			neighbourhood: addr.neighbourhood || addr.suburb,
			quarter: addr.quarter,
			city: addr.city || addr.town || addr.village || addr.county,
			state,
			country: addr.country,
			postcode: addr.postcode,
		}

		// キャッシュに保存
		geocodeCache.set(cacheKey, { data: result, timestamp: Date.now() })

		return result
	} catch (error) {
		console.warn('[geocodeClient] Reverse geocode failed:', error)
		return null
	}
}

export const geocodeClient = {
	reverseGeocode,
}

export default geocodeClient
