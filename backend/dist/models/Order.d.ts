import { Model, Optional } from 'sequelize';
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
export interface OrderCreationAttributes extends Optional<OrderAttributes, 'order_id' | 'Created_At' | 'Updated_At'> {
}
export declare class Order extends Model<OrderAttributes, OrderCreationAttributes> implements OrderAttributes {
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
    readonly Created_At: Date;
    readonly Updated_At: Date;
}
//# sourceMappingURL=Order.d.ts.map