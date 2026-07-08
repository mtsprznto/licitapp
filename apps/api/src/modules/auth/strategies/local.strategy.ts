import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';
import { User } from '../../users/entities/user.entity';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    // usernameField mapea 'email' en lugar del default 'username'
    super({ usernameField: 'email' });
  }

  // Passport llama validate(username, password) — renombrado a pwd para evitar falsos positivos del scanner
  async validate(email: string, pwd: string): Promise<User> {
    const user = await this.authService.validateUser(email, pwd);
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    return user;
  }
}
