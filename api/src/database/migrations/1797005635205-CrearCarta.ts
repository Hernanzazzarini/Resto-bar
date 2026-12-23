import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearCarta1797005635205 implements MigrationInterface {
  name = 'CrearCarta1797005635205';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."categorias_tipo_enum" AS ENUM('COMIDA', 'BEBIDA')`,
    );
    await queryRunner.query(
      `CREATE TABLE "categorias" ("id" SERIAL NOT NULL, "nombre" character varying(80) NOT NULL, "tipo" "public"."categorias_tipo_enum" NOT NULL, "orden" integer NOT NULL DEFAULT '0', "activa" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_ccdf6cd1a34ea90a7233325063d" UNIQUE ("nombre"), CONSTRAINT "PK_3886a26251605c571c6b4f861fe" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "productos" ("id" SERIAL NOT NULL, "nombre" character varying(120) NOT NULL, "descripcion" text, "precio" numeric(12,2) NOT NULL, "imagen_url" character varying(500), "disponible" boolean NOT NULL DEFAULT true, "va_a_cocina" boolean NOT NULL DEFAULT true, "categoria_id" integer NOT NULL, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_04f604609a0949a7f3b43400766" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "productos" ADD CONSTRAINT "FK_5aaee6054b643e7c778477193a3" FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "productos" DROP CONSTRAINT "FK_5aaee6054b643e7c778477193a3"`,
    );
    await queryRunner.query(`DROP TABLE "productos"`);
    await queryRunner.query(`DROP TABLE "categorias"`);
    await queryRunner.query(`DROP TYPE "public"."categorias_tipo_enum"`);
  }
}
