import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, FindOptionsWhere, Repository } from 'typeorm';
import { Auditoria } from './entities/auditoria.entity';
import { FiltroAuditoriaDto } from './dto/filtro-auditoria.dto';

@Injectable()
export class AuditoriaService {
  constructor(
    @InjectRepository(Auditoria)
    private readonly auditoriaRepo: Repository<Auditoria>,
  ) {}

  registrar(datos: Partial<Auditoria>): Promise<Auditoria> {
    return this.auditoriaRepo.save(this.auditoriaRepo.create(datos));
  }

  // Lista con filtros, lo más nuevo primero
  listar(filtro: FiltroAuditoriaDto): Promise<Auditoria[]> {
    const where: FindOptionsWhere<Auditoria> = {};
    if (filtro.accion) where.accion = filtro.accion;
    if (filtro.usuarioId) where.usuarioId = filtro.usuarioId;
    if (filtro.turnoId) where.turnoId = filtro.turnoId;
    if (filtro.fecha) {
      // Todo el día pedido, en hora de Argentina (UTC-3)
      const desde = new Date(`${filtro.fecha}T00:00:00-03:00`);
      const hasta = new Date(`${filtro.fecha}T23:59:59.999-03:00`);
      where.creadoEn = Between(desde, hasta);
    }
    return this.auditoriaRepo.find({
      where,
      order: { creadoEn: 'DESC' },
      take: filtro.limite ?? 100,
    });
  }
}