import { Controller, Get, Post, Param, Body, Req } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles';
import { PositiveIdPipe } from '../common/pipes/positive-id.pipe';
import { AuthenticatedRequest } from '../common/http-request';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // POST /orders   (Place order button on checkout page) - customer only
  @Roles(Role.CUSTOMER)
  @Post()
  create(@Body() body: CreateOrderDto, @Req() req: AuthenticatedRequest) {
    return this.ordersService.create(body, req.currentUser);
  }

  // GET /orders - customer: own orders, admin: all orders
  @Roles(Role.CUSTOMER, Role.ADMIN)
  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    return this.ordersService.findAll(req.currentUser);
  }

  // GET /orders/1001   (order-success page) - owner or admin
  @Roles(Role.CUSTOMER, Role.ADMIN)
  @Get(':id')
  findOne(@Param('id', PositiveIdPipe) id: number, @Req() req: AuthenticatedRequest) {
    return this.ordersService.findOne(id, req.currentUser);
  }
}
