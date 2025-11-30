import { Model, Optional } from 'sequelize';
export interface AdminAttributes {
    Admin_ID: number;
    Admin_Name: string;
    Username: string;
    Password: string;
    Email?: string;
    Phone?: string;
    Address?: string;
    Created_At?: Date;
    Updated_At?: Date;
}
export interface AdminCreationAttributes extends Optional<AdminAttributes, 'Admin_ID' | 'Created_At' | 'Updated_At'> {
}
export declare class Admin extends Model<AdminAttributes, AdminCreationAttributes> implements AdminAttributes {
    Admin_ID: number;
    Admin_Name: string;
    Username: string;
    Password: string;
    Email?: string;
    Phone?: string;
    Address?: string;
    readonly Created_At: Date;
    readonly Updated_At: Date;
}
//# sourceMappingURL=Admin.d.ts.map