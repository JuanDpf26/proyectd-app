import { z } from 'zod';

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    CORS_ORIGINS: z.string().default('http://localhost:3000'),
    OIDC_ISSUER: z.string().default(''),
    OIDC_AUDIENCE: z.string().default(''),
    // Solo desarrollo: credenciales ficticias del ingreso local (en producción lo hace Cognito).
    DEV_PASSWORD: z.string().min(8).default('Demo-1234'),
    DEV_MFA_CODE: z.string().regex(/^\d{6}$/).default('123456'),
  })
  .superRefine((env, ctx) => {
    const origins = env.CORS_ORIGINS.split(',').map((o) => o.trim());
    if (origins.includes('*')) {
      ctx.addIssue({ code: 'custom', message: 'CORS_ORIGINS no puede ser *' });
    }
    if (env.NODE_ENV === 'production') {
      if (!env.OIDC_ISSUER.startsWith('https://') || !env.OIDC_AUDIENCE) {
        ctx.addIssue({ code: 'custom', message: 'En producción se exige OIDC_ISSUER https y OIDC_AUDIENCE' });
      }
      if (origins.some((o) => !o.startsWith('https://'))) {
        ctx.addIssue({ code: 'custom', message: 'En producción CORS_ORIGINS debe ser https' });
      }
    }
  });

export type Config = z.infer<typeof schema> & { corsList: string[] };

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const parsed = schema.parse(env);
  return { ...parsed, corsList: parsed.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean) };
}
