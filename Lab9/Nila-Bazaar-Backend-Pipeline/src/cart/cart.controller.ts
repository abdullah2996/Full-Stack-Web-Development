import { Controller, Get, Post, Patch, Delete, Param, Body, Query, Req } from '@nestjs/common';
import { CartService } from './cart.service';
import { AddItemDto } from './dto/add-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { CartQueryDto } from './dto/cart-query.dto';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles';
import { PositiveIdPipe } from '../common/pipes/positive-id.pipe';
import { AuthenticatedRequest } from '../common/http-request';

// only customers have a cart; each customer sees only their own
@Controller('cart')
@Roles(Role.CUSTOMER)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  // GET /cart  or  GET /cart?coupon=NILA10
  @Get()
  getCart(@Req() req: AuthenticatedRequest, @Query() query: CartQueryDto) {
    return this.cartService.getCart(req.currentUser.id, query.coupon);
  }

  // POST /cart/items   body: { productId, quantity }
  @Post('items')
  addItem(@Req() req: AuthenticatedRequest, @Body() body: AddItemDto) {
    return this.cartService.addItem(req.currentUser.id, body);
  }

  // PATCH /cart/items/3   body: { quantity }
  @Patch('items/:productId')
  updateItem(
    @Req() req: AuthenticatedRequest,
    @Param('productId', PositiveIdPipe) productId: number,
    @Body() body: UpdateItemDto,
  ) {
    return this.cartService.updateItem(req.currentUser.id, productId, body);
  }

  // DELETE /cart/items/3
  @Delete('items/:productId')
  removeItem(@Req() req: AuthenticatedRequest, @Param('productId', PositiveIdPipe) productId: number) {
    return this.cartService.removeItem(req.currentUser.id, productId);
  }

  // DELETE /cart
  @Delete()
  clear(@Req() req: AuthenticatedRequest) {
    return this.cartService.clear(req.currentUser.id);
  }
}
