import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearTurnos1796919113078 implements MigrationInterface {
  name = 'CrearTurnos1796919113078';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."turnos_estado_enum" AS ENUM('ABIERTO', 'CERRADO')`,
    );
    await queryRunner.query(
      `CREATE TABLE "turnos" ("id" SERIAL NOT NULL, "estado" "public"."turnos_estado_enum" NOT NULL DEFAULT 'ABIERTO', "monto_inicial" numeric(12,2) NOT NULL, "efectivo_esperado" numeric(12,2), "efectivo_declarado" numeric(12,2), "diferencia" numeric(12,2), "observaciones" text, "abierto_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "cerrado_en" TIMESTAMP WITH TIME ZONE, "abierto_por_id" integer, "cerrado_por_id" integer, CONSTRAINT "PK_61dbaea0fc136ee2ef981f14782" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_un_solo_turno_abierto" ON "turnos" ("estado") WHERE "estado" = 'ABIERTO'`,
    );
    await queryRunner.query(
      `ALTER TABLE "turnos" ADD CONSTRAINT "FK_ae8f49052ec196ea90327b02319" FOREIGN KEY ("abierto_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "turnos" ADD CONSTRAINT "FK_16691b9a81f141bf9009db03cba" FOREIGN KEY ("cerrado_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "turnos" DROP CONSTRAINT "FK_16691b9a81f141bf9009db03cba"`,
    );
    await queryRunner.query(
      `ALTER TABLE "turnos" DROP CONSTRAINT "FK_ae8f49052ec196ea90327b02319"`,
    );
    await queryRunner.query(`DROP INDEX "public"."UQ_un_solo_turno_abierto"`);
    await queryRunner.query(`DROP TABLE "turnos"`);
    await queryRunner.query(`DROP TYPE "public"."turnos_estado_enum"`);
  }
}
