import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { CartService } from '../cart/cart.service';
import { ProductsService } from '../products/products.service';
import { SafeUser } from '../common/models';
import { CreateOrderDto } from './dto/create-order.dto';
import { Role } from '../common/roles';

export interface Order {
  id: number;
  userId: number;
  customer: { name: string; phone: string; address: string; city: string; zip?: string };
  payment: string;
  items: any[];
  subtotal: number;
  discount: number;
  total: number;
  status: string;
  createdAt: string;
}

@Injectable()
export class OrdersService {
  private orders: Order[] = [];
  private nextId = 1001;

  constructor(
    private readonly cartService: CartService,
    private readonly productsService: ProductsService,
  ) {}

  // field checks (name, phone, address, payment...) are done by ValidationPipe + CreateOrderDto
  create(body: CreateOrderDto, user: SafeUser) {
    // order is always made from the logged-in customer's own cart
    const cart = this.cartService.getCart(user.id, body.coupon);
    if (cart.items.length === 0) {
      throw new BadRequestException('Your cart is empty');
    }

    // check stock first, then reduce it
    for (const item of cart.items) {
      const product = this.productsService.findOne(item.productId);
      if (item.quantity > product.stock) {
        throw new BadRequestException(`Not enough stock for ${product.name}`);
      }
    }
    for (const item of cart.items) {
      this.productsService.reduceStock(item.productId, item.quantity);
    }

    const order: Order = {
      id: this.nextId++,
      userId: user.id,
      customer: { name: body.name, phone: body.phone, address: body.address, city: body.city, zip: body.zip },
      payment: body.payment,
      items: cart.items,
      subtotal: cart.subtotal,
      discount: cart.discount,
      total: cart.total,
      status: 'Placed',
      createdAt: new Date().toISOString(),
    };
    this.orders.push(order);

    this.cartService.clear(user.id);
    return order;
  }

  // admin sees all orders, a customer sees only their own
  findAll(user: SafeUser) {
    if (user.role === Role.ADMIN) {
      return this.orders;
    }
    return this.orders.filter((o) => o.userId === user.id);
  }

  findOne(id: number, user: SafeUser) {
    const order = this.orders.find((o) => o.id === id);
    if (!order) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    if (user.role !== Role.ADMIN && order.userId !== user.id) {
      throw new ForbiddenException('This is not your order');
    }
    return order;
  }
}
