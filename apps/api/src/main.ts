import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ApiErrorFilter } from './common/api-error';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Đường dẫn nghiệp vụ nằm dưới v1 (@Controller('v1/...')), nên /api/health giữ nguyên cho CI và compose.
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ApiErrorFilter());
  // Sau reverse proxy (Next rewrites, Coolify) đặt TRUST_PROXY=1 để req.ip là IP khách, dùng cho giới hạn tần suất.
  if (process.env.TRUST_PROXY) {
    app.getHttpAdapter().getInstance().set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
  }
  app.enableShutdownHooks();
  const port = Number(process.env.PORT ?? 3333);
  await app.listen(port, '0.0.0.0');
}
bootstrap();
