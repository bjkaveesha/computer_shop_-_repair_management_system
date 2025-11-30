import { Model, Optional } from 'sequelize';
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
export interface TechnicianCreationAttributes extends Optional<TechnicianAttributes, 'Technician_Id' | 'Created_At' | 'Updated_At'> {
}
export declare class Technician extends Model<TechnicianAttributes, TechnicianCreationAttributes> implements TechnicianAttributes {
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
    readonly Created_At: Date;
    readonly Updated_At: Date;
}
//# sourceMappingURL=Technician.d.ts.map