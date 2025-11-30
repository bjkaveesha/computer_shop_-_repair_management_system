import { Model, Optional } from 'sequelize';
export interface CategoryAttributes {
    Category_ID: number;
    Category_Name: string;
    Description?: string;
    Parent_Category_ID?: number;
    Is_Active?: boolean;
    Created_At?: Date;
}
export interface CategoryCreationAttributes extends Optional<CategoryAttributes, 'Category_ID' | 'Created_At'> {
}
export declare class Category extends Model<CategoryAttributes, CategoryCreationAttributes> implements CategoryAttributes {
    Category_ID: number;
    Category_Name: string;
    Description?: string;
    Parent_Category_ID?: number;
    Is_Active?: boolean;
    readonly Created_At: Date;
}
//# sourceMappingURL=Category.d.ts.map