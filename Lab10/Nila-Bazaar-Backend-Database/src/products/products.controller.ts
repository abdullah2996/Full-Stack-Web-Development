import { Controller, Get, Post, Put, Delete, Param, Body, Query, Req } from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { Public } from '../common/public.decorator';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles';
import { PositiveIdPipe } from '../common/pipes/positive-id.pipe';
import { AuthenticatedRequest } from '../common/http-request';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // GET /products  or  GET /products?category=Pottery   (anyone)
  @Public()
  @Get()
  findAll(@Query() query: ListProductsQueryDto) {
    return this.productsService.findAll(query.category);
  }

  // GET /products/3   (anyone)
  @Public()
  @Get(':id')
  findOne(@Param('id', PositiveIdPipe) id: number) {
    return this.productsService.findOne(id);
  }

  // POST /products   (Sell with us form) - seller or admin
  @Roles(Role.SELLER, Role.ADMIN)
  @Post()
  create(@Body() body: CreateProductDto, @Req() req: AuthenticatedRequest) {
    return this.productsService.create(body, req.currentUser);
  }

  // PUT /products/3 - owner seller or admin
  @Roles(Role.SELLER, Role.ADMIN)
  @Put(':id')
  update(
    @Param('id', PositiveIdPipe) id: number,
    @Body() body: UpdateProductDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.productsService.update(id, body, req.currentUser);
  }

  // DELETE /products/3 - owner seller or admin
  @Roles(Role.SELLER, Role.ADMIN)
  @Delete(':id')
  remove(@Param('id', PositiveIdPipe) id: number, @Req() req: AuthenticatedRequest) {
    return this.productsService.remove(id, req.currentUser);
  }
}
