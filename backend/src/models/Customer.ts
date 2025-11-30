import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../utils/database';

export interface CustomerAttributes {
  customer_Id: number;
  Name: string;
  Address?: string;
  Contact_number?: string;
  email?: string;
  NIC?: string;
  UserName?: string;
  Password?: string;
  Created_At?: Date;
  Updated_At?: Date;
}

export interface CustomerCreationAttributes extends Optional<CustomerAttributes, 'customer_Id' | 'Created_At' | 'Updated_At'> {}

export class Customer extends Model<CustomerAttributes, CustomerCreationAttributes> implements CustomerAttributes {
  public customer_Id!: number;
  public Name!: string;
  public Address?: string;
  public Contact_number?: string;
  public email?: string;
  public NIC?: string;
  public UserName?: string;
  public Password?: string;
  public readonly Created_At!: Date;
  public readonly Updated_At!: Date;
}

Customer.init(
  {
    customer_Id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    Name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    Address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Contact_number: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,
    },
    NIC: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
    },
    UserName: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    Password: {
      type: DataTypes.STRING(255),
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
    tableName: 'customer',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
  }
);







































