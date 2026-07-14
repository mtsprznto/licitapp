---
name: backend-nestjs
description: NestJS backend patterns for Licitapp — modules, TypeORM entities, DTOs, services, controllers
compatibility: opencode
metadata:
  type: architecture
  domain: backend
---

## Estructura de módulo completa

Cada módulo sigue una estructura consistente:

```
modules/<name>/
├── <name>.module.ts
├── <name>.controller.ts
├── <name>.service.ts
├── entities/
│   ├── <name>.entity.ts
│   └── .gitkeep
└── dto/
    ├── <name>.dto.ts
    └── .gitkeep
```

## Patrón de módulo típico

```ts
@Module({
  imports: [TypeOrmModule.forFeature([Entity])],
  controllers: [Controller],
  providers: [Service],
  exports: [Service],
})
export class FeatureModule {}
```

Si otro módulo necesita usar la entidad, el módulo debe exportar TypeOrmModule.forFeature:

```ts
@Module({
  imports: [TypeOrmModule.forFeature([Entity])],
  controllers: [Controller],
  providers: [Service],
  exports: [TypeOrmModule.forFeature([Entity]), Service],
})
```

## Controller pattern

- Decoradores @Controller('ruta') con prefijo versionado
- @Get(), @Post(), @Put(), @Delete(), @Patch()
- @Param(), @Query(), @Body(), @Req(), @Res()
- @HttpCode() para códigos específicos
- @Public() para rutas sin auth
- @Roles() para control de acceso por tipo de usuario

## Service pattern

- @Injectable() con lógica de negocio desacoplada del controller
- Inyección de dependencias en constructor: private readonly repo: Repository<Entity>
- Métodos async/await con manejo de errores
- never devolver entities directamente — mapear a DTOs de respuesta

## Custom repository pattern (como UsersModule)

```ts
@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}
  async findById(id: string): Promise<User | null> {
    return this.repo.findOne({ where: { id } });
  }
}
```

## ValidationPipe global (en main.ts)

```ts
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,
  transform: true,
  forbidNonWhitelisted: true,
}));
```

## Manejo de errores

- AllExceptionsFilter global: @Catch() captura todo
- NotFoundException para recursos no encontrados
- BadRequestException para validación
- UnauthorizedException para auth
- ConflictException para duplicados
