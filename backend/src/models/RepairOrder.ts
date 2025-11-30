import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../utils/database';

export interface RepairOrderAttributes {
  Repair_Order_ID: number;
  Customer_ID?: number;
  Technician_id?: number;
  Device_Name?: string;
  Device_Serial_No?: string;
  Repair_Status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  Warranty_Period?: number;
  Repair_Description?: string;
  Status_Update?: string;
  Estimated_Cost?: number;
  Actual_Cost?: number;
  Created_At?: Date;
  Updated_At?: Date;
}

export interface RepairOrderCreationAttributes extends Optional<RepairOrderAttributes, 'Repair_Order_ID' | 'Created_At' | 'Updated_At'> {}

export class RepairOrder extends Model<RepairOrderAttributes, RepairOrderCreationAttributes> implements RepairOrderAttributes {
  public Repair_Order_ID!: number;
  public Customer_ID?: number;
  public Technician_id?: number;
  public Device_Name?: string;
  public Device_Serial_No?: string;
  public Repair_Status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  public Warranty_Period?: number;
  public Repair_Description?: string;
  public Status_Update?: string;
  public Estimated_Cost?: number;
  public Actual_Cost?: number;
  public readonly Created_At!: Date;
  public readonly Updated_At!: Date;
}

RepairOrder.init(
  {
    Repair_Order_ID: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    Customer_ID: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'customer',
        key: 'customer_Id',
      },
    },
    Technician_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'technician',
        key: 'Technician_Id',
      },
    },
    Device_Name: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    Device_Serial_No: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    Repair_Status: {
      type: DataTypes.ENUM('pending', 'in_progress', 'completed', 'cancelled'),
      allowNull: true,
      defaultValue: 'pending',
    },
    Warranty_Period: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    Repair_Description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Status_Update: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Estimated_Cost: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    Actual_Cost: {
      type: DataTypes.DECIMAL(10, 2),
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
    tableName: 'repair_order',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
  }
);







































