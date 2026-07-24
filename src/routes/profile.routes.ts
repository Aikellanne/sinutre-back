import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { prisma } from '../prisma';

export const profileRouter = Router();

profileRouter.get('/', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.userId!,
      },
      include: {
        weightLogs: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
        healthData: {
          where: {
            isActive: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        error: 'Usuário não encontrado.',
      });
    }

    const latestWeight = user.weightLogs[0] ?? null;
    const activeHealthData = user.healthData[0] ?? null;

    return res.json({
      name: user.name,
      birthDate: user.birthDate,
      gender: user.gender,

      height: latestWeight?.height ?? null,
      weight: latestWeight?.weight ?? null,

      goal: activeHealthData?.goal ?? null,
      targetDietDaily:
        activeHealthData?.targetDietDaily ?? null,
      levelActivity:
        activeHealthData?.levelActivity ?? null,
    });
  } catch {
    return res.status(500).json({
      error: 'Erro ao buscar os dados do perfil.',
    });
  }
});

profileRouter.put('/', requireAuth, async (req, res) => {
  try {
    const {
      birthDate,
      gender,
      height,
      weight,
      goal,
      targetDietDaily,
      levelActivity,
    } = req.body;

    /*
     * Converte os valores numéricos recebidos.
     */
    const heightNumber = Number(height);
    const weightNumber = Number(weight);
    const caloriesNumber = Number(targetDietDaily);

    /*
     * Validação da altura
     */
    if (
      !Number.isFinite(heightNumber) ||
      heightNumber < 0.5 ||
      heightNumber > 2.5
    ) {
      return res.status(400).json({
        error:
          'A altura deve estar entre 0,50 m e 2,50 m.',
      });
    }

    /*
     * Validação do peso
     */
    if (
      !Number.isFinite(weightNumber) ||
      weightNumber < 20 ||
      weightNumber > 300
    ) {
      return res.status(400).json({
        error:
          'O peso deve estar entre 20 kg e 300 kg.',
      });
    }

    /*
     * Validação do gênero
     */
    const validGenders = [
      'NAO_ESPECIFICADO',
      'FEMININO',
      'MASCULINO',
      'OUTRO',
    ];

    if (
      typeof gender !== 'string' ||
      !validGenders.includes(gender)
    ) {
      return res.status(400).json({
        error: 'Gênero inválido.',
      });
    }

    /*
     * Validação do objetivo
     */
    const validGoals = [
      'PERDER_PESO',
      'MANTER_PESO',
      'GANHAR_MASSA',
    ];

    if (
      typeof goal !== 'string' ||
      !validGoals.includes(goal)
    ) {
      return res.status(400).json({
        error: 'Objetivo inválido.',
      });
    }

    /*
     * Validação do nível de atividade
     */
    const validActivityLevels = [
      'SEDENTARIO',
      'LEVE',
      'MODERADO',
      'INTENSO',
    ];

    if (
      typeof levelActivity !== 'string' ||
      !validActivityLevels.includes(levelActivity)
    ) {
      return res.status(400).json({
        error: 'Nível de atividade inválido.',
      });
    }

    /*
     * Validação da meta calórica
     */
    if (
      !Number.isInteger(caloriesNumber) ||
      caloriesNumber < 500 ||
      caloriesNumber > 10000
    ) {
      return res.status(400).json({
        error:
          'A meta diária deve estar entre 500 e 10000 calorias.',
      });
    }

    /*
     * Validação da data de nascimento
     */
    let parsedBirthDate: Date | null = null;

    if (birthDate) {
      if (typeof birthDate !== 'string') {
        return res.status(400).json({
          error: 'Data de nascimento inválida.',
        });
      }

      parsedBirthDate = new Date(
        `${birthDate}T00:00:00`,
      );

      if (
        Number.isNaN(parsedBirthDate.getTime())
      ) {
        return res.status(400).json({
          error: 'Data de nascimento inválida.',
        });
      }

      const today = new Date();

      today.setHours(23, 59, 59, 999);

      if (parsedBirthDate > today) {
        return res.status(400).json({
          error:
            'A data de nascimento não pode estar no futuro.',
        });
      }
    }

    /*
     * Procura os registros atuais do usuário.
     */
    const latestWeightLog =
      await prisma.weightLog.findFirst({
        where: {
          userId: req.userId!,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

    const activeHealthData =
      await prisma.healthData.findFirst({
        where: {
          userId: req.userId!,
          isActive: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

    /*
     * Executa as alterações em uma transação.
     * Assim, se uma operação falhar, nenhuma alteração
     * fica salva pela metade.
     */
    await prisma.$transaction(async transaction => {
      await transaction.user.update({
        where: {
          id: req.userId!,
        },
        data: {
          birthDate: parsedBirthDate,
          gender,
        },
      });

      if (latestWeightLog) {
        await transaction.weightLog.update({
          where: {
            id: latestWeightLog.id,
          },
          data: {
            height: heightNumber,
            weight: weightNumber,
          },
        });
      } else {
        await transaction.weightLog.create({
          data: {
            height: heightNumber,
            weight: weightNumber,
            userId: req.userId!,
          },
        });
      }

      if (activeHealthData) {
        await transaction.healthData.update({
          where: {
            id: activeHealthData.id,
          },
          data: {
            goal,
            targetDietDaily: caloriesNumber,
            levelActivity,
          },
        });
      } else {
        await transaction.healthData.create({
          data: {
            goal,
            targetDietDaily: caloriesNumber,
            levelActivity,
            userId: req.userId!,
          },
        });
      }
    });

    return res.json({
      message: 'Dados atualizados com sucesso.',
    });
  } catch (error) {
    console.error(
      'Erro ao atualizar o perfil:',
      error,
    );

    return res.status(500).json({
      error: 'Erro ao atualizar os dados.',
    });
  }
});