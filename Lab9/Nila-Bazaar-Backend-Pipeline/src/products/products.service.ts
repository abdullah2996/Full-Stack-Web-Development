import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { SafeUser } from '../common/models';
import { Role } from '../common/roles';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

export interface Product {
  id: number;
  sellerId: number; // user who owns this product
  name: string;
  category: string;
  city: string;
  price: number;
  stock: number;
  rating: number;
  description: string;
  emoji: string;
}

@Injectable()
export class ProductsService {
  // in-memory "database" (same 10 products as products.html)
  // sellerId 2 = the demo seller account
  private products: Product[] = [
    { id: 1, sellerId: 2, name: 'Multani Blue Pottery Vase', category: 'Pottery', city: 'Multan', price: 2800, stock: 12, rating: 4.8, emoji: '🏺', description: 'Hand painted blue pottery vase from Multan.' },
    { id: 2, sellerId: 2, name: 'Ralli Patchwork Quilt', category: 'Home Decor', city: 'Hala (Sindh)', price: 7500, stock: 5, rating: 4.9, emoji: '🛏️', description: 'Traditional Sindhi ralli quilt, every patch is different.' },
    { id: 3, sellerId: 2, name: 'Peshawari Chappal', category: 'Footwear', city: 'Peshawar', price: 3200, stock: 20, rating: 4.6, emoji: '👞', description: 'Handmade leather chappal from Peshawar.' },
    { id: 4, sellerId: 2, name: 'Truck Art Tea Tray', category: 'Home Decor', city: 'Other', price: 1800, stock: 15, rating: 4.7, emoji: '🎨', description: 'Colourful truck art tea tray.' },
    { id: 5, sellerId: 2, name: 'Kashmiri Embroidered Shawl', category: 'Clothing', city: 'Srinagar / Kashmir', price: 9800, stock: 6, rating: 4.9, emoji: '🧣', description: 'Fine Kashmiri embroidery on a soft shawl.' },
    { id: 6, sellerId: 2, name: 'Camel Skin Lamp', category: 'Lighting', city: 'Multan', price: 5400, stock: 8, rating: 4.5, emoji: '💡', description: 'Camel skin table lamp, hand painted.' },
    { id: 7, sellerId: 2, name: 'Block Print Cushion Set', category: 'Home Decor', city: 'Other', price: 2200, stock: 25, rating: 4.4, emoji: '🛋️', description: 'Set of block printed cushion covers.' },
    { id: 8, sellerId: 2, name: 'Sindhi Ajrak Stole', category: 'Clothing', city: 'Hala (Sindh)', price: 2600, stock: 18, rating: 4.6, emoji: '🧵', description: 'Traditional Sindhi ajrak stole.' },
    { id: 9, sellerId: 2, name: 'Blue Pottery Mug Pair', category: 'Pottery', city: 'Multan', price: 1400, stock: 30, rating: 4.3, emoji: '☕', description: 'Pair of blue pottery mugs.' },
    { id: 10, sellerId: 2, name: 'Chinioti Jewellery Box', category: 'Home Decor', city: 'Other', price: 3900, stock: 9, rating: 4.7, emoji: '📦', description: 'Carved wooden jewellery box from Chiniot.' },
  ];

  private nextId = 11;

  findAll(category?: string) {
    if (category) {
      return this.products.filter(
        (p) => p.category.toLowerCase() === category.toLowerCase(),
      );
    }
    return this.products;
  }

  findOne(id: number) {
    const product = this.products.find((p) => p.id === id);
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return product;
  }

  // seller (or admin) adds a product
  // field checks are done by ValidationPipe + CreateProductDto before we get here
  create(body: CreateProductDto, user: SafeUser) {
    const product: Product = {
      id: this.nextId++,
      sellerId: user.id,
      name: body.name,
      category: body.category,
      city: body.city,
      price: body.price,
      stock: body.stock ?? 1,
      rating: 0,
      description: body.description,
      emoji: body.emoji || '🎁',
    };
    this.products.push(product);
    return product;
  }

  // a seller can only change their own products, admin can change any
  update(id: number, body: UpdateProductDto, user: SafeUser) {
    const product = this.findOne(id);
    this.checkOwner(product, user);
    Object.assign(product, body, { id: product.id, sellerId: product.sellerId });
    return product;
  }

  remove(id: number, user: SafeUser) {
    const product = this.findOne(id);
    this.checkOwner(product, user);
    this.products = this.products.filter((p) => p.id !== id);
    return { message: `Product "${product.name}" deleted` };
  }

  private checkOwner(product: Product, user: SafeUser) {
    if (user.role !== Role.ADMIN && product.sellerId !== user.id) {
      throw new ForbiddenException('You can only change your own products');
    }
  }

  // used by OrdersService (reduce stock) - no user check, not a route
  reduceStock(id: number, quantity: number) {
    this.findOne(id).stock -= quantity;
  }

  // used by ReviewsService
  setRating(id: number, rating: number) {
    this.findOne(id).rating = rating;
  }
}
