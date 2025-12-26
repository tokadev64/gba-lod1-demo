import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
	// GitHub Pages用: リポジトリ名に合わせて変更してください
	// 例: https://username.github.io/gba-lod1-demo/ の場合は '/gba-lod1-demo/'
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
	},
	build: {
		outDir: 'dist',
		sourcemap: true,
	},
})
