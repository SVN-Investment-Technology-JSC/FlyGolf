import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ApiErrorFilter } from './common/api-error';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Business routes live under v1 (@Controller('v1/...')), so /api/health stays the same for CI and compose.
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ApiErrorFilter());
  // Behind a reverse proxy (Next rewrites, Coolify) set TRUST_PROXY=1 so req.ip is the client IP, used for rate limiting.
  if (process.env.TRUST_PROXY) {
    app.getHttpAdapter().getInstance().set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
  }
  app.enableShutdownHooks();
  const port = Number(process.env.PORT ?? 3333);
  await app.listen(port, '0.0.0.0');
}
bootstrap();
