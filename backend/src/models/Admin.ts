import { DataTypes, Model, Optional, Sequelize } from 'sequelize';
import { sequelize } from '../utils/database';

export interface AdminAttributes {
  Admin_ID: number;
  Admin_Name: string;
  Username: string;
  Password: string;
  Email?: string;
  Phone?: string;
  Address?: string;
  Created_At?: Date;
  Updated_At?: Date;
}

export interface AdminCreationAttributes extends Optional<AdminAttributes, 'Admin_ID' | 'Created_At' | 'Updated_At'> {}

export class Admin extends Model<AdminAttributes, AdminCreationAttributes> implements AdminAttributes {
  public Admin_ID!: number;
  public Admin_Name!: string;
  public Username!: string;
  public Password!: string;
  public Email?: string;
  public Phone?: string;
  public Address?: string;
  public readonly Created_At!: Date;
  public readonly Updated_At!: Date;
}

Admin.init(
  {
    Admin_ID: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    Admin_Name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    Username: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    Password: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    Email: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,
    },
    Phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    Address: {
      type: DataTypes.TEXT,
      allowNull: true,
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
    tableName: 'admin',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
  }
);
