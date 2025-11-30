/**
 * Generate unique category ID with different prefixes for levels:
 * - Parent: Pcat001
 * - Subcategory: Scat001
 * Uses nanoid to ensure uniqueness within each prefix scope.
 */
export declare function generateCategoryId(level?: 'parent' | 'sub'): Promise<string>;
/**
 * Generate unique product ID in format: prd001, prd002, etc.
 * Uses nanoid to ensure uniqueness
 */
export declare function generateProductId(): Promise<string>;
/**
 * Generate a unique SKU like SKU-AB12CD34
 */
export declare function generateSku(): Promise<string>;
//# sourceMappingURL=idGenerator.d.ts.map