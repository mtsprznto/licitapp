import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'usuario@empresa.cl' })
  @IsEmail()
  email!: string;

  @ApiProperty({ minLength: 8, description: 'Debe contener letras y números' })
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d)/, { message: 'Debe tener letras y números' })
  password!: string;

  @ApiProperty({ example: 'Roberto González', minLength: 2, maxLength: 100 })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ enum: ['proveedor', 'comprador'], default: 'proveedor' })
  @IsEnum(['proveedor', 'comprador'])
  @IsOptional()
  userType?: 'proveedor' | 'comprador';
}
