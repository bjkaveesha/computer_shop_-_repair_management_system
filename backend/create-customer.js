const bcrypt = require('bcryptjs');

async function createTestCustomer() {
    const password = 'password123';
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('INSERT INTO customer (Name, email, Contact_number, Address, UserName, Password, Created_At, Updated_At)');
    console.log(`VALUES ('Test Customer', 'customer@test.com', '0771234567', '123 Test St, Colombo', 'customer', '${hashedPassword}', NOW(), NOW());`);
}

createTestCustomer();
