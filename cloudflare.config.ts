import { defineConfig, bindings, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "hivly",
		entrypoint: "./src/worker.js",
		compatibilityDate: "2026-11-19",
		assets: {
			runWorkerFirst: true,
		},
		triggers: [
			triggers.fetch({ pattern: "hivly.live/*", zone: "hivly.live" }),
			triggers.fetch({ pattern: "www.hivly.live/*", zone: "hivly.live" }),
		],
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
