import { Request, Response } from 'express';
import { FavoriteMechanic, Mechanic } from '../models';
import { AppError } from '../middleware/errorHandler';

export async function listFavorites(req: Request, res: Response) {
  const { userId } = req.user!;
  const favorites = await FavoriteMechanic.find({ customerId: userId })
    .populate({ path: 'mechanic', populate: { path: 'user', select: 'name profilePictureUrl' } })
    .sort({ createdAt: -1 });
  res.json(favorites);
}

export async function addFavorite(req: Request, res: Response) {
  const { userId } = req.user!;
  const { mechanicId } = req.body as { mechanicId: string };

  const mechanic = await Mechanic.findById(mechanicId);
  if (!mechanic) throw new AppError('Mechanic not found', 404);

  const favorite = await FavoriteMechanic.findOneAndUpdate(
    { customerId: userId, mechanicId },
    { customerId: userId, mechanicId },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(201).json(favorite);
}

export async function removeFavorite(req: Request, res: Response) {
  const { userId } = req.user!;
  const { mechanicId } = req.params;

  await FavoriteMechanic.deleteMany({ customerId: userId, mechanicId });
  res.json({ message: 'Removed from favorites' });
}
