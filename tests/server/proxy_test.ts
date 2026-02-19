import { assertEquals, assertStringIncludes } from '@std/assert'
import fc from 'fast-check'
import { buildProxyTargetUrl, checkRateLimit, validateWfsParams } from '../../server/main.ts'

/**
 * 有効な WFS パラメータ名 arbitrary
 */
const arbParamKey = fc.stringOf(
	fc.char().filter((c) => /[a-zA-Z]/.test(c)),
	{ minLength: 1, maxLength: 20 }
)

/**
 * 有効な WFS パラメータ値 arbitrary
 */
const arbParamValue = fc.stringOf(
	fc.char().filter((c) => /[a-zA-Z0-9.,:]/.test(c)),
	{ minLength: 1, maxLength: 50 }
)

// --- buildProxyTargetUrl ---

Deno.test('buildProxyTargetUrl: GeoServer ベース URL が常に含まれる', () => {
	fc.assert(
		fc.property(
			fc.array(fc.tuple(arbParamKey, arbParamValue), { minLength: 1, maxLength: 5 }),
			(params) => {
				const query = new URLSearchParams(params).toString()
				const url = buildProxyTargetUrl(`http://localhost/api/wfs?${query}`)
				assertStringIncludes(url, 'tubvsig-so2sat-vm1.srv.mwn.de/geoserver/ows')
			}
		)
	)
})

Deno.test('buildProxyTargetUrl: クエリパラメータが保持される', () => {
	const url = buildProxyTargetUrl('http://localhost/api/wfs?service=WFS&version=2.0.0')
	assertStringIncludes(url, 'service=WFS')
	assertStringIncludes(url, 'version=2.0.0')
})

Deno.test('buildProxyTargetUrl: クエリなしの場合もベース URL を返す', () => {
	const url = buildProxyTargetUrl('http://localhost/api/wfs')
	assertEquals(url, 'https://tubvsig-so2sat-vm1.srv.mwn.de/geoserver/ows')
})

Deno.test('buildProxyTargetUrl: 任意のパラメータ数でも動作する', () => {
	fc.assert(
		fc.property(
			fc.array(fc.tuple(arbParamKey, arbParamValue), { minLength: 0, maxLength: 10 }),
			(params) => {
				const query = new URLSearchParams(params).toString()
				const inputUrl = query ? `http://localhost/api/wfs?${query}` : 'http://localhost/api/wfs'
				const result = buildProxyTargetUrl(inputUrl)

				// 結果は必ず GeoServer URL で始まる
				assertEquals(result.startsWith('https://tubvsig-so2sat-vm1.srv.mwn.de/geoserver/ows'), true)

				// パラメータがある場合は ? を含む
				if (params.length > 0) {
					assertStringIncludes(result, '?')
				}
			}
		)
	)
})

// --- validateWfsParams ---

Deno.test('validateWfsParams: WFS GetFeature は許可', () => {
	const result = validateWfsParams('http://localhost/api/wfs?service=WFS&request=GetFeature')
	assertEquals(result.valid, true)
})

Deno.test('validateWfsParams: WFS 以外のサービスは拒否', () => {
	fc.assert(
		fc.property(
			fc.string({ minLength: 1 }).filter((s) => s !== 'WFS'),
			(service) => {
				const result = validateWfsParams(
					`http://localhost/api/wfs?service=${encodeURIComponent(service)}&request=GetFeature`
				)
				assertEquals(result.valid, false)
			}
		)
	)
})

Deno.test('validateWfsParams: GetFeature 以外のリクエストは拒否', () => {
	const dangerous = ['Transaction', 'GetCapabilities', 'DescribeFeatureType', 'LockFeature']
	for (const request of dangerous) {
		const result = validateWfsParams(`http://localhost/api/wfs?service=WFS&request=${request}`)
		assertEquals(result.valid, false, `${request} should be rejected`)
	}
})

Deno.test('validateWfsParams: request パラメータなしは拒否', () => {
	const result = validateWfsParams('http://localhost/api/wfs?service=WFS')
	assertEquals(result.valid, false)
})

// --- checkRateLimit ---

Deno.test('checkRateLimit: 制限内のリクエストは許可', () => {
	const testIp = `test-${Date.now()}-allow`
	for (let i = 0; i < 60; i++) {
		assertEquals(checkRateLimit(testIp), true)
	}
})

Deno.test('checkRateLimit: 制限超過のリクエストは拒否', () => {
	const testIp = `test-${Date.now()}-deny`
	for (let i = 0; i < 60; i++) {
		checkRateLimit(testIp)
	}
	assertEquals(checkRateLimit(testIp), false)
})

Deno.test('checkRateLimit: 異なる IP は独立にカウント', () => {
	fc.assert(
		fc.property(fc.string({ minLength: 5, maxLength: 20 }), (ip) => {
			const uniqueIp = `pbt-${Date.now()}-${ip}`
			assertEquals(checkRateLimit(uniqueIp), true)
		})
	)
})
