import { PrismaClient, type Product } from '@prisma/client';
import * as productService from '../src/product.ts';
import * as authService from '../src/auth.ts';

const prisma = new PrismaClient();

describe('Product Service - Complete Test', () => {
  beforeAll(async () => {
    await prisma.product.deleteMany({});
    await prisma.user.deleteMany({});
  });

  afterAll(async () => {
    await prisma.product.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
  });

  test('Test all product functions', async () => {
    const t = Date.now();
    const seller = await authService.createUser(`s${t}@test.com`, `seller${t}`, 'pass', 'Seller');
    
    const product = await productService.createProduct({
      title: `Phone ${t}`, 
      description: 'Smartphone description', 
      price: 1000, 
      sellerId: seller.id, 
      isPublished: true
    });
    expect(product.sellerId).toBe(seller.id);
    expect(product.title).toBe(`Phone ${t}`);

    const found = await productService.getProductById(product.id);
    expect(found).not.toBeNull();
    expect(found?.title).toBe(`Phone ${t}`);
    expect(found?.price).toBe(1000);
    
    const productWithReviews = found as Product & { reviews: any[]; seller: any };
    expect(productWithReviews.seller).toBeDefined();
    expect(productWithReviews.seller.username).toBe(`seller${t}`);
    expect(Array.isArray(productWithReviews.reviews)).toBe(true);

    const updated = await productService.updateProduct(product.id, { 
      title: `Updated Phone ${t}`,
      price: 900 
    });
    expect(updated.price).toBe(900);
    expect(updated.title).toBe(`Updated Phone ${t}`);

    const sellerProducts = await productService.getProductsBySeller(seller.id);
    expect(sellerProducts.length).toBe(1);
    expect(sellerProducts[0].sellerId).toBe(seller.id);

    const results = await productService.searchProducts('Phone');
    expect(results.length).toBe(1);
    expect(results[0].title).toContain('Phone');

    await productService.deleteProduct(product.id);
    const deleted = await productService.getProductById(product.id);
    expect(deleted).toBeNull();
  });

  test('Test search with filters', async () => {
    const t = Date.now();
    const seller = await authService.createUser(`seller2${t}@test.com`, `seller2${t}`, 'pass', 'Seller');
    
    await productService.createProduct({
      title: `Cheap Item ${t}`, 
      description: 'Affordable product', 
      price: 50, 
      sellerId: seller.id, 
      isPublished: true
    });

    await productService.createProduct({
      title: `Expensive Item ${t}`, 
      description: 'Luxury product', 
      price: 5000, 
      sellerId: seller.id, 
      isPublished: true
    });

    const cheapResults = await productService.searchProducts('Item', 0, 100);
    expect(cheapResults.length).toBe(1);
    expect(cheapResults[0].price).toBe(50);

    const expensiveResults = await productService.searchProducts('Item', 1000, 10000);
    expect(expensiveResults.length).toBe(1);
    expect(expensiveResults[0].price).toBe(5000);
  });

  test('Test getProductsBySeller with published filter', async () => {
    const t = Date.now();
    const seller = await authService.createUser(`seller3${t}@test.com`, `seller3${t}`, 'pass', 'Seller');
    
    await productService.createProduct({
      title: `Published ${t}`, 
      description: 'Published product', 
      price: 100, 
      sellerId: seller.id, 
      isPublished: true
    });

    await productService.createProduct({
      title: `Draft ${t}`, 
      description: 'Draft product', 
      price: 200, 
      sellerId: seller.id, 
      isPublished: false
    });

    const allProducts = await productService.getProductsBySeller(seller.id);
    expect(allProducts.length).toBe(2);

    const publishedOnly = await productService.getProductsBySeller(seller.id, true);
    expect(publishedOnly.length).toBe(1);
    expect(publishedOnly[0].isPublished).toBe(true);
  });
});