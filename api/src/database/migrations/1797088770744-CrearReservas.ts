import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearReservas1797088770744 implements MigrationInterface {
  name = 'CrearReservas1797088770744';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."reservas_estado_enum" AS ENUM('CONFIRMADA', 'SENTADA', 'CANCELADA', 'NO_VINO')`,
    );
    await queryRunner.query(
      `CREATE TABLE "reservas" ("id" SERIAL NOT NULL, "nombre" character varying(80) NOT NULL, "apellido" character varying(80) NOT NULL, "telefono" character varying(30), "fecha_hora" TIMESTAMP WITH TIME ZONE NOT NULL, "personas" integer NOT NULL, "estado" "public"."reservas_estado_enum" NOT NULL DEFAULT 'CONFIRMADA', "notas" character varying(300), "mesa_id" integer NOT NULL, "orden_id" integer, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "creada_por_id" integer, CONSTRAINT "PK_309c659053bcf5e56f8e40a2b42" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3b53fd2d23109b14c32719b988" ON "reservas" ("fecha_hora") `,
    );
    await queryRunner.query(
      `ALTER TABLE "reservas" ADD CONSTRAINT "FK_d4d544979009adb460c6c97c52e" FOREIGN KEY ("mesa_id") REFERENCES "mesas"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservas" ADD CONSTRAINT "FK_aa03ebf13b3726816dbdb738694" FOREIGN KEY ("creada_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reservas" DROP CONSTRAINT "FK_aa03ebf13b3726816dbdb738694"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservas" DROP CONSTRAINT "FK_d4d544979009adb460c6c97c52e"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3b53fd2d23109b14c32719b988"`,
    );
    await queryRunner.query(`DROP TABLE "reservas"`);
    await queryRunner.query(`DROP TYPE "public"."reservas_estado_enum"`);
  }
}
