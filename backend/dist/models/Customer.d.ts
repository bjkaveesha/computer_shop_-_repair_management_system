import { Model, Optional } from 'sequelize';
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
export interface CustomerCreationAttributes extends Optional<CustomerAttributes, 'customer_Id' | 'Created_At' | 'Updated_At'> {
}
export declare class Customer extends Model<CustomerAttributes, CustomerCreationAttributes> implements CustomerAttributes {
    customer_Id: number;
    Name: string;
    Address?: string;
    Contact_number?: string;
    email?: string;
    NIC?: string;
    UserName?: string;
    Password?: string;
    readonly Created_At: Date;
    readonly Updated_At: Date;
}
//# sourceMappingURL=Customer.d.ts.map