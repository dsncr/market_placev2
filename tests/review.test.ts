import { PrismaClient } from '@prisma/client';
import * as reviewService from '../src/review.ts';
import * as authService from '../src/auth.ts';
import * as productService from '../src/product.ts';

const prisma = new PrismaClient();

describe('Review Service - All Functions Tests', () => {
  beforeAll(async () => {
    await prisma.review.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.user.deleteMany({});
  });

  afterAll(async () => {
    await prisma.review.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
  });

  test('Test all review functions', async () => {
    const timestamp = Date.now();
    
    const user = await authService.createUser(
      `user${timestamp}@test.com`,
      `user${timestamp}`,
      'password'
    );
    
    const seller = await authService.createUser(
      `seller${timestamp}@test.com`,
      `seller${timestamp}`,
      'password',
      'Seller'
    );
    
    const product1 = await productService.createProduct({
      title: `Product 1 ${timestamp}`,
      description: 'Description 1',
      price: 100,
      sellerId: seller.id,
    });
    
    const product2 = await productService.createProduct({
      title: `Product 2 ${timestamp}`,
      description: 'Description 2',
      price: 200,
      sellerId: seller.id,
    });

    const review1 = await reviewService.submitReview(
      user.id,
      product1.id,
      'Great product 1!',
      5
    );
    expect(review1.content).toBe('Great product 1!');

    const foundReview = await reviewService.getReviewById(review1.id);
    expect(foundReview?.authorId).toBe(user.id);

    const hasReviewed1 = await reviewService.hasUserReviewedProduct(user.id, product1.id);
    expect(hasReviewed1).toBe(true);
    
    const hasReviewed2 = await reviewService.hasUserReviewedProduct(user.id, product2.id);
    expect(hasReviewed2).toBe(false);

    const review2 = await reviewService.submitReview(
      user.id,
      product2.id,
      'Product 2 is good',
      4
    );

    const userReviews = await reviewService.getUserReviews(user.id);
    expect(userReviews.length).toBe(2);
    expect(userReviews.every(r => r.authorId === user.id)).toBe(true);

    const product1Reviews = await reviewService.getProductReviews(product1.id);
    expect(product1Reviews.length).toBe(1);

    const updatedReview = await reviewService.updateReview(review1.id, user.id, {
      content: 'Updated review',
      rating: 3
    });
    expect(updatedReview.content).toBe('Updated review');

    const deletedReview = await reviewService.deleteReview(review2.id, user.id);
    expect(deletedReview.id).toBe(review2.id);

    const userReviewsAfterDelete = await reviewService.getUserReviews(user.id);
    expect(userReviewsAfterDelete.length).toBe(1);
  });
});