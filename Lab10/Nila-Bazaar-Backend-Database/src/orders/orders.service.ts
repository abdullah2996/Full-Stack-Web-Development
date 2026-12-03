import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CartService } from '../cart/cart.service';
import { SafeUser } from '../common/models';
import { CartItemEntity, OrderEntity, OrderItemEntity, ProductEntity } from '../database/entities';
import { CreateOrderDto } from './dto/create-order.dto';
import { Role } from '../common/roles';

@Injectable()
export class OrdersService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(OrderEntity) private readonly orders: Repository<OrderEntity>,
  ) {}

  // field checks (name, phone, address, payment...) are done by ValidationPipe + CreateOrderDto
  // Everything below runs in ONE database transaction: if anything fails, nothing is saved
  // (no half-made order, stock is not reduced, cart is not cleared).
  create(body: CreateOrderDto, user: SafeUser) {
    return this.dataSource.transaction(async (manager) => {
      // order is always made from the logged-in customer's own cart
      const cartRows = await manager.find(CartItemEntity, {
        where: { userId: user.id },
        order: { productId: 'ASC' },
      });
      if (cartRows.length === 0) {
        throw new BadRequestException('Your cart is empty');
      }

      // lock each product row, check stock, then reduce it
      const lines: Partial<OrderItemEntity>[] = [];
      for (const row of cartRows) {
        const product = await manager.findOne(ProductEntity, {
          where: { id: row.productId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!product || row.quantity > product.stock) {
          throw new BadRequestException(`Not enough stock for ${product ? product.name : 'a product'}`);
        }
        product.stock -= row.quantity;
        await manager.save(product);

        lines.push({
          productId: product.id,
          name: product.name,
          category: product.category,
          emoji: product.emoji,
          price: product.price,
          quantity: row.quantity,
          lineTotal: product.price * row.quantity,
        });
      }

      const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
      const discount = CartService.discountFor(subtotal, body.coupon);

      const order = await manager.save(
        manager.create(OrderEntity, {
          userId: user.id,
          name: body.name,
          phone: body.phone,
          address: body.address,
          city: body.city,
          zip: body.zip ?? null,
          payment: body.payment,
          subtotal,
          discount,
          total: subtotal - discount,
          status: 'Placed',
          items: lines.map((l) => manager.create(OrderItemEntity, l)),
        }),
      );

      await manager.delete(CartItemEntity, { userId: user.id }); // empty the cart
      return this.toResponse(order);
    });
  }

  // admin sees all orders, a customer sees only their own
  async findAll(user: SafeUser) {
    const rows = await this.orders.find({
      where: user.role === Role.ADMIN ? {} : { userId: user.id },
      relations: { items: true },
      order: { id: 'ASC', items: { id: 'ASC' } },
    });
    return rows.map((o) => this.toResponse(o));
  }

  async findOne(id: number, user: SafeUser) {
    const order = await this.orders.findOne({
      where: { id },
      relations: { items: true },
      order: { items: { id: 'ASC' } },
    });
    if (!order) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    if (user.role !== Role.ADMIN && order.userId !== user.id) {
      throw new ForbiddenException('This is not your order');
    }
    return this.toResponse(order);
  }

  // turns database rows into the same JSON shape the frontend already uses
  private toResponse(o: OrderEntity) {
    return {
      id: o.id,
      userId: o.userId,
      customer: { name: o.name, phone: o.phone, address: o.address, city: o.city, zip: o.zip ?? undefined },
      payment: o.payment,
      items: (o.items ?? []).map((i) => ({
        productId: i.productId,
        name: i.name,
        category: i.category,
        emoji: i.emoji,
        price: i.price,
        quantity: i.quantity,
        lineTotal: i.lineTotal,
      })),
      subtotal: o.subtotal,
      discount: o.discount,
      total: o.total,
      status: o.status,
      createdAt: new Date(o.createdAt).toISOString(),
    };
  }
}
