import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductsService } from '../products/products.service';
import { CartItemEntity } from '../database/entities';
import { AddItemDto } from './dto/add-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';

@Injectable()
export class CartService {
  // the cart is the "cart_items" table: one row per (user, product) with a quantity
  constructor(
    @InjectRepository(CartItemEntity) private readonly cartItems: Repository<CartItemEntity>,
    private readonly productsService: ProductsService,
  ) {}

  // coupon rule in one place (also used when an order is placed)
  static discountFor(subtotal: number, coupon?: string): number {
    return coupon && coupon.toUpperCase() === 'NILA10' ? Math.round(subtotal * 0.1) : 0;
  }

  // returns cart with product details + totals (coupon is optional)
  async getCart(userId: number, coupon?: string) {
    const rows = await this.cartItems.find({
      where: { userId },
      relations: { product: true },
      order: { productId: 'ASC' },
    });

    const items = rows.map((row) => ({
      productId: row.product.id,
      name: row.product.name,
      category: row.product.category,
      emoji: row.product.emoji,
      price: row.product.price,
      quantity: row.quantity,
      lineTotal: row.product.price * row.quantity,
    }));

    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const discount = CartService.discountFor(subtotal, coupon);

    return {
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal,
      discount,
      delivery: 0,
      total: subtotal - discount,
    };
  }

  async addItem(userId: number, body: AddItemDto) {
    const quantity = body.quantity ?? 1;
    const product = await this.productsService.findOne(body.productId);
    const existing = await this.cartItems.findOneBy({ userId, productId: product.id });

    const newQty = (existing ? existing.quantity : 0) + quantity;
    if (newQty > product.stock) {
      throw new BadRequestException(`Only ${product.stock} in stock`);
    }

    if (existing) {
      existing.quantity = newQty;
      await this.cartItems.save(existing);
    } else {
      await this.cartItems.insert({ userId, productId: product.id, quantity });
    }
    return this.getCart(userId);
  }

  async updateItem(userId: number, productId: number, body: UpdateItemDto) {
    const item = await this.cartItems.findOneBy({ userId, productId });
    if (!item) {
      throw new NotFoundException('Item is not in the cart');
    }
    const product = await this.productsService.findOne(productId);
    if (body.quantity > product.stock) {
      throw new BadRequestException(`Only ${product.stock} in stock`);
    }
    item.quantity = body.quantity;
    await this.cartItems.save(item);
    return this.getCart(userId);
  }

  async removeItem(userId: number, productId: number) {
    const result = await this.cartItems.delete({ userId, productId });
    if (!result.affected) {
      throw new NotFoundException('Item is not in the cart');
    }
    return this.getCart(userId);
  }

  async clear(userId: number) {
    await this.cartItems.delete({ userId });
    return this.getCart(userId);
  }
}
