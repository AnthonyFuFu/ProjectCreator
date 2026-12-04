import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.PORT ?? 8080);
  await app.listen(port);
  console.log(`Backend listening on http://localhost:${port}`);
}

await bootstrap();
