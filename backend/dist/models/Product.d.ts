import { Model, Optional } from 'sequelize';
export interface ProductAttributes {
    Product_Id: number;
    Product_Name: string;
    Quantity?: number;
    Brand?: string;
    Price: number;
    Description?: string;
    Amount?: number;
    Category_Id?: number;
    SKU?: string;
    Cost_Price?: number;
    Min_Stock_Level?: number;
    Image_URL?: string;
    Warranty_Year?: number;
    Warranty_Month?: number;
    Warranty_Details?: string;
    Is_Active?: boolean;
    Created_At?: Date;
    Updated_At?: Date;
}
export interface ProductCreationAttributes extends Optional<ProductAttributes, 'Product_Id' | 'Created_At' | 'Updated_At'> {
}
export declare class Product extends Model<ProductAttributes, ProductCreationAttributes> implements ProductAttributes {
    Product_Id: number;
    Product_Name: string;
    Quantity?: number;
    Brand?: string;
    Price: number;
    Description?: string;
    Amount?: number;
    Category_Id?: number;
    SKU?: string;
    Cost_Price?: number;
    Min_Stock_Level?: number;
    Image_URL?: string;
    Warranty_Year?: number;
    Warranty_Month?: number;
    Warranty_Details?: string;
    Is_Active?: boolean;
    readonly Created_At: Date;
    readonly Updated_At: Date;
}
//# sourceMappingURL=Product.d.ts.map