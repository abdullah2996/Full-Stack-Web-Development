import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { ProductsService } from '../products/products.service';
import { AddItemDto } from './dto/add-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';

export interface CartItem {
  productId: number;
  quantity: number;
}

@Injectable()
export class CartService {
  // one cart per logged-in user: { userId -> items }
  private carts: Record<number, CartItem[]> = {};

  constructor(private readonly productsService: ProductsService) {}

  private getItems(userId: number): CartItem[] {
    if (!this.carts[userId]) {
      this.carts[userId] = [];
    }
    return this.carts[userId];
  }

  // returns cart with product details + totals (coupon is optional)
  getCart(userId: number, coupon?: string) {
    const items = this.getItems(userId).map((item) => {
      const product = this.productsService.findOne(item.productId);
      return {
        productId: product.id,
        name: product.name,
        category: product.category,
        emoji: product.emoji,
        price: product.price,
        quantity: item.quantity,
        lineTotal: product.price * item.quantity,
      };
    });

    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const discount = coupon && coupon.toUpperCase() === 'NILA10' ? Math.round(subtotal * 0.1) : 0;

    return {
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal,
      discount,
      delivery: 0,
      total: subtotal - discount,
    };
  }

  addItem(userId: number, body: AddItemDto) {
    const quantity = body.quantity ?? 1;
    const product = this.productsService.findOne(body.productId);
    const items = this.getItems(userId);
    const existing = items.find((i) => i.productId === product.id);

    const newQty = (existing ? existing.quantity : 0) + quantity;
    if (newQty > product.stock) {
      throw new BadRequestException(`Only ${product.stock} in stock`);
    }

    if (existing) {
      existing.quantity = newQty;
    } else {
      items.push({ productId: product.id, quantity });
    }
    return this.getCart(userId);
  }

  updateItem(userId: number, productId: number, body: UpdateItemDto) {
    const item = this.getItems(userId).find((i) => i.productId === productId);
    if (!item) {
      throw new NotFoundException('Item is not in the cart');
    }
    const product = this.productsService.findOne(productId);
    if (body.quantity > product.stock) {
      throw new BadRequestException(`Only ${product.stock} in stock`);
    }
    item.quantity = body.quantity;
    return this.getCart(userId);
  }

  removeItem(userId: number, productId: number) {
    const items = this.getItems(userId);
    if (!items.find((i) => i.productId === productId)) {
      throw new NotFoundException('Item is not in the cart');
    }
    this.carts[userId] = items.filter((i) => i.productId !== productId);
    return this.getCart(userId);
  }

  clear(userId: number) {
    this.carts[userId] = [];
    return this.getCart(userId);
  }
}
