import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'

export default tseslint.config(
    { ignores: ['dist/**', 'node_modules/**', 'coverage/**'] },

    js.configs.recommended,
    ...tseslint.configs.recommended,
    ...pluginVue.configs['flat/essential'],

    {
        // Let .vue files use the TypeScript parser inside <script lang="ts">
        files: ['**/*.vue'],
        languageOptions: { parserOptions: { parser: tseslint.parser } },
    },

    {
        files: ['**/*.{ts,vue,js}'],
        rules: {
            // TypeScript already checks undefined names, and browser globals are not declared here
            'no-undef': 'off',
            '@typescript-eslint/no-explicit-any': 'warn',
            '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
            // v-html is an XSS risk. Warn so each use gets a conscious look.
            'vue/no-v-html': 'warn',
        },
    },
)