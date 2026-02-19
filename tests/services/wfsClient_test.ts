import { assertEquals, assertStringIncludes } from '@std/assert'
import fc from 'fast-check'
import { buildWfsParams } from '../../src/services/wfsClient.ts'

/**
 * 有効な経度 arbitrary (-180 ~ 180)
 */
const arbLng = fc.double({ min: -180, max: 180, noNaN: true, noDefaultInfinity: true })

/**
 * 有効な緯度 arbitrary (-90 ~ 90)
 */
const arbLat = fc.double({ min: -90, max: 90, noNaN: true, noDefaultInfinity: true })

/**
 * 有効な bbox 文字列 arbitrary
 */
const arbBbox = fc
	.tuple(arbLng, arbLat, arbLng, arbLat)
	.map(([swLng, swLat, neLng, neLat]) => `${swLng},${swLat},${neLng},${neLat}`)

Deno.test('buildWfsParams: 必須パラメータが常に含まれる', () => {
	fc.assert(
		fc.property(arbBbox, (bbox) => {
			const params = buildWfsParams(bbox)
			assertEquals(params.get('service'), 'WFS')
			assertEquals(params.get('version'), '2.0.0')
			assertEquals(params.get('request'), 'GetFeature')
			assertEquals(params.get('outputFormat'), 'application/json')
			assertEquals(params.get('srsName'), 'EPSG:4326')
		})
	)
})

Deno.test('buildWfsParams: bbox に EPSG:4326 が付与される', () => {
	fc.assert(
		fc.property(arbBbox, (bbox) => {
			const params = buildWfsParams(bbox)
			const resultBbox = params.get('bbox') ?? ''
			assertStringIncludes(resultBbox, ',EPSG:4326')
			// 元の bbox 座標が保持されている
			assertStringIncludes(resultBbox, bbox)
		})
	)
})

Deno.test('buildWfsParams: typeName のデフォルト値', () => {
	const params = buildWfsParams('0,0,1,1')
	assertEquals(params.get('typeName'), 'global3D:lod1_global')
})

Deno.test('buildWfsParams: typeName を指定できる', () => {
	fc.assert(
		fc.property(arbBbox, fc.string({ minLength: 1 }), (bbox, typeName) => {
			const params = buildWfsParams(bbox, typeName)
			assertEquals(params.get('typeName'), typeName)
		})
	)
})

Deno.test('buildWfsParams: count 未指定時はパラメータに含まれない', () => {
	fc.assert(
		fc.property(arbBbox, (bbox) => {
			const params = buildWfsParams(bbox)
			assertEquals(params.has('count'), false)
		})
	)
})

Deno.test('buildWfsParams: count 指定時は文字列として設定される', () => {
	fc.assert(
		fc.property(arbBbox, fc.nat({ max: 10000 }), (bbox, count) => {
			const params = buildWfsParams(bbox, undefined, count)
			assertEquals(params.get('count'), count.toString())
		})
	)
})
