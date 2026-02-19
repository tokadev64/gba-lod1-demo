/**
 * 都市プリセット定義
 *
 * GlobalBuildingAtlas でLoD1建物データが提供される都市を定義。
 * 座標系: WGS84 (EPSG:4326)
 */

export interface City {
	/** 英語名 */
	name: string
	/** 日本語名 */
	nameJa: string
	/** 中心座標 [lng, lat] */
	center: [number, number]
	/** 推奨ズームレベル */
	zoom: number
}

export const CITIES: readonly City[] = [
	{ name: 'Munich', nameJa: 'ミュンヘン', center: [11.576, 48.137], zoom: 16 },
	{ name: 'Freiburg', nameJa: 'フライブルク', center: [7.849, 47.999], zoom: 16 },
	{ name: 'Wakayama', nameJa: '和歌山', center: [135.168, 34.23], zoom: 16 },
	{ name: 'Buenos Aires', nameJa: 'ブエノスアイレス', center: [-58.382, -34.604], zoom: 16 },
	{ name: 'Launceston', nameJa: 'ローンセストン', center: [147.139, -41.44], zoom: 16 },
	{ name: 'Omaha', nameJa: 'オマハ', center: [-95.934, 41.256], zoom: 16 },
	{ name: 'Lagos', nameJa: 'ラゴス', center: [3.379, 6.524], zoom: 16 },
	{ name: 'Cairo', nameJa: 'カイロ', center: [31.236, 30.044], zoom: 16 },
	{ name: 'Mumbai', nameJa: 'ムンバイ', center: [72.878, 19.076], zoom: 16 },
	{ name: 'Surat', nameJa: 'スーラト', center: [72.831, 21.17], zoom: 16 },
	{ name: 'Bangkok', nameJa: 'バンコク', center: [100.502, 13.756], zoom: 16 },
	{ name: 'Sydney', nameJa: 'シドニー', center: [151.209, -33.869], zoom: 16 },
	{ name: 'Brisbane', nameJa: 'ブリスベン', center: [153.028, -27.468], zoom: 16 },
] as const
