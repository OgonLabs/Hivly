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
			triggers.fetch({ pattern: "*.hivly.live/*", zone: "hivly.live" }),
		],
		env: {
			ASSETS: bindings.assets(),
			SEND_EMAIL: bindings.sendEmail({
				destinationAddress: "abhinavmaurya6672@gmail.com",
			}),
			CONTACT_KV: bindings.kv({
				id: "3d099617b93f432f871992be3701391a",
			}),
		},
	},
});
