import { Request, Response } from 'express';
import prisma from '../config/db';
import { subcategorySchema } from '../validators/catalog.validator';

export const getSubcategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const subcategories = await prisma.subcategory.findMany({
      include: {
        category: true,
      },
      orderBy: { name: 'asc' },
    });
    res.status(200).json({ status: 'success', data: { subcategories } });
  } catch (error: any) {
    console.error('Get Subcategories Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve subcategories' });
  }
};

export const createSubcategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = subcategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { categoryId, name, description } = parsed.data;

    // Check category exists
    const categoryExists = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!categoryExists) {
      res.status(400).json({ status: 'error', message: 'Category not found' });
      return;
    }

    // Check duplicate name inside the same category
    const existing = await prisma.subcategory.findFirst({
      where: { categoryId, name },
    });
    if (existing) {
      res.status(409).json({ status: 'error', message: 'Subcategory name already exists in this category' });
      return;
    }

    const subcategory = await prisma.subcategory.create({
      data: { categoryId, name, description },
    });

    res.status(201).json({ status: 'success', message: 'Subcategory created successfully', data: { subcategory } });
  } catch (error: any) {
    console.error('Create Subcategory Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create subcategory' });
  }
};

export const updateSubcategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid subcategory ID' });
      return;
    }

    const parsed = subcategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { categoryId, name, description } = parsed.data;

    const subcategory = await prisma.subcategory.update({
      where: { id },
      data: { categoryId, name, description },
    });

    res.status(200).json({ status: 'success', message: 'Subcategory updated successfully', data: { subcategory } });
  } catch (error: any) {
    console.error('Update Subcategory Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update subcategory' });
  }
};

export const deleteSubcategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid subcategory ID' });
      return;
    }

    await prisma.subcategory.delete({ where: { id } });

    res.status(200).json({ status: 'success', message: 'Subcategory deleted successfully' });
  } catch (error: any) {
    console.error('Delete Subcategory Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete subcategory' });
  }
};
