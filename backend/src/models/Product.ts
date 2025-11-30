import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../utils/database';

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

export interface ProductCreationAttributes extends Optional<ProductAttributes, 'Product_Id' | 'Created_At' | 'Updated_At'> {}

export class Product extends Model<ProductAttributes, ProductCreationAttributes> implements ProductAttributes {
  public Product_Id!: number;
  public Product_Name!: string;
  public Quantity?: number;
  public Brand?: string;
  public Price!: number;
  public Description?: string;
  public Amount?: number;
  public Category_Id?: number;
  public SKU?: string;
  public Cost_Price?: number;
  public Min_Stock_Level?: number;
  public Image_URL?: string;
  public Warranty_Year?: number;
  public Warranty_Month?: number;
  public Warranty_Details?: string;
  public Is_Active?: boolean;
  public readonly Created_At!: Date;
  public readonly Updated_At!: Date;
}

Product.init(
  {
    Product_Id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    Product_Name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    Quantity: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
    Brand: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    Price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    Description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    Category_Id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'category',
        key: 'Category_ID',
      },
    },
    SKU: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    Cost_Price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    Min_Stock_Level: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 5,
    },
    Image_URL: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    Warranty_Year: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    Warranty_Month: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    Warranty_Details: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Is_Active: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
    },
    Created_At: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    Updated_At: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'product',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
  }
);







































