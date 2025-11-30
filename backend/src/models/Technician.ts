import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../utils/database';

export interface TechnicianAttributes {
  Technician_Id: number;
  Technician_Name: string;
  Contact_Number?: string;
  NIC?: string;
  Address?: string;
  Email_Address?: string;
  Job_Role?: string;
  Username?: string;
  Password?: string;
  Hire_Date?: Date;
  Salary?: number;
  Is_Active?: boolean;
  Created_At?: Date;
  Updated_At?: Date;
}

export interface TechnicianCreationAttributes extends Optional<TechnicianAttributes, 'Technician_Id' | 'Created_At' | 'Updated_At'> {}

export class Technician extends Model<TechnicianAttributes, TechnicianCreationAttributes> implements TechnicianAttributes {
  public Technician_Id!: number;
  public Technician_Name!: string;
  public Contact_Number?: string;
  public NIC?: string;
  public Address?: string;
  public Email_Address?: string;
  public Job_Role?: string;
  public Username?: string;
  public Password?: string;
  public Hire_Date?: Date;
  public Salary?: number;
  public Is_Active?: boolean;
  public readonly Created_At!: Date;
  public readonly Updated_At!: Date;
}

Technician.init(
  {
    Technician_Id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    Technician_Name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    Contact_Number: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    NIC: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
    },
    Address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Email_Address: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,
    },
    Job_Role: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    Username: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    Password: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    Hire_Date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    Salary: {
      type: DataTypes.DECIMAL(10, 2),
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
    tableName: 'technician',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
  }
);







































