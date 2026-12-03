import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SafeUser } from '../common/models';
import { Role } from '../common/roles';
import { ProductEntity } from '../database/entities';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

// the "products" table row (id, sellerId, name, category, city, price, stock, rating, description, emoji)
export type Product = ProductEntity;

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(ProductEntity) private readonly products: Repository<ProductEntity>) {}

  // GET /products  or  GET /products?category=Pottery
  findAll(category?: string) {
    const query = this.products.createQueryBuilder('p').orderBy('p.id', 'ASC');
    if (category) {
      query.where('LOWER(p.category) = LOWER(:category)', { category });
    }
    return query.getMany();
  }

  async findOne(id: number) {
    const product = await this.products.findOneBy({ id });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return product;
  }

  // seller (or admin) adds a product
  // field checks are done by ValidationPipe + CreateProductDto before we get here
  create(body: CreateProductDto, user: SafeUser) {
    const product = this.products.create({
      sellerId: user.id,
      name: body.name,
      category: body.category,
      city: body.city,
      price: body.price,
      stock: body.stock ?? 1,
      rating: 0,
      description: body.description,
      emoji: body.emoji || '🎁',
    });
    return this.products.save(product);
  }

  // a seller can only change their own products, admin can change any
  async update(id: number, body: UpdateProductDto, user: SafeUser) {
    const product = await this.findOne(id);
    this.checkOwner(product, user);

    // copy only the fields that were really sent
    const changes: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body)) {
      if (value !== undefined) changes[key] = value;
    }
    Object.assign(product, changes, { id: product.id, sellerId: product.sellerId });
    return this.products.save(product);
  }

  async remove(id: number, user: SafeUser) {
    const product = await this.findOne(id);
    this.checkOwner(product, user);
    await this.products.delete(id);
    return { message: `Product "${product.name}" deleted` };
  }

  private checkOwner(product: ProductEntity, user: SafeUser) {
    if (user.role !== Role.ADMIN && product.sellerId !== user.id) {
      throw new ForbiddenException('You can only change your own products');
    }
  }
}
