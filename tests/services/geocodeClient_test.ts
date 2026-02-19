import { assertEquals } from '@std/assert'
import fc from 'fast-check'
import { getCacheKey } from '../../src/services/geocodeClient.ts'

/**
 * 有効な緯度 arbitrary
 */
const arbLat = fc.double({ min: -90, max: 90, noNaN: true, noDefaultInfinity: true })

/**
 * 有効な経度 arbitrary
 */
const arbLng = fc.double({ min: -180, max: 180, noNaN: true, noDefaultInfinity: true })

Deno.test('getCacheKey: 冪等性 - 同じ座標は常に同じキーを返す', () => {
	fc.assert(
		fc.property(arbLat, arbLng, (lat, lng) => {
			const key1 = getCacheKey(lat, lng)
			const key2 = getCacheKey(lat, lng)
			assertEquals(key1, key2)
		})
	)
})

Deno.test('getCacheKey: フォーマット - "lat,lng" の形式', () => {
	fc.assert(
		fc.property(arbLat, arbLng, (lat, lng) => {
			const key = getCacheKey(lat, lng)
			const parts = key.split(',')
			assertEquals(parts.length, 2)
			// 各部分が有効な数値文字列
			assertEquals(Number.isNaN(Number(parts[0])), false)
			assertEquals(Number.isNaN(Number(parts[1])), false)
		})
	)
})

Deno.test('getCacheKey: 4桁丸め済み座標を再入力しても同一キー', () => {
	// 整数 / 10000 で生成した座標は正確な4桁小数。
	// 負のゼロ問題 (-5e-324 → "-0.0000") を回避するため整数ベースで生成。
	const arbLat4d = fc.integer({ min: -900000, max: 900000 }).map((n) => n / 10000)
	const arbLng4d = fc.integer({ min: -1800000, max: 1800000 }).map((n) => n / 10000)

	fc.assert(
		fc.property(arbLat4d, arbLng4d, (lat, lng) => {
			const key = getCacheKey(lat, lng)
			const [latStr, lngStr] = key.split(',')
			// 丸め済みの値を再入力しても同一キー（冪等性の別表現）
			const key2 = getCacheKey(Number(latStr), Number(lngStr))
			assertEquals(key, key2)
		})
	)
})

Deno.test('getCacheKey: 小数4桁精度 - 各部分が小数4桁', () => {
	fc.assert(
		fc.property(arbLat, arbLng, (lat, lng) => {
			const key = getCacheKey(lat, lng)
			const [latStr, lngStr] = key.split(',')

			// 小数点以下の桁数が 4 桁
			const latDecimals = latStr.includes('.') ? latStr.split('.')[1].length : 0
			const lngDecimals = lngStr.includes('.') ? lngStr.split('.')[1].length : 0
			assertEquals(latDecimals, 4)
			assertEquals(lngDecimals, 4)
		})
	)
})
