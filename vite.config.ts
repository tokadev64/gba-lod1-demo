import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
	base: process.env.GITHUB_ACTIONS ? '/gba-lod1-demo/' : '/',
	plugins: [vue()],
	resolve: {
		alias: {
			'@': '/src',
		},
	},
	server: {
		port: 3000,
		open: true,
		proxy: {
			'/api/wfs': {
				target: 'https://tubvsig-so2sat-vm1.srv.mwn.de',
				changeOrigin: true,
				rewrite: (path) => path.replace('/api/wfs', '/geoserver/ows'),
			},
		},
	},
	build: {
		outDir: 'dist',
		sourcemap: true,
	},
})
