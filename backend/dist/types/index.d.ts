export interface User {
    id: number;
    email: string;
    password: string;
    role: 'customer' | 'admin' | 'technician';
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}
export interface Customer {
    id: number;
    user_id: number;
    first_name: string;
    last_name: string;
    phone?: string;
    address?: string;
    city?: string;
    postal_code?: string;
    date_of_birth?: Date;
    created_at: Date;
    updated_at: Date;
}
export interface Employee {
    id: number;
    user_id: number;
    employee_id: string;
    first_name: string;
    last_name: string;
    phone?: string;
    address?: string;
    position?: string;
    hire_date?: Date;
    salary?: number;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}
export interface Category {
    id: number;
    name: string;
    description?: string;
    parent_id?: number;
    is_active: boolean;
    created_at: Date;
}
export interface Product {
    id: number;
    name: string;
    description?: string;
    category_id?: number;
    sku: string;
    price: number;
    cost_price?: number;
    stock_quantity: number;
    min_stock_level: number;
    image_url?: string;
    specifications?: any;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}
export interface CartItem {
    id: number;
    customer_id: number;
    product_id: number;
    quantity: number;
    created_at: Date;
    updated_at: Date;
}
export interface Order {
    id: number;
    order_number: string;
    customer_id: number;
    order_date: Date;
    status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
    total_amount: number;
    shipping_address?: string;
    billing_address?: string;
    payment_method?: string;
    payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
    notes?: string;
    created_at: Date;
    updated_at: Date;
}
export interface OrderItem {
    id: number;
    order_id: number;
    product_id: number;
    quantity: number;
    unit_price: number;
    total_price: number;
    created_at: Date;
}
export interface RepairAppointment {
    id: number;
    appointment_number: string;
    customer_id: number;
    technician_id?: number;
    appointment_date: Date;
    appointment_time: string;
    status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
    device_type?: string;
    device_model?: string;
    issue_description?: string;
    estimated_cost?: number;
    actual_cost?: number;
    notes?: string;
    created_at: Date;
    updated_at: Date;
}
export interface RepairItem {
    id: number;
    repair_id: number;
    product_id: number;
    quantity: number;
    unit_price: number;
    total_price: number;
    created_at: Date;
}
export interface InventoryTransaction {
    id: number;
    product_id: number;
    transaction_type: 'in' | 'out' | 'adjustment';
    quantity: number;
    reference_type: 'order' | 'repair' | 'purchase' | 'adjustment';
    reference_id?: number;
    notes?: string;
    created_by?: number;
    created_at: Date;
}
export interface Invoice {
    id: number;
    invoice_number: string;
    order_id?: number;
    repair_id?: number;
    customer_id: number;
    issue_date: Date;
    due_date?: Date;
    subtotal: number;
    tax_amount: number;
    total_amount: number;
    status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
    payment_date?: Date;
    notes?: string;
    created_at: Date;
    updated_at: Date;
}
export interface Warranty {
    id: number;
    product_id: number;
    customer_id: number;
    order_id?: number;
    repair_id?: number;
    warranty_type: 'manufacturer' | 'extended' | 'repair';
    start_date: Date;
    end_date: Date;
    terms?: string;
    is_active: boolean;
    created_at: Date;
}
export interface Report {
    id: number;
    name: string;
    description?: string;
    report_type: 'sales' | 'inventory' | 'repair' | 'customer' | 'financial';
    parameters?: any;
    is_active: boolean;
    created_by?: number;
    created_at: Date;
}
export interface LoginRequest {
    email: string;
    password: string;
}
export interface RegisterRequest {
    email: string;
    password: string;
    role: 'customer' | 'admin' | 'technician';
    first_name: string;
    last_name: string;
    phone?: string;
    address?: string;
}
export interface AuthResponse {
    token: string;
    user: {
        id: number;
        email: string;
        role: string;
    };
}
export interface ApiResponse<T = any> {
    success: boolean;
    message: string;
    data?: T;
    error?: string;
}
//# sourceMappingURL=index.d.ts.map