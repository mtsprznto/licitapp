import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class AnalyzeTextDto {
  @ApiProperty({ description: 'Texto de las bases de licitación' })
  @IsString()
  @IsNotEmpty()
  @MinLength(100)
  @MaxLength(50_000)
  texto!: string;

  @ApiPropertyOptional({ description: 'UUID interno de la licitación' })
  @IsOptional()
  @IsString()
  licitacion_id?: string;

  @ApiPropertyOptional({ description: 'Tipo de proceso: LP, LE, L1, AG...' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  tipo?: string;

  @ApiPropertyOptional({ description: 'Nombre del organismo comprador' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  organismo?: string;
}
