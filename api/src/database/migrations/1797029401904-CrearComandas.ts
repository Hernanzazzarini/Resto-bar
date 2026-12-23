import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearComandas1797029401904 implements MigrationInterface {
  name = 'CrearComandas1797029401904';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."comandas_estado_enum" AS ENUM('PENDIENTE', 'EN_PREPARACION', 'LISTA', 'ENTREGADA')`,
    );
    await queryRunner.query(
      `CREATE TABLE "comandas" ("id" SERIAL NOT NULL, "estado" "public"."comandas_estado_enum" NOT NULL DEFAULT 'PENDIENTE', "orden_id" integer NOT NULL, "enviada_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "iniciada_en" TIMESTAMP WITH TIME ZONE, "lista_en" TIMESTAMP WITH TIME ZONE, "entregada_en" TIMESTAMP WITH TIME ZONE, "enviada_por_id" integer, "lista_por_id" integer, CONSTRAINT "PK_f2a79c4679e1b8f6342d758f964" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" ADD "comanda_id" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "comandas" ADD CONSTRAINT "FK_9471ba83c3b46154eba2f3f5f59" FOREIGN KEY ("orden_id") REFERENCES "ordenes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "comandas" ADD CONSTRAINT "FK_62eff508eb4369de7fc0d8420b0" FOREIGN KEY ("enviada_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "comandas" ADD CONSTRAINT "FK_e1e07841fa9cd9ecf1efa3643bb" FOREIGN KEY ("lista_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" ADD CONSTRAINT "FK_5babcdfed55bc29f6ebf6de94ab" FOREIGN KEY ("comanda_id") REFERENCES "comandas"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "orden_items" DROP CONSTRAINT "FK_5babcdfed55bc29f6ebf6de94ab"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comandas" DROP CONSTRAINT "FK_e1e07841fa9cd9ecf1efa3643bb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comandas" DROP CONSTRAINT "FK_62eff508eb4369de7fc0d8420b0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comandas" DROP CONSTRAINT "FK_9471ba83c3b46154eba2f3f5f59"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orden_items" DROP COLUMN "comanda_id"`,
    );
    await queryRunner.query(`DROP TABLE "comandas"`);
    await queryRunner.query(`DROP TYPE "public"."comandas_estado_enum"`);
  }
}
