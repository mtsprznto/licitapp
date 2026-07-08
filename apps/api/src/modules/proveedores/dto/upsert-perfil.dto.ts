import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UpsertPerfilDto {
  @ApiPropertyOptional({
    description: 'Rubros de interés: TI, Consultoría, Salud, etc.',
    type: [String],
    example: ['TI', 'Consultoría'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  rubros?: string[];

  @ApiPropertyOptional({
    description: 'Regiones de interés',
    type: [String],
    example: ['Región Metropolitana', 'Valparaíso'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  regiones?: string[];

  @ApiPropertyOptional({
    description: 'Palabras clave para matching en título/descripción de licitaciones',
    type: [String],
    example: ['software', 'desarrollo', 'plataforma'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  palabrasClave?: string[];

  @ApiPropertyOptional({
    description: 'Monto mínimo de interés en CLP',
    example: 1000000,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  montoMin?: number;

  @ApiPropertyOptional({
    description: 'Monto máximo de interés en CLP',
    example: 50000000,
  })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  montoMax?: number;

  @ApiPropertyOptional({
    description: 'RUT de la empresa en formato XX.XXX.XXX-X',
    example: '20.070.072-4',
  })
  @IsString()
  @IsOptional()
  @Matches(/^\d{1,2}\.\d{3}\.\d{3}-[\dkK]$/, {
    message: 'Formato RUT inválido. Ej: 20.070.072-4',
  })
  rutEmpresa?: string;
}
