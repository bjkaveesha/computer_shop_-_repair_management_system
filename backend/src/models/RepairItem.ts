import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../utils/database';

export interface RepairItemAttributes {
  Repair_Item_ID: number;
  Repair_Order_ID: number;
  Product_Id: number;
  Quantity_Used: number;
  Cost: number;
  Total_Cost: number;
  Created_At?: Date;
}

export interface RepairItemCreationAttributes extends Optional<RepairItemAttributes, 'Repair_Item_ID' | 'Created_At'> {}

export class RepairItem extends Model<RepairItemAttributes, RepairItemCreationAttributes> implements RepairItemAttributes {
  public Repair_Item_ID!: number;
  public Repair_Order_ID!: number;
  public Product_Id!: number;
  public Quantity_Used!: number;
  public Cost!: number;
  public Total_Cost!: number;
  public readonly Created_At!: Date;
}

RepairItem.init(
  {
    Repair_Item_ID: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    Repair_Order_ID: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'repair_order',
        key: 'Repair_Order_ID',
      },
    },
    Product_Id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'product',
        key: 'Product_Id',
      },
    },
    Quantity_Used: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    Cost: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    Total_Cost: {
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
    tableName: 'repair_item',
    timestamps: false,
  }
);







































