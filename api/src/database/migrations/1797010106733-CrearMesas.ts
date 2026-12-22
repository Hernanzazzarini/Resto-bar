import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearMesas1797010106733 implements MigrationInterface {
  name = 'CrearMesas1797010106733';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."mesas_forma_enum" AS ENUM('CUADRADA', 'REDONDA')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."mesas_estado_enum" AS ENUM('LIBRE', 'RESERVADA', 'OCUPADA')`,
    );
    await queryRunner.query(
      `CREATE TABLE "mesas" ("id" SERIAL NOT NULL, "numero" integer NOT NULL, "capacidad" integer NOT NULL DEFAULT '4', "zona" character varying(40) NOT NULL DEFAULT 'Salón', "pos_x" integer NOT NULL DEFAULT '0', "pos_y" integer NOT NULL DEFAULT '0', "ancho" integer NOT NULL DEFAULT '100', "alto" integer NOT NULL DEFAULT '100', "forma" "public"."mesas_forma_enum" NOT NULL DEFAULT 'CUADRADA', "qr_token" character varying(32) NOT NULL, "estado" "public"."mesas_estado_enum" NOT NULL DEFAULT 'LIBRE', "activa" boolean NOT NULL DEFAULT true, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_bf3308bfc83976c146d9fd2cf79" UNIQUE ("numero"), CONSTRAINT "UQ_4939063702f5ac158fa00c87646" UNIQUE ("qr_token"), CONSTRAINT "PK_ccff054bd3dad6539869d03350c" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "mesas"`);
    await queryRunner.query(`DROP TYPE "public"."mesas_estado_enum"`);
    await queryRunner.query(`DROP TYPE "public"."mesas_forma_enum"`);
  }
}
