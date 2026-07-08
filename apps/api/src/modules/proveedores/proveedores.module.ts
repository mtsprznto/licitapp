import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProveedoresController } from './proveedores.controller';
import { ProveedoresService } from './proveedores.service';
import { MatchingService } from './matching.service';
import { PerfilProveedor } from './entities/perfil-proveedor.entity';
import { Licitacion } from '../licitaciones/entities/licitacion.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PerfilProveedor, Licitacion])],
  controllers: [ProveedoresController],
  providers: [ProveedoresService, MatchingService],
  exports: [ProveedoresService, MatchingService],
})
export class ProveedoresModule {}
