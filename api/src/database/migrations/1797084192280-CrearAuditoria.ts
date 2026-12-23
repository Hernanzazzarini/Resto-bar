import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearAuditoria1797084192280 implements MigrationInterface {
  name = 'CrearAuditoria1797084192280';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auditoria" ("id" SERIAL NOT NULL, "accion" character varying(50) NOT NULL, "entidad" character varying(50) NOT NULL, "entidad_id" integer, "antes" jsonb, "despues" jsonb, "datos" jsonb, "usuario_id" integer, "usuario_nombre" character varying(100), "turno_id" integer, "ruta" character varying(200) NOT NULL, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_135fe98308816fe3a2d458e6637" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_62a254509c59e01993bd425323" ON "auditoria" ("accion") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_80410c31abdba730689e24009c" ON "auditoria" ("creado_en") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_80410c31abdba730689e24009c"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_62a254509c59e01993bd425323"`,
    );
    await queryRunner.query(`DROP TABLE "auditoria"`);
  }
}
