import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartItemEntity } from '../database/entities';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { ProductsModule } from '../products/products.module';

@Module({
  imports: [ProductsModule, TypeOrmModule.forFeature([CartItemEntity])],
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService], // orders module needs it
})
export class CartModule {}
