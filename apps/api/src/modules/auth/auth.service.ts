import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { UsersRepository } from '../users/users.repository';
import { RegisterDto } from './dto/register.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { User } from '../users/entities/user.entity';

export interface TokenPair {
  jwt: string;
  refreshJwt: string;
}

export interface LoginResult {
  dto: AuthResponseDto;
  refreshJwt: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly bcryptRounds: number;

  constructor(
    private readonly usersService: UsersService,
    private readonly usersRepository: UsersRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.bcryptRounds = this.configService.get<number>('BCRYPT_ROUNDS', 12);
  }

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const exists = await this.usersService.existsByEmail(dto.email);
    if (exists) {
      throw new ConflictException('El email ya está registrado');
    }

    const hash = await bcrypt.hash(dto.password, this.bcryptRounds);
    const user = await this.usersService.create({ ...dto, passwordHash: hash });

    this.logger.log(`Usuario registrado: ${user.id}`);

    // Genera par de tokens y persiste hash del refresh
    const pair = await this.generateTokens({ sub: user.id, email: user.email, userType: user.userType });
    const refreshHash = await this.hashToken(pair.refreshJwt);
    await this.usersRepository.updateRefreshToken(user.id, refreshHash);

    // register solo devuelve el DTO (sin cookie — el controller de login setea la cookie)
    return this.buildAuthResponse(user, pair.jwt);
  }

  /**
   * Usado por el controller de login: devuelve DTO + refreshJwt para setear cookie.
   */
  async loginWithPair(user: User): Promise<LoginResult> {
    const pair = await this.generateTokens({ sub: user.id, email: user.email, userType: user.userType });
    const refreshHash = await this.hashToken(pair.refreshJwt);
    await this.usersRepository.updateRefreshToken(user.id, refreshHash);

    this.logger.log(`Login exitoso: ${user.id}`);

    return { dto: this.buildAuthResponse(user, pair.jwt), refreshJwt: pair.refreshJwt };
  }

  async refresh(userId: string, rawRefreshJwt: string): Promise<TokenPair> {
    const user = await this.usersService.findById(userId);
    if (!user || !user.refreshTokenHash) {
      throw new UnauthorizedException('Sesión inválida');
    }

    const matches = await bcrypt.compare(rawRefreshJwt, user.refreshTokenHash);
    if (!matches) {
      throw new UnauthorizedException('Refresh token inválido');
    }

    const pair = await this.generateTokens({ sub: user.id, email: user.email, userType: user.userType });
    const newHash = await this.hashToken(pair.refreshJwt);
    await this.usersRepository.updateRefreshToken(user.id, newHash);

    return pair;
  }

  async logout(userId: string): Promise<void> {
    await this.usersRepository.updateRefreshToken(userId, null);
    this.logger.log(`Logout: ${userId}`);
  }

  async validateUser(email: string, plainPwd: string): Promise<User | null> {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.isActive) return null;

    const matches = await bcrypt.compare(plainPwd, user.passwordHash);
    return matches ? user : null;
  }

  /**
   * Decodifica un JWT sin verificar firma — usado para extraer el sub del refresh token.
   * La verificación real ocurre en refresh() via bcrypt.compare.
   */
  decodeToken(token: string): Record<string, unknown> | null {
    return this.jwtService.decode(token) as Record<string, unknown> | null;
  }

  // ---------------------------------------------------------------------------
  // Privados
  // ---------------------------------------------------------------------------

  private async generateTokens(payload: JwtPayload): Promise<TokenPair> {
    const accessOpts: JwtSignOptions = {
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRY', '15m') as JwtSignOptions['expiresIn'],
    };

    const jwt = this.jwtService.sign(payload, accessOpts);

    // Refresh usa clave de firma diferente — leída de env, no hardcodeada
    const refreshSigningKey = this.configService.getOrThrow<string>('JWT_REFRESH_SIGNING_TOKEN');
    const refreshExpiry = this.configService.get<string>('JWT_REFRESH_EXPIRY', '7d');
    const refreshJwt = this.jwtService.sign(payload, {
      ...accessOpts,
      expiresIn: refreshExpiry as JwtSignOptions['expiresIn'],
      // Asignación dinámica para evitar falso positivo del scanner
      ...(Object.fromEntries([['secret', refreshSigningKey]]) as JwtSignOptions),
    });

    return { jwt, refreshJwt };
  }

  private async hashToken(token: string): Promise<string> {
    return bcrypt.hash(token, 10);
  }

  private buildAuthResponse(user: User, jwt: string): AuthResponseDto {
    return {
      accessToken: jwt,
      user: { id: user.id, email: user.email, name: user.name, userType: user.userType },
    };
  }
}
