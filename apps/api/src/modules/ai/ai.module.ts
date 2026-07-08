import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { UserAiConfigController } from './user-ai-config.controller';
import { UserAiConfigService } from './user-ai-config.service';
import { EncryptionService } from './encryption.service';
import { AiAnalysis } from './entities/ai-analysis.entity';
import { UserAiConfig } from './entities/user-ai-config.entity';
import { BedrockProvider } from './providers/bedrock.provider';
import { OpenAiProvider } from './providers/openai.provider';
import { CredentialsModule } from '../credentials/credentials.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AiAnalysis, UserAiConfig]),
    CredentialsModule,
  ],
  controllers: [AiController, UserAiConfigController],
  providers: [
    AiService,
    UserAiConfigService,
    EncryptionService,
    BedrockProvider,
    OpenAiProvider,
    {
      provide: 'AI_PROVIDER',
      useClass: BedrockProvider,
    },
  ],
  exports: [AiService],
})
export class AiModule {}
