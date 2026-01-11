/**
 * Seed barcodes for existing products
 * Run with: npx ts-node scripts/seed-barcodes.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting barcode seeding...');

  // Get all products without barcodes
  const products = await prisma.product.findMany({
    include: {
      _count: {
        select: { barcodes: true }
      }
    }
  });

  let created = 0;

  for (const product of products) {
    // Skip if product already has a barcode
    if (product._count.barcodes > 0) {
      console.log(`Product ${product.name} already has barcode(s), skipping...`);
      continue;
    }

    // Generate a simple barcode based on SKU or product ID
    // Format: EAN-13 style (13 digits)
    const baseCode = product.sku || product.id.substring(0, 8);
    const barcode = `200${baseCode.replace(/[^0-9]/g, '').padEnd(9, '0').substring(0, 9)}1`;

    try {
      await prisma.barcode.create({
        data: {
          barcode,
          productId: product.id,
          type: 'ean13'
        }
      });
      created++;
      console.log(`✓ Created barcode ${barcode} for ${product.name} (SKU: ${product.sku})`);
    } catch (err: any) {
      console.error(`✗ Failed to create barcode for ${product.name}:`, err.message);
    }
  }

  console.log(`\n✅ Seeding complete! Created ${created} barcodes.`);
  console.log('\nYou can now test scanning with these barcodes:');
  
  // Show first 10 barcodes
  const sampleBarcodes = await prisma.barcode.findMany({
    take: 10,
    include: {
      product: {
        select: {
          name: true,
          sku: true
        }
      }
    }
  });

  console.log('\nSample barcodes to test:');
  sampleBarcodes.forEach(bc => {
    console.log(`  ${bc.barcode} → ${bc.product.name} (${bc.product.sku})`);
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
