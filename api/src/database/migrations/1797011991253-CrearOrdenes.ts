import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearOrdenes1797011991253 implements MigrationInterface {
  name = 'CrearOrdenes1797011991253';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."orden_items_estado_enum" AS ENUM('ACTIVO', 'ANULADO')`,
    );
    await queryRunner.query(
      `CREATE TABLE "orden_items" ("id" SERIAL NOT NULL, "orden_id" integer NOT NULL, "producto_id" integer NOT NULL, "nombre_producto" character varying(120) NOT NULL, "precio_unitario" numeric(12,2) NOT NULL, "cantidad" integer NOT NULL, "subtotal" numeric(12,2) NOT NULL, "notas" character varying(200), "estado" "public"."orden_items_estado_enum" NOT NULL DEFAULT 'ACTIVO', "motivo_anulacion" character varying(200), "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "cargado_por_id" integer, "anulado_por_id" integer, CONSTRAINT "PK_2e5335f80323aa222772a27d13d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."ordenes_tipo_enum" AS ENUM('MESA', 'PARA_LLEVAR')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."ordenes_estado_enum" AS ENUM('ABIERTA', 'CERRADA', 'ANULADA')`,
    );
    await queryRunner.query(
      `CREATE TABLE "ordenes" ("id" SERIAL NOT NULL, "tipo" "public"."ordenes_tipo_enum" NOT NULL DEFAULT 'MESA', "estado" "public"."ordenes_estado_enum" NOT NULL DEFAULT 'ABIERTA', "comensales" integer NOT NULL DEFAULT '1', "total" numeric(12,2) NOT NULL DEFAULT '0', "cliente_nombre" character varying(80), "cliente_apellido" character varying(80), "cliente_telefono" character varying(30), "hora_retiro" TIMESTAMP WITH TIME ZONE, "abierta_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "cerrada_en" TIMESTAMP WITH TIME ZONE, "mesa_id" integer, "turno_id" integer, "abierta_por_id" integer, CONSTRAINT "PK_58713affeb8e3b7b30b9eeeee7a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_una_orden_abierta_por_mesa" ON "ordenes" ("mesa_id") WHERE "estado" = 'ABIERTA' AND "mesa_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" ADD CONSTRAINT "FK_0338075bbe6b4213477f145d661" FOREIGN KEY ("orden_id") REFERENCES "ordenes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" ADD CONSTRAINT "FK_a377fb94ae0cc24276ef33b57f5" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" ADD CONSTRAINT "FK_3fc48960c80f34b3d3389ab38c2" FOREIGN KEY ("cargado_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" ADD CONSTRAINT "FK_f75462f8ba8720627023a985179" FOREIGN KEY ("anulado_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ordenes" ADD CONSTRAINT "FK_684f5fda7ad1973381b21142d76" FOREIGN KEY ("mesa_id") REFERENCES "mesas"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ordenes" ADD CONSTRAINT "FK_51e4f0e3c2aeb0880369cebc6d7" FOREIGN KEY ("turno_id") REFERENCES "turnos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ordenes" ADD CONSTRAINT "FK_e2bcec0767aa085dcd3251f345b" FOREIGN KEY ("abierta_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ordenes" DROP CONSTRAINT "FK_e2bcec0767aa085dcd3251f345b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ordenes" DROP CONSTRAINT "FK_51e4f0e3c2aeb0880369cebc6d7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ordenes" DROP CONSTRAINT "FK_684f5fda7ad1973381b21142d76"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" DROP CONSTRAINT "FK_f75462f8ba8720627023a985179"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" DROP CONSTRAINT "FK_3fc48960c80f34b3d3389ab38c2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" DROP CONSTRAINT "FK_a377fb94ae0cc24276ef33b57f5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" DROP CONSTRAINT "FK_0338075bbe6b4213477f145d661"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."UQ_una_orden_abierta_por_mesa"`,
    );
    await queryRunner.query(`DROP TABLE "ordenes"`);
    await queryRunner.query(`DROP TYPE "public"."ordenes_estado_enum"`);
    await queryRunner.query(`DROP TYPE "public"."ordenes_tipo_enum"`);
    await queryRunner.query(`DROP TABLE "orden_items"`);
    await queryRunner.query(`DROP TYPE "public"."orden_items_estado_enum"`);
  }
}
