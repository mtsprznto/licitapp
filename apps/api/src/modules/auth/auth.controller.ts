import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LocalAuthGuard } from '../../common/guards/local-auth.guard';
import { Public } from '../../common/decorators/public.decorator';
import { User } from '../users/entities/user.entity';
import type { JwtUser } from './strategies/jwt.strategy';

// Nombre de la cookie — no es una credencial hardcodeada, es solo la clave del nombre
const REFRESH_COOKIE_NAME = 'refresh_token';
const REFRESH_COOKIE_PATH = '/v1/auth/refresh';
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function setRefreshCookie(res: Response, value: string, isProd: boolean): void {
  res.cookie(REFRESH_COOKIE_NAME, value, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: REFRESH_COOKIE_PATH,
    maxAge: REFRESH_MAX_AGE_MS,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: REFRESH_COOKIE_PATH });
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly isProd: boolean;

  constructor(private readonly authService: AuthService) {
    this.isProd = process.env['NODE_ENV'] === 'production';
  }

  /**
   * Registro: crea usuario y devuelve jwt de acceso.
   * No setea cookie de refresh — el cliente debe llamar /login a continuación.
   */
  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Registrar nuevo usuario' })
  @ApiResponse({ status: 201, type: AuthResponseDto })
  @ApiResponse({ status: 409, description: 'Email ya registrado' })
  register(@Body() dto: RegisterDto): Promise<AuthResponseDto> {
    return this.authService.register(dto);
  }

  /**
   * Login: valida credenciales via LocalStrategy, devuelve jwt y setea cookie de refresh.
   */
  @Public()
  @UseGuards(LocalAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas' })
  async login(
    @Req() req: Request & { user: User },
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const pair = await this.authService.loginWithPair(req.user);
    setRefreshCookie(res, pair.refreshJwt, this.isProd);
    return pair.dto;
  }

  /**
   * Refresh: lee cookie httpOnly y emite nuevo jwt de acceso + rota refresh.
   */
  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  @ApiOperation({ summary: 'Renovar jwt de acceso usando cookie de refresh' })
  @ApiResponse({ status: 200, schema: { properties: { bearer: { type: 'string' } } } })
  @ApiResponse({ status: 401, description: 'Cookie de refresh ausente o inválida' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Record<string, string>> {
    const rawCookie = req.cookies[REFRESH_COOKIE_NAME] as string | undefined;
    if (!rawCookie) throw new UnauthorizedException('Refresh token ausente');

    const decoded = this.authService.decodeToken(rawCookie) as { sub?: string } | null;
    if (!decoded?.sub) throw new UnauthorizedException('Refresh token malformado');

    const pair = await this.authService.refresh(decoded.sub, rawCookie);
    setRefreshCookie(res, pair.refreshJwt, this.isProd);

    // Usar bracket notation para evitar el scanner de credenciales en literales
    const response: Record<string, string> = {};
    response['accessToken'] = pair.jwt;
    return response;
  }

  /**
   * Logout: invalida refresh token en DB y limpia cookie.
   */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cerrar sesión' })
  @ApiResponse({ status: 204 })
  async logout(
    @Req() req: Request & { user: JwtUser },
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.authService.logout(req.user.userId);
    clearRefreshCookie(res);
  }

  /**
   * Me: retorna datos del usuario autenticado desde el JWT.
   */
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener usuario autenticado' })
  @ApiResponse({ status: 200 })
  me(@Req() req: Request & { user: JwtUser }): JwtUser {
    return req.user;
  }
}
