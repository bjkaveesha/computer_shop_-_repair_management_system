const mysql = require('mysql2/promise');

async function testConnection(config) {
  try {
    const connection = await mysql.createConnection(config);
    console.log(`✅ SUCCESS with user: ${config.user}, password: ${config.password ? '***' : '(empty)'}`);
    await connection.end();
    return true;
  } catch (error) {
    console.log(`❌ FAILED with user: ${config.user}, password: ${config.password ? '***' : '(empty)'} - ${error.message}`);
    return false;
  }
}

async function testAllConfigs() {
  const configs = [
    { host: 'localhost', port: 3306, user: 'root', password: '', database: 'Computer_shop' },
    { host: 'localhost', port: 3306, user: 'root', password: 'root', database: 'Computer_shop' },
    { host: 'localhost', port: 3306, user: 'root', password: 'Jalitha@1017', database: 'Computer_shop' },
    { host: 'localhost', port: 3306, user: 'phpmyadmin', password: 'Jalitha@1017', database: 'Computer_shop' },
  ];

  console.log('🔍 Testing MySQL connections...\n');
  
  for (const config of configs) {
    const success = await testConnection(config);
    if (success) {
      console.log('\n✅ WORKING CONFIGURATION FOUND!');
      console.log('\n📝 Update your .env file with:');
      console.log(`DB_USER=${config.user}`);
      console.log(`DB_PASSWORD=${config.password || ''}`);
      console.log(`DB_NAME=${config.database}\n`);
      return;
    }
  }
  
  console.log('\n❌ None of the common configurations worked.');
  console.log('\n💡 Try to find your MySQL credentials:');
  console.log('   1. Check phpMyAdmin login credentials');
  console.log('   2. Check MySQL installation notes');
  console.log('   3. Try: mysql -u root -p (to test password)');
}

testAllConfigs().catch(console.error);























