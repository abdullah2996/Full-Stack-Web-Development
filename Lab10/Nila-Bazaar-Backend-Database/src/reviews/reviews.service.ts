import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ProductsService } from '../products/products.service';
import { SafeUser } from '../common/models';
import { ProductEntity, ReviewEntity } from '../database/entities';
import { CreateReviewDto } from './dto/create-review.dto';

export type Review = ReviewEntity;

@Injectable()
export class ReviewsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(ReviewEntity) private readonly reviews: Repository<ReviewEntity>,
    private readonly productsService: ProductsService,
  ) {}

  // newest first
  async findAll(productId?: number) {
    const rows = await this.reviews.find({
      where: productId ? { productId } : {},
      order: { date: 'DESC', id: 'DESC' },
    });
    return rows.map((r) => this.toResponse(r));
  }

  // same JSON shape as before (the internal userId is not sent to the browser)
  private toResponse(r: ReviewEntity) {
    return { id: r.id, productId: r.productId, userName: r.userName, rating: r.rating, comment: r.comment, date: r.date };
  }

  // average + count for the rating box on reviews page
  async summary() {
    const all = await this.reviews.find();
    const count = all.length;
    const average = count ? Math.round((all.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;
    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    all.forEach((r) => breakdown[r.rating]++);
    return { count, average, breakdown };
  }

  async create(body: CreateReviewDto, user: SafeUser) {
    // field checks (rating 1-5, comment length) are done by ValidationPipe + CreateReviewDto
    const product = await this.productsService.findOne(body.productId);

    // save the review and update the product rating together (one transaction)
    return this.dataSource.transaction(async (manager) => {
      const review = await manager.save(
        manager.create(ReviewEntity, {
          productId: product.id,
          userId: user.id,
          userName: user.name, // taken from the logged-in user
          rating: body.rating,
          comment: body.comment,
          date: new Date().toISOString().slice(0, 10),
        }),
      );

      // keep the product rating in sync with its reviews
      const mine = await manager.find(ReviewEntity, { where: { productId: product.id } });
      const avg = mine.reduce((s, r) => s + r.rating, 0) / mine.length;
      await manager.update(ProductEntity, product.id, { rating: Math.round(avg * 10) / 10 });

      return this.toResponse(review);
    });
  }
}
