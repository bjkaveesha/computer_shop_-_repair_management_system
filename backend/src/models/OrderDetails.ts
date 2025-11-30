import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../utils/database';

export interface OrderDetailsAttributes {
  orderDetail_id: number;
  Product_Id: number;
  Order_Id: number;
  Unit_price: number;
  Quantity: number;
  Total_Price: number;
  Created_At?: Date;
}

export interface OrderDetailsCreationAttributes extends Optional<OrderDetailsAttributes, 'orderDetail_id' | 'Created_At'> {}

export class OrderDetails extends Model<OrderDetailsAttributes, OrderDetailsCreationAttributes> implements OrderDetailsAttributes {
  public orderDetail_id!: number;
  public Product_Id!: number;
  public Order_Id!: number;
  public Unit_price!: number;
  public Quantity!: number;
  public Total_Price!: number;
  public readonly Created_At!: Date;
}

OrderDetails.init(
  {
    orderDetail_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    Product_Id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'product',
        key: 'Product_Id',
      },
    },
    Order_Id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'order',
        key: 'order_id',
      },
    },
    Unit_price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    Quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    Total_Price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    Created_At: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'orderdetails',
    timestamps: false,
  }
);







































