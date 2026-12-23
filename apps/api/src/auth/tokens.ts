import { SignJWT, createLocalJWKSet, createRemoteJWKSet, exportJWK, generateKeyPair, jwtVerify } from 'jose';
import type { JWTVerifyGetKey } from 'jose';
import type { Config } from '../config.js';

const DEV_ISSUER = 'http://localhost/dev-idp';
const DEV_AUDIENCE = 'proyectd-web';

export interface TokenService {
  /** Solo existe fuera de producción: emite tokens firmados con una llave efímera en memoria. */
  issueDevToken?: (userId: string) => Promise<string>;
  verify: (token: string) => Promise<string>; // devuelve el id de usuario (sub)
}

export async function createTokenService(config: Config): Promise<TokenService> {
  if (config.NODE_ENV === 'production') {
    // Cognito: validación completa contra el JWKS del emisor.
    const jwks: JWTVerifyGetKey = createRemoteJWKSet(new URL(`${config.OIDC_ISSUER}/.well-known/jwks.json`));
    return {
      verify: async (token) => {
        const { payload } = await jwtVerify(token, jwks, {
          issuer: config.OIDC_ISSUER,
          audience: config.OIDC_AUDIENCE,
          algorithms: ['RS256'],
          requiredClaims: ['sub', 'exp', 'iat'],
          clockTolerance: 5,
        });
        return String(payload.sub);
      },
    };
  }

  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), alg: 'RS256', use: 'sig' };
  const localJwks = createLocalJWKSet({ keys: [jwk] });
  return {
    issueDevToken: (userId) =>
      new SignJWT({})
        .setProtectedHeader({ alg: 'RS256' })
        .setSubject(userId)
        .setIssuer(DEV_ISSUER)
        .setAudience(DEV_AUDIENCE)
        .setIssuedAt()
        .setExpirationTime('30m')
        .sign(privateKey),
    verify: async (token) => {
      const { payload } = await jwtVerify(token, localJwks, {
        issuer: DEV_ISSUER,
        audience: DEV_AUDIENCE,
        algorithms: ['RS256'],
        requiredClaims: ['sub', 'exp', 'iat'],
        clockTolerance: 5,
      });
      return String(payload.sub);
    },
  };
}
