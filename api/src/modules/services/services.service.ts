import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveCategories() {
    return this.prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async getAllCategories() {
    return this.prisma.serviceCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { items: true } } },
    });
  }

  async createCategory(data: {
    slug: string;
    name: string;
    icon?: string;
    description?: string;
    sortOrder?: number;
    isActive?: boolean;
  }) {
    return this.prisma.serviceCategory.create({
      data: {
        slug: data.slug.trim().toLowerCase(),
        name: data.name.trim(),
        icon: data.icon || 'sparkles',
        description: data.description || '',
        sortOrder: data.sortOrder ?? 0,
        isActive: data.isActive ?? true,
      },
    });
  }

  async updateCategory(
    id: string,
    data: {
      name?: string;
      icon?: string;
      description?: string;
      sortOrder?: number;
      isActive?: boolean;
    },
  ) {
    return this.prisma.serviceCategory.update({
      where: { id },
      data,
    });
  }

  async deleteCategory(id: string) {
    await this.prisma.serviceCategory.delete({ where: { id } });
    return { deleted: true };
  }

  async getItemsByCategory(categorySlug?: string, city?: string) {
    return this.prisma.serviceItem.findMany({
      where: {
        isActive: true,
        ...(categorySlug ? { category: { slug: categorySlug.toLowerCase(), isActive: true } } : {}),
        ...(city ? { city: { contains: city, mode: 'insensitive' } } : {}),
      },
      include: { category: { select: { slug: true, name: true, icon: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createItem(data: {
    categoryId: string;
    title: string;
    subtitle?: string;
    city?: string;
    price?: number;
    imageUrl?: string;
    metadata?: any;
    isActive?: boolean;
  }) {
    const category = await this.prisma.serviceCategory.findUnique({
      where: { id: data.categoryId },
    });
    if (!category) throw new NotFoundException('Service category not found');

    return this.prisma.serviceItem.create({
      data: {
        categoryId: data.categoryId,
        title: data.title.trim(),
        subtitle: data.subtitle || '',
        city: data.city || '',
        price: data.price ?? 0,
        imageUrl: data.imageUrl,
        metadata: data.metadata,
        isActive: data.isActive ?? true,
      },
    });
  }

  async updateItem(id: string, data: any) {
    return this.prisma.serviceItem.update({
      where: { id },
      data,
    });
  }

  async deleteItem(id: string) {
    await this.prisma.serviceItem.delete({ where: { id } });
    return { deleted: true };
  }

  async createBooking(
    data: {
      itemId: string;
      guestName: string;
      guestPhone: string;
      guestEmail?: string;
      quantity?: number;
      details?: any;
    },
    userId?: string,
  ) {
    const item = await this.prisma.serviceItem.findUnique({
      where: { id: data.itemId },
    });
    if (!item || !item.isActive) {
      throw new NotFoundException('Service item not found or inactive');
    }

    const quantity = Math.max(1, Number(data.quantity || 1));
    const totalAmount = Number(item.price) * quantity;
    const bookingReference = `WS-SVC-${Date.now().toString(36).toUpperCase()}`;

    return this.prisma.serviceBooking.create({
      data: {
        bookingReference,
        itemId: item.id,
        userId: userId || null,
        guestName: data.guestName.trim(),
        guestPhone: data.guestPhone.trim(),
        guestEmail: data.guestEmail?.trim() || null,
        quantity,
        totalAmount,
        status: 'CONFIRMED',
        details: data.details || {},
      },
      include: { item: { include: { category: true } } },
    });
  }

  async getMyBookings(userId: string) {
    return this.prisma.serviceBooking.findMany({
      where: { userId },
      include: { item: { include: { category: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}

