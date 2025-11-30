-- Migration: Update Invoice Trigger to Include Warranty Details
-- This updates the trigger that creates invoices when orders are confirmed
-- to include warranty information from the product

USE Computer_shop;

-- Drop the existing trigger if it exists
DROP TRIGGER IF EXISTS create_invoice_on_order_confirmed;

-- Create updated trigger that includes warranty details
DELIMITER //
CREATE TRIGGER create_invoice_on_order_confirmed
AFTER UPDATE ON `order`
FOR EACH ROW
BEGIN
    -- Only create invoice if order is confirmed and invoice doesn't already exist
    IF NEW.order_status = 'confirmed' AND OLD.order_status != 'confirmed' THEN
        -- Check if invoice already exists for this order
        IF NOT EXISTS (SELECT 1 FROM invoice WHERE Order_Id = NEW.order_id) THEN
            -- Get warranty information from product
            SET @warranty_details = NULL;
            SELECT 
                CASE 
                    WHEN p.Warranty_Period_Years IS NOT NULL OR p.Warranty_Period_Months IS NOT NULL THEN
                        CONCAT(
                            'Warranty: ',
                            CASE 
                                WHEN p.Warranty_Period_Years IS NOT NULL AND p.Warranty_Period_Years > 0 THEN
                                    CONCAT(p.Warranty_Period_Years, ' year', IF(p.Warranty_Period_Years > 1, 's', ''))
                                ELSE ''
                            END,
                            CASE 
                                WHEN p.Warranty_Period_Months IS NOT NULL AND p.Warranty_Period_Months > 0 THEN
                                    CONCAT(
                                        IF(p.Warranty_Period_Years IS NOT NULL AND p.Warranty_Period_Years > 0, ', ', ''),
                                        p.Warranty_Period_Months, ' month', IF(p.Warranty_Period_Months > 1, 's', '')
                                    )
                                ELSE ''
                            END,
                            IF(p.Warranty_Type IS NOT NULL, CONCAT(' (', p.Warranty_Type, ')'), ''),
                            IF(p.Warranty_Description IS NOT NULL, CONCAT(' - ', p.Warranty_Description), '')
                        )
                    ELSE NULL
                END
            INTO @warranty_details
            FROM product p
            WHERE p.Product_Id = NEW.Product_Id;
            
            -- Create invoice with warranty details
            INSERT INTO invoice (Order_Id, Invoice_Date, Amount, Total_Amount, Product_Id, Quantity, Warranty_Details, Status)
            VALUES (NEW.order_id, CURDATE(), NEW.Total_amount, NEW.Total_amount, NEW.Product_Id, NEW.Quantity, @warranty_details, 'draft');
        END IF;
    END IF;
END //
DELIMITER ;

