import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { Public } from './common/decorators/public.decorator';

@ApiTags('Estado')
@Controller()
export class AppController {
  constructor(private readonly dataSource: DataSource) {}

  // GET /api/health -> confirma que la API y la base de datos responden
  @Public()
  @Get('health')
  async health() {
    await this.dataSource.query('SELECT 1');
    return {
      api: 'ok',
      baseDeDatos: this.dataSource.isInitialized ? 'conectada' : 'desconectada',
      hora: new Date().toISOString(),
    };
  }
}
