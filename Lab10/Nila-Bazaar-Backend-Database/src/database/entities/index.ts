import { UserEntity } from './user.entity';
import { SessionEntity } from './session.entity';
import { ProductEntity } from './product.entity';
import { CartItemEntity } from './cart-item.entity';
import { OrderEntity } from './order.entity';
import { OrderItemEntity } from './order-item.entity';
import { ReviewEntity } from './review.entity';

export { UserEntity, SessionEntity, ProductEntity, CartItemEntity, OrderEntity, OrderItemEntity, ReviewEntity };

export const ALL_ENTITIES = [
  UserEntity,
  SessionEntity,
  ProductEntity,
  CartItemEntity,
  OrderEntity,
  OrderItemEntity,
  ReviewEntity,
];
