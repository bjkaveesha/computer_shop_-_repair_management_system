import { Model, Optional } from 'sequelize';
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
export interface RepairOrderCreationAttributes extends Optional<RepairOrderAttributes, 'Repair_Order_ID' | 'Created_At' | 'Updated_At'> {
}
export declare class RepairOrder extends Model<RepairOrderAttributes, RepairOrderCreationAttributes> implements RepairOrderAttributes {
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
    readonly Created_At: Date;
    readonly Updated_At: Date;
}
//# sourceMappingURL=RepairOrder.d.ts.map