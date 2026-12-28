import type { Linter } from 'eslint';

export const DESIGN_RULES: { pattern: RegExp; message: string }[];
export const designRules: Linter.Config;
