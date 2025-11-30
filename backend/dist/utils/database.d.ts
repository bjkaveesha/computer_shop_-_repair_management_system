import { Sequelize } from 'sequelize';
import mysql from 'mysql2/promise';
export declare const sequelize: Sequelize;
export declare const connectDB: () => Promise<void>;
export declare const closeDB: () => Promise<void>;
export declare const getConnection: () => mysql.Pool;
export default sequelize;
//# sourceMappingURL=database.d.ts.map