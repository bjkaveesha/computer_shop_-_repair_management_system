import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../utils/database';

export interface CategoryAttributes {
  Category_ID: number;
  Category_Name: string;
  Description?: string;
  Parent_Category_ID?: number;
  Is_Active?: boolean;
  Created_At?: Date;
}

export interface CategoryCreationAttributes extends Optional<CategoryAttributes, 'Category_ID' | 'Created_At'> {}

export class Category extends Model<CategoryAttributes, CategoryCreationAttributes> implements CategoryAttributes {
  public Category_ID!: number;
  public Category_Name!: string;
  public Description?: string;
  public Parent_Category_ID?: number;
  public Is_Active?: boolean;
  public readonly Created_At!: Date;
}

Category.init(
  {
    Category_ID: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    Category_Name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    Description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Parent_Category_ID: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'category',
        key: 'Category_ID',
      },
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
  },
  {
    sequelize,
    tableName: 'category',
    timestamps: false,
  }
);
