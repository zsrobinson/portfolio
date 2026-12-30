import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from '@astrojs/cloudflare/entrypoints/server' with { type: 'cf-worker' };

export default defineConfig({
	worker: {
		name: "portfolio",
		compatibilityDate: "2026-12-17",
		compatibilityFlags: ['global_fetch_strictly_public'],
		entrypoint,
		workersDev: false,
		env: {
			ASSETS: bindings.assets(),
			BUCKET: bindings.r2(),

			// cloudflare access app that protects /admin
			ACCESS_TEAM_DOMAIN: bindings.text("https://zsrobinson.cloudflareaccess.com"),
			ACCESS_AUD: bindings.text("ce6d3f4cdec12eab121737d046dab2b00dd802fb6926758a394c171651336af9"),

			// github oauth app for signing in to comment
			GITHUB_CLIENT_ID: bindings.text("Ov23lilMdXoQoPcZ2YFN"),
			GITHUB_CLIENT_SECRET: bindings.secret(),

			// github token for publishing posts to the repo
			GITHUB_TOKEN: bindings.secret(),
		},
		observability: {
			enabled: true,
		},
	},
});
