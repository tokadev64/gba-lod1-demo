/// <reference types="vite/client" />

interface ImportMetaEnv {
	/** WFS プロキシ URL（Deno Deploy） */
	readonly VITE_WFS_PROXY_URL?: string
}

interface ImportMeta {
	readonly env: ImportMetaEnv
}

declare module '*.vue' {
	import type { DefineComponent } from 'vue'
	const component: DefineComponent<object, object, unknown>
	export default component
}
