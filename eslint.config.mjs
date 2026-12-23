import { defineConfig } from "eslint/config";
import globals from "globals";
import js from "@eslint/js";

export default defineConfig([
	js.configs.recommended,
	{
		files: ["**/*.js"],
		languageOptions: {
			sourceType: "commonjs",
			globals: { ...globals.browser, ...globals.node, Log: "readonly", Module: "readonly", config: "readonly" }
		}
	},
	{
		files: ["**/*.mjs"],
		languageOptions: { sourceType: "module", globals: globals.node }
	}
]);
