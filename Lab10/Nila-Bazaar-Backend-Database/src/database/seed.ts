import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import dataSource from './data-source';
import { Role } from '../common/roles';
import { ProductEntity, ReviewEntity, UserEntity } from './entities';

// npm run db:seed
// Fills EMPTY tables with the demo data (3 accounts, 10 products, 5 reviews).
// A table that already has rows is skipped, so running it twice never duplicates anything.
async function seed() {
  await dataSource.initialize();
  const users = dataSource.getRepository(UserEntity);
  const products = dataSource.getRepository(ProductEntity);
  const reviews = dataSource.getRepository(ReviewEntity);

  // ---------- users ----------
  if ((await users.count()) === 0) {
    const demo = [
      { name: 'Admin', email: 'admin@nilabazaar.pk', phone: '0300-0000001', password: process.env.DEMO_ADMIN_PASSWORD ?? 'Admin@12345', role: Role.ADMIN },
      { name: 'Nila Crafts (Seller)', email: 'seller@nilabazaar.pk', phone: '0300-0000002', password: process.env.DEMO_SELLER_PASSWORD ?? 'Seller@12345', role: Role.SELLER },
      { name: 'Demo Customer', email: 'customer@nilabazaar.pk', phone: '0300-0000003', password: process.env.DEMO_CUSTOMER_PASSWORD ?? 'Customer@12345', role: Role.CUSTOMER },
    ];
    for (const u of demo) {
      await users.save(
        users.create({
          name: u.name,
          email: u.email,
          phone: u.phone,
          passwordHash: await bcrypt.hash(u.password, 10),
          role: u.role,
        }),
      );
    }
    console.log('users:    inserted 3 demo users');
  } else {
    console.log('users:    skipped (table already has rows)');
  }

  // ---------- products ----------
  if ((await products.count()) === 0) {
    const seller = await users.findOneBy({ email: 'seller@nilabazaar.pk' });
    if (!seller) {
      console.log('products: skipped (demo seller account not found)');
    } else {
      const rows = [
        { name: 'Multani Blue Pottery Vase', category: 'Pottery', city: 'Multan', price: 2800, stock: 12, rating: 4.8, emoji: '🏺', description: 'Hand painted blue pottery vase from Multan.' },
        { name: 'Ralli Patchwork Quilt', category: 'Home Decor', city: 'Hala (Sindh)', price: 7500, stock: 5, rating: 4.9, emoji: '🛏️', description: 'Traditional Sindhi ralli quilt, every patch is different.' },
        { name: 'Peshawari Chappal', category: 'Footwear', city: 'Peshawar', price: 3200, stock: 20, rating: 4.6, emoji: '👞', description: 'Handmade leather chappal from Peshawar.' },
        { name: 'Truck Art Tea Tray', category: 'Home Decor', city: 'Other', price: 1800, stock: 15, rating: 4.7, emoji: '🎨', description: 'Colourful truck art tea tray.' },
        { name: 'Kashmiri Embroidered Shawl', category: 'Clothing', city: 'Srinagar / Kashmir', price: 9800, stock: 6, rating: 4.9, emoji: '🧣', description: 'Fine Kashmiri embroidery on a soft shawl.' },
        { name: 'Camel Skin Lamp', category: 'Lighting', city: 'Multan', price: 5400, stock: 8, rating: 4.5, emoji: '💡', description: 'Camel skin table lamp, hand painted.' },
        { name: 'Block Print Cushion Set', category: 'Home Decor', city: 'Other', price: 2200, stock: 25, rating: 4.4, emoji: '🛋️', description: 'Set of block printed cushion covers.' },
        { name: 'Sindhi Ajrak Stole', category: 'Clothing', city: 'Hala (Sindh)', price: 2600, stock: 18, rating: 4.6, emoji: '🧵', description: 'Traditional Sindhi ajrak stole.' },
        { name: 'Blue Pottery Mug Pair', category: 'Pottery', city: 'Multan', price: 1400, stock: 30, rating: 4.3, emoji: '☕', description: 'Pair of blue pottery mugs.' },
        { name: 'Chinioti Jewellery Box', category: 'Home Decor', city: 'Other', price: 3900, stock: 9, rating: 4.7, emoji: '📦', description: 'Carved wooden jewellery box from Chiniot.' },
      ];
      // saved one by one so the ids come out 1..10 in this order
      for (const r of rows) {
        await products.save(products.create({ ...r, sellerId: seller.id }));
      }
      console.log('products: inserted 10 demo products');
    }
  } else {
    console.log('products: skipped (table already has rows)');
  }

  // ---------- reviews ----------
  if ((await reviews.count()) === 0) {
    const rows = [
      { product: 'Multani Blue Pottery Vase', userName: 'Ayesha Khan', rating: 5, comment: 'The colour is even better in person. Packed well, nothing broke on the way to Lahore.', date: '2026-09-12' },
      { product: 'Peshawari Chappal', userName: 'Hamza Ali', rating: 4, comment: 'Very comfortable after a couple of days. Size runs slightly tight, order one up.', date: '2026-09-03' },
      { product: 'Kashmiri Embroidered Shawl', userName: 'Sana Malik', rating: 5, comment: 'Gifted this to my mother and she loved it. The embroidery is very neat.', date: '2026-08-28' },
      { product: 'Truck Art Tea Tray', userName: 'Bilal Ahmed', rating: 4, comment: 'Looks great in the drawing room. Paint is a little glossy but it suits the style.', date: '2026-08-19' },
      { product: 'Ralli Patchwork Quilt', userName: 'Maryam Iqbal', rating: 5, comment: 'Heavy, warm and every patch is different. Worth the price.', date: '2026-08-07' },
    ];
    let added = 0;
    for (const r of rows) {
      const product = await products.findOneBy({ name: r.product });
      if (!product) continue;
      await reviews.save(
        reviews.create({ productId: product.id, userName: r.userName, rating: r.rating, comment: r.comment, date: r.date }),
      );
      added++;
    }
    console.log(`reviews:  inserted ${added} demo reviews`);
  } else {
    console.log('reviews:  skipped (table already has rows)');
  }

  await dataSource.destroy();
  console.log('\nSeeding finished.');
}

seed().catch(async (err) => {
  console.error('\nSeeding failed:', err.message);
  if (/relation .* does not exist/i.test(err.message)) {
    console.error('Hint: the tables are not created yet. Run:  npm run db:migrate');
  }
  if (dataSource.isInitialized) await dataSource.destroy();
  process.exit(1);
});
