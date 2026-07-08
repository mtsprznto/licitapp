import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: ['proveedor', 'comprador', 'admin'] })
  userType!: string;

  @ApiProperty()
  verifiedEmail!: boolean;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty()
  createdAt!: Date;

  static fromEntity(user: { id: string; email: string; name: string; userType: string; verifiedEmail: boolean; isActive: boolean; createdAt: Date }): UserResponseDto {
    const dto = new UserResponseDto();
    dto.id = user.id;
    dto.email = user.email;
    dto.name = user.name;
    dto.userType = user.userType;
    dto.verifiedEmail = user.verifiedEmail;
    dto.isActive = user.isActive;
    dto.createdAt = user.createdAt;
    return dto;
  }
}
