import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma';
import { env } from '../config/env';

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';

export async function redirectToGithub(_req: Request, res: Response) {
  const params = new URLSearchParams({
    client_id: env.github.clientId,
    redirect_uri: env.github.callbackUrl,
    scope: 'read:user',
  });

  return res.redirect(`${GITHUB_AUTHORIZE_URL}?${params.toString()}`);
}

export async function githubCallback(req: Request, res: Response) {
  try {
    const code = req.query.code as string | undefined;

    if (!code) {
      return res.status(400).json({
        error: 'Parâmetro "code" ausente.',
      });
    }

    const tokenResponse = await fetch(GITHUB_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: env.github.clientId,
        client_secret: env.github.clientSecret,
        code,
        redirect_uri: env.github.callbackUrl,
      }),
    });

    const tokenData = (await tokenResponse.json()) as {
      access_token?: string;
      token_type?: string;
      scope?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenResponse.ok || !tokenData.access_token) {
      console.error('Falha na autenticação com o GitHub:', {
        status: tokenResponse.status,
        error: tokenData.error,
        description: tokenData.error_description,
      });

      return res.status(401).json({
        error: 'Falha ao autenticar com o GitHub.',
      });
    }

    const userResponse = await fetch(GITHUB_USER_URL, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'sinutre-back',
      },
    });

    if (!userResponse.ok) {
      console.error('Falha ao buscar usuário no GitHub:', {
        status: userResponse.status,
      });

      return res.status(502).json({
        error: 'Não foi possível obter os dados do usuário no GitHub.',
      });
    }

    const githubUser = (await userResponse.json()) as {
      id: number;
      login: string;
      name: string | null;
      avatar_url: string | null;
    };

    const user = await prisma.user.upsert({
      where: {
        githubId: String(githubUser.id),
      },
      update: {
        githubLogin: githubUser.login,
        name: githubUser.name ?? githubUser.login,
        avatarUrl: githubUser.avatar_url ?? undefined,
      },
      create: {
        githubId: String(githubUser.id),
        githubLogin: githubUser.login,
        name: githubUser.name ?? githubUser.login,
        avatarUrl: githubUser.avatar_url ?? undefined,
      },
    });

    const token = jwt.sign(
      { sub: user.id },
      env.jwtSecret,
      { expiresIn: '7d' },
    );

    return res.redirect(
      `${env.frontendUrl}/?token=${encodeURIComponent(token)}`,
    );
  } catch (error) {
    console.error('Erro inesperado no OAuth do GitHub:', error);

    return res.status(500).json({
      error: 'Erro interno ao autenticar com o GitHub.',
    });
  }
}