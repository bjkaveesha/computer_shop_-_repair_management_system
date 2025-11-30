/* eslint-disable no-console */
/**
 * Seed master categories and subcategories into ERD `category` table.
 * - Uses MySQL env vars from backend/.env or environment.
 * - Idempotent: checks by Category_Name + Parent_Category_ID to avoid duplicates.
 *
 * Run:
 *   node backend/scripts/seed_categories.js
 */
require('dotenv').config();
const mysql = require('mysql2/promise');

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'phpmyadmin',
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
  database: process.env.DB_NAME || 'Computer_shop',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

// Source data (from user)
const RAW_CATEGORIES = [
  {
    name: 'Computers & Laptops',
    description: 'Desktops, laptops, ultrabooks and PCs',
    subcategories: [
      'Gaming Laptops',
      'Business Laptops',
      'Student Laptops',
      'Ultrabooks',
      'MacBooks',
      'Desktop PCs',
      'Gaming PCs',
      'All-in-One PCs',
      'Mini PCs',
      'PC Component Bundles',
    ],
  },
  {
    name: 'Computer Components',
    description: 'PC parts including CPU, GPU, RAM, storage, PSU and cases',
    subcategories: [
      'Processors (CPU)',
      'Graphics Cards (GPU)',
      'Motherboards',
      'RAM / Memory',
      'Storage',
      'Power Supplies (PSU)',
      'PC Casings',
      'Cooling Systems',
    ],
  },
  {
    name: 'Computer Accessories',
    description: 'Accessories such as keyboard, mouse, speakers, webcam',
    subcategories: [
      'Keyboards',
      'Mouse',
      'Headphones',
      'Speakers',
      'Webcams',
      'Mousepads',
      'USB Hubs',
      'External DVD Writer',
      'Chargers & Adaptors',
    ],
  },
  {
    name: 'Gaming Gear',
    description: 'Gaming keyboards, mouse, chairs, monitors',
    subcategories: [
      'Gaming Mouse',
      'Gaming Keyboard',
      'Gaming Headset',
      'Gaming Chair',
      'Gaming Controllers',
      'Gaming Monitors',
      'RGB Accessories',
    ],
  },
  {
    name: 'Monitors & Display',
    description: 'LED, IPS, 144Hz, 4K and ultrawide monitors',
    subcategories: [
      'LED Monitors',
      'IPS Monitors',
      '144Hz Gaming Monitors',
      '4K Monitors',
      'Ultrawide Monitors',
      'Portable Monitors',
    ],
  },
  {
    name: 'Networking Products',
    description: 'Routers, switches, network cables and adapters',
    subcategories: [
      'WiFi Routers',
      'Mesh WiFi Systems',
      'Network Switches',
      'LAN Cables',
      'USB WiFi Adapters',
      'CPE Routers',
    ],
  },
  {
    name: 'Printers & Scanners',
    description: 'Laser, inkjet printers, scanners and printer consumables',
    subcategories: [
      'Inkjet Printers',
      'Laser Printers',
      'All-in-One Printers',
      'Thermal Printers',
      'Scanners',
      'Printer Ink',
      'Printer Toner',
      'Barcode Printers',
    ],
  },
  {
    name: 'Software',
    description: 'Operating systems, office packages, antivirus software',
    subcategories: [
      'Windows OS',
      'Microsoft Office',
      'Antivirus',
      'Graphics Software',
      'Programming Tools',
      'Accounting Software',
    ],
  },
  {
    name: 'Mobile Accessories',
    description: 'Phone chargers, cables, earbuds and phone accessories',
    subcategories: [
      'Power Banks',
      'Cables & Chargers',
      'Earbuds',
      'Phone Holders',
      'Screen Protectors',
    ],
  },
];

async function ensureParent(connection, name, description) {
  const [rows] = await connection.execute(
    'SELECT Category_ID FROM category WHERE Category_Name = ? AND Parent_Category_ID IS NULL',
    [name]
  );
  if (rows.length > 0) {
    return { id: rows[0].Category_ID, created: false };
  }
  const [ins] = await connection.execute(
    'INSERT INTO category (Category_Name, Description, Parent_Category_ID, Is_Active) VALUES (?, ?, NULL, 1)',
    [name, description || null]
  );
  return { id: ins.insertId, created: true };
}

async function ensureChild(connection, parentId, name) {
  const [rows] = await connection.execute(
    'SELECT Category_ID FROM category WHERE Category_Name = ? AND Parent_Category_ID = ?',
    [name, parentId]
  );
  if (rows.length > 0) {
    return { id: rows[0].Category_ID, created: false };
  }
  const [ins] = await connection.execute(
    'INSERT INTO category (Category_Name, Description, Parent_Category_ID, Is_Active) VALUES (?, ?, ?, 1)',
    [name, null, parentId]
  );
  return { id: ins.insertId, created: true };
}

async function main() {
  const pool = mysql.createPool(dbConfig);
  console.log('➡️  Seeding categories into database:', dbConfig.database);
  try {
    for (const cat of RAW_CATEGORIES) {
      const parent = await ensureParent(pool, cat.name, cat.description);
      console.log(`Parent: ${cat.name} -> ID ${parent.id} ${parent.created ? '(created)' : '(existing)'}`);
      for (const sub of cat.subcategories) {
        const child = await ensureChild(pool, parent.id, sub);
        console.log(`  └─ ${sub} -> ID ${child.id} ${child.created ? '(created)' : '(existing)'}`);
      }
    }
    console.log('✅ Categories seeded successfully.');
  } catch (err) {
    console.error('❌ Failed to seed categories:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  main();
}


