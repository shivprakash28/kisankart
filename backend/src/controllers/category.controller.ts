import { Request, Response } from 'express';
import prisma from '../config/db';
import { categorySchema } from '../validators/catalog.validator';

export const getCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    // Ensure 'Other' category exists in the system
    let otherCategory = await prisma.category.findUnique({
      where: { name: 'Other' },
    });
    if (!otherCategory) {
      await prisma.category.create({
        data: {
          name: 'Other',
          description: 'Other agriculture and farming products',
        },
      });
    }

    const categories = await prisma.category.findMany({
      include: {
        subcategories: true,
      },
      orderBy: { name: 'asc' },
    });
    res.status(200).json({ status: 'success', data: { categories } });
  } catch (error: any) {
    console.error('Get Categories Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve categories' });
  }
};

export const createCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { name, description } = parsed.data;

    // Check duplicate
    const existing = await prisma.category.findUnique({ where: { name } });
    if (existing) {
      res.status(409).json({ status: 'error', message: 'Category with this name already exists' });
      return;
    }

    const category = await prisma.category.create({
      data: { name, description },
    });

    res.status(201).json({ status: 'success', message: 'Category created successfully', data: { category } });
  } catch (error: any) {
    console.error('Create Category Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create category' });
  }
};

export const updateCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid category ID' });
      return;
    }

    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { name, description } = parsed.data;

    const category = await prisma.category.update({
      where: { id },
      data: { name, description },
    });

    res.status(200).json({ status: 'success', message: 'Category updated successfully', data: { category } });
  } catch (error: any) {
    console.error('Update Category Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update category' });
  }
};

export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid category ID' });
      return;
    }

    await prisma.category.delete({ where: { id } });

    res.status(200).json({ status: 'success', message: 'Category deleted successfully' });
  } catch (error: any) {
    console.error('Delete Category Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete category' });
  }
};
