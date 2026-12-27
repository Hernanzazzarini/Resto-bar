import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearCaja1797085240217 implements MigrationInterface {
  name = 'CrearCaja1797085240217';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."pagos_medio_enum" AS ENUM('EFECTIVO', 'DEBITO', 'CREDITO', 'TRANSFERENCIA', 'MERCADOPAGO')`,
    );
    await queryRunner.query(
      `CREATE TABLE "pagos" ("id" SERIAL NOT NULL, "ticket_id" integer NOT NULL, "medio" "public"."pagos_medio_enum" NOT NULL, "monto" numeric(12,2) NOT NULL, "turno_id" integer NOT NULL, "cobrado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "cobrado_por_id" integer, CONSTRAINT "PK_37321ca70a2ed50885dc205beb2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."tickets_estado_enum" AS ENUM('PENDIENTE', 'PAGADO', 'ANULADO')`,
    );
    await queryRunner.query(
      `CREATE TABLE "tickets" ("id" SERIAL NOT NULL, "numero" integer NOT NULL, "estado" "public"."tickets_estado_enum" NOT NULL DEFAULT 'PENDIENTE', "orden_id" integer NOT NULL, "turno_id" integer NOT NULL, "subtotal" numeric(12,2) NOT NULL, "descuento" numeric(12,2) NOT NULL DEFAULT '0', "total" numeric(12,2) NOT NULL, "detalle" jsonb NOT NULL, "emitido_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "pagado_en" TIMESTAMP WITH TIME ZONE, "motivo_anulacion" character varying(200), "emitido_por_id" integer, CONSTRAINT "UQ_9fc02f85f666ec7e919d8625067" UNIQUE ("numero"), CONSTRAINT "PK_343bc942ae261cf7a1377f48fd0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "pagos" ADD CONSTRAINT "FK_050a3d68326696333ad0e9d9c3e" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pagos" ADD CONSTRAINT "FK_f8105363de9abb3e155b23a63e2" FOREIGN KEY ("cobrado_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tickets" ADD CONSTRAINT "FK_683e8ccae62e81d69dca030894a" FOREIGN KEY ("orden_id") REFERENCES "ordenes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tickets" ADD CONSTRAINT "FK_e3ea2fa0ea9b94ca3b5358d5660" FOREIGN KEY ("turno_id") REFERENCES "turnos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tickets" ADD CONSTRAINT "FK_1067238afe0f7dca706ca639181" FOREIGN KEY ("emitido_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tickets" DROP CONSTRAINT "FK_1067238afe0f7dca706ca639181"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tickets" DROP CONSTRAINT "FK_e3ea2fa0ea9b94ca3b5358d5660"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tickets" DROP CONSTRAINT "FK_683e8ccae62e81d69dca030894a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pagos" DROP CONSTRAINT "FK_f8105363de9abb3e155b23a63e2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pagos" DROP CONSTRAINT "FK_050a3d68326696333ad0e9d9c3e"`,
    );
    await queryRunner.query(`DROP TABLE "tickets"`);
    await queryRunner.query(`DROP TYPE "public"."tickets_estado_enum"`);
    await queryRunner.query(`DROP TABLE "pagos"`);
    await queryRunner.query(`DROP TYPE "public"."pagos_medio_enum"`);
  }
}
