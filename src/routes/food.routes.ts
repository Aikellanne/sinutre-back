import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { prisma } from '../prisma';

export const foodRouter = Router();

//foods/
foodRouter.get('/', requireAuth, async (req, res) => {
  const search = String(req.query.search ?? '');
  const foods = await prisma.food.findMany({
    where: {
      userId: req.userId!,
      name: {
        contains: search,
      }
    },
    take: 10,
    orderBy: {
      name: 'asc',
    },
  });

  return res.json(foods);
});


foodRouter.post('/', requireAuth, async (req, res) => {
  const {
    name,
    caloriesPer100g,
    carbsPer100g,
    proteinPer100g,
    fatPer100g,
  } = req.body;

  if (!name?.trim()) {
    return res.status(400).json({
      error: 'Nome é obrigatório.',
    });
  }

  if (
    caloriesPer100g <= 0 ||
    carbsPer100g < 0 ||
    proteinPer100g < 0 ||
    fatPer100g < 0
  ) {  
    return res.status(400).json({ 
      error: 'Valores nutricionais inválidos.',
    });
  }

  const food = await prisma.food.create({
    data: {
      name,
      caloriesPer100g,
      carbsPer100g,
      proteinPer100g,
      fatPer100g,
      userId: req.userId!,
    },
  });

  return res.status(201).json(food);
});

foodRouter.put('/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);

  const {
    name,
    caloriesPer100g,
    carbsPer100g,
    proteinPer100g,
    fatPer100g,
  } = req.body;

  if (!name?.trim()) {
    return res.status(400).json({  
      error: 'Nome é obrigatório.',
    });
  }

  if ( 
    caloriesPer100g <= 0 ||
    carbsPer100g < 0 ||
    proteinPer100g < 0 ||
    fatPer100g < 0
  ) {  
    return res.status(400).json({
      error: 'Valores nutricionais inválidos.',
    });
  }

  // procura o alimento
  const existingFood = await prisma.food.findUnique({
    where: { id },
  });

  if (!existingFood) {
    return res.status(404).json({
      error: 'Alimento não encontrado.',
    });
  }

  // garante que pertence ao usuário logado
  if (existingFood.userId !== req.userId) {
    return res.status(403).json({
      error: 'Acesso negado.',
    });
  }

  const updatedFood = await prisma.food.update({
    where: { id },
    data: {
      name,
      caloriesPer100g,
      carbsPer100g,
      proteinPer100g,
      fatPer100g,
    },
  });

  return res.json(updatedFood);
});

foodRouter.delete('/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);

  const existingFood = await prisma.food.findUnique({
    where: { id },
  });

  if (!existingFood) {
    return res.status(404).json({
      error: 'Alimento não encontrado.',
    });
  }

  if (existingFood.userId !== req.userId) {
    return res.status(403).json({
      error: 'Acesso negado.',
    });
  }

  await prisma.food.delete({
    where: { id },
  });

  return res.status(204).send();
});