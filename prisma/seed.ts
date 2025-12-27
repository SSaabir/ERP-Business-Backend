import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Start seeding ...');

  // 1. Create Tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: 'SuperERP Corp',
      address: '123 Enterprise Blvd, Tech City',
      phone: '+1-555-0199',
      website: 'https://supererp.com',
      enabledModules: ['pos', 'sales', 'invoices', 'crm', 'hrm', 'finance', 'warehouse', 'ecommerce', 'manufacturing', 'marketing', 'procurement', 'psa', 'wfm'],
    },
  });
  console.log(`Created tenant: ${tenant.name}`);

  // 2. Create Users
  const admin = await prisma.user.create({
    data: {
      email: 'admin@supererp.com',
      password: 'password123', // In real app, hash this!
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      tenantId: tenant.id,
    },
  });

  const employee = await prisma.user.create({
    data: {
      email: 'employee@supererp.com',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
      role: 'employee',
      tenantId: tenant.id,
    },
  });
  console.log('Created users');

  // 3. Create Customers
  const customers: any[] = [];
  for (let i = 0; i < 10; i++) {
    customers.push(await prisma.customer.create({
      data: {
        firstName: `Customer${i}`,
        lastName: `Smith`,
        email: `customer${i}@example.com`,
        mobile: `555-010${i}`,
        city: 'New York',
        employeeId: employee.id,
      },
    }));
  }
  console.log('Created customers');

  // 4. Create Brands & Products
  const brand = await prisma.brand.create({
    data: { name: 'SuperBrand' },
  });

  const products: any[] = [];
  for (let i = 0; i < 20; i++) {
    products.push(await prisma.product.create({
      data: {
        name: `Product ${i}`,
        sku: `SKU-${1000 + i}`,
        price: 10 + i * 5,
        brandId: brand.id,
        status: 'active',
      },
    }));
  }
  console.log('Created products');

  // 5. Create Warehouse & Stock
  const warehouse = await prisma.warehouse.create({
    data: {
      name: 'Main Warehouse',
      code: 'WH-001',
      address: '123 Warehouse Way',
    },
  });

  const location = await prisma.warehouseLocation.create({
    data: {
      warehouseId: warehouse.id,
      name: 'Shelf A1',
      code: 'A1',
      type: 'shelf',
    },
  });

  for (const product of products) {
    await prisma.warehouseStock.create({
      data: {
        locationId: location.id,
        productId: product.id,
        quantity: 100,
      },
    });
  }
  console.log('Created warehouse and stock');

  // 6. Create POS Session & Transactions
  const session = await prisma.pOSSession.create({
    data: {
      sessionNumber: 'POS-001',
      userId: employee.id,
      startTime: new Date(),
      openingBalance: 100,
      status: 'open',
    },
  });

  for (let i = 0; i < 5; i++) {
    await prisma.pOSTransaction.create({
      data: {
        sessionId: session.id,
        type: 'sale',
        amount: 50,
        paymentMethod: 'cash',
        items: {
          create: [
            {
              productId: products[0].id,
              quantity: 2,
              price: products[0].price,
            },
          ],
        },
      },
    });
  }
  console.log('Created POS data');

  // 7. Create Sales & Invoices
  for (let i = 0; i < 5; i++) {
    const invoice = await prisma.invoice.create({
      data: {
        invoiceId: `INV-${2000 + i}`,
        customerId: customers[i].id,
        employeeId: employee.id,
        totalAmount: 100,
        paymentMethod: 'card',
        status: 'paid',
        items: {
          create: [
            {
              productId: products[1].id,
              quantity: 1,
              price: products[1].price,
              total: products[1].price,
            },
          ],
        },
      },
    });

    await prisma.sale.create({
      data: {
        invoiceId: invoice.id,
        customerId: customers[i].id,
        employeeId: employee.id,
        amount: 100,
      },
    });
  }
  console.log('Created sales and invoices');

  // 8. Create Finance Data
  await prisma.generalLedger.create({
    data: {
      accountCode: '1001',
      accountName: 'Cash on Hand',
      accountType: 'asset',
      balance: 5000,
    },
  });
  
  // Need a supplier first for AccountsPayable
  const supplier = await prisma.supplier.create({
    data: {
      name: 'Mega Supplies Inc',
      email: 'jane@megasupplies.com',
      phone: '555-1111',
    },
  });

  await prisma.accountsPayable.create({
    data: {
      supplierId: supplier.id,
      invoiceNumber: 'SUP-INV-001',
      amount: 500,
      dueDate: new Date(),
      status: 'pending',
    },
  });
  console.log('Created finance data');

  // 9. Create HRM Data
  const empRecord = await prisma.employeeRecord.create({
    data: {
      userId: employee.id,
      employeeId: 'EMP-001',
      department: 'Sales',
      position: 'Associate',
      salary: 50000,
      hireDate: new Date(),
      status: 'active',
    },
  });
  
  await prisma.attendance.create({
    data: {
      userId: employee.id,
      date: new Date(),
      checkIn: new Date(),
      status: 'present',
    },
  });
  console.log('Created HRM data');

  // 10. Create CRM Data
  await prisma.lead.create({
    data: {
      firstName: 'Potential',
      lastName: 'Client',
      email: 'lead@example.com',
      phone: '555-9999',
      status: 'new',
      source: 'website',
    },
  });
  console.log('Created CRM data');

  // 11. Create Procurement Data
  // Supplier already created in Finance step

  await prisma.purchaseOrder.create({
    data: {
      poNumber: 'PO-1001',
      supplierId: supplier.id,
      totalAmount: 1000,
      status: 'pending',
      orderDate: new Date(),
    },
  });
  console.log('Created procurement data');

  // 12. Create Manufacturing Data
  await prisma.productionOrder.create({
    data: {
      orderNumber: 'PROD-001',
      productId: products[0].id,
      quantity: 50,
      startDate: new Date(),
      status: 'planned',
    },
  });

  await prisma.billOfMaterials.create({
    data: {
      productId: products[0].id,
      version: '1.0',
    },
  });
  console.log('Created manufacturing data');

  // 13. Create Marketing Data
  await prisma.marketingCampaign.create({
    data: {
      name: 'Summer Sale',
      type: 'email',
      status: 'active',
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000 * 30),
    },
  });

  await prisma.emailTemplate.create({
    data: {
      name: 'Welcome Email',
      subject: 'Welcome to SuperERP',
      content: 'Hello {{name}}, welcome!',
    },
  });
  console.log('Created marketing data');

  // 14. Create PSA Data
  await prisma.project.create({
    data: {
      name: 'Website Redesign',
      clientId: customers[0].id, // Using customer as client for simplicity
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000 * 60),
      status: 'planning',
      budget: 15000,
    },
  });
  console.log('Created PSA data');

  // 15. Create Ecommerce Data
  const store = await prisma.store.create({
    data: {
      name: 'Shopify Store',
      domain: 'myshop.shopify.com',
      status: 'active',
    },
  });

  await prisma.ecommerceOrder.create({
    data: {
      orderNumber: 'ORD-5001',
      storeId: store.id,
      customerId: customers[0].id,
      totalAmount: 75.50,
      status: 'pending',
    },
  });
  console.log('Created ecommerce data');

  // 16. Create WFM Data (Payroll)
  await prisma.payroll.create({
    data: {
      userId: employee.id,
      periodStart: new Date(Date.now() - 86400000 * 30),
      periodEnd: new Date(),
      baseSalary: 4000,
      netSalary: 4166.67,
      status: 'paid',
    },
  });
  console.log('Created WFM data');

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
