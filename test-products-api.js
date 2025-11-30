const axios = require('axios');

async function testProductsAPI() {
  try {
    console.log('Testing Products API...\n');
    
    // Test get products endpoint
    const response = await axios.get('http://localhost:5000/api/erd/products?limit=3');
    
    console.log('API Response Status:', response.status);
    console.log('Success:', response.data.success);
    console.log('\nFirst Product Data:');
    
    if (response.data.data && response.data.data.products && response.data.data.products.length > 0) {
      const product = response.data.data.products[0];
      console.log({
        id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        stock_quantity: product.stock_quantity,
        description: product.description ? product.description.substring(0, 50) + '...' : 'No description',
        category_name: product.category_name
      });
      
      console.log('\n✓ API is returning product data!');
      
      // Check for missing data
      if (!product.price || product.price === 0) {
        console.log('⚠ WARNING: Price is 0 or missing in database!');
      }
      if (!product.image_url) {
        console.log('⚠ WARNING: Image URL is missing in database!');
      }
    } else {
      console.log('✗ No products found in database!');
    }
    
  } catch (error) {
    console.error('✗ API Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    } else {
      console.error('Make sure backend server is running on http://localhost:5000');
    }
  }
}

testProductsAPI();







