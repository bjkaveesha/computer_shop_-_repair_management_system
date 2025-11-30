import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../utils/database';

export interface OrderAttributes {
  order_id: number;
  custome_id?: number;
  Product_Id?: number;
  order_date?: Date;
  order_status?: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  Total_amount: number;
  Product_Name?: string;
  Quantity?: number;
  Shipping_Address?: string;
  Billing_Address?: string;
  Payment_Method?: string;
  Payment_Status?: 'pending' | 'paid' | 'failed' | 'refunded';
  Notes?: string;
  Created_At?: Date;
  Updated_At?: Date;
}

export interface OrderCreationAttributes extends Optional<OrderAttributes, 'order_id' | 'Created_At' | 'Updated_At'> {}

export class Order extends Model<OrderAttributes, OrderCreationAttributes> implements OrderAttributes {
  public order_id!: number;
  public custome_id?: number;
  public Product_Id?: number;
  public order_date?: Date;
  public order_status?: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  public Total_amount!: number;
  public Product_Name?: string;
  public Quantity?: number;
  public Shipping_Address?: string;
  public Billing_Address?: string;
  public Payment_Method?: string;
  public Payment_Status?: 'pending' | 'paid' | 'failed' | 'refunded';
  public Notes?: string;
  public readonly Created_At!: Date;
  public readonly Updated_At!: Date;
}

Order.init(
  {
    order_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    custome_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'customer',
        key: 'customer_Id',
      },
    },
    Product_Id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'product',
        key: 'Product_Id',
      },
    },
    order_date: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: DataTypes.NOW,
    },
    order_status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'),
      allowNull: true,
      defaultValue: 'pending',
    },
    Total_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    Product_Name: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    Quantity: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 1,
    },
    Shipping_Address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Billing_Address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Payment_Method: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    Payment_Status: {
      type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
      allowNull: true,
      defaultValue: 'pending',
    },
    Notes: {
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
    tableName: 'order',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
  }
);







































