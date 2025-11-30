import { Model, Optional } from 'sequelize';
export interface RepairItemAttributes {
    Repair_Item_ID: number;
    Repair_Order_ID: number;
    Product_Id: number;
    Quantity_Used: number;
    Cost: number;
    Total_Cost: number;
    Created_At?: Date;
}
export interface RepairItemCreationAttributes extends Optional<RepairItemAttributes, 'Repair_Item_ID' | 'Created_At'> {
}
export declare class RepairItem extends Model<RepairItemAttributes, RepairItemCreationAttributes> implements RepairItemAttributes {
    Repair_Item_ID: number;
    Repair_Order_ID: number;
    Product_Id: number;
    Quantity_Used: number;
    Cost: number;
    Total_Cost: number;
    readonly Created_At: Date;
}
//# sourceMappingURL=RepairItem.d.ts.map