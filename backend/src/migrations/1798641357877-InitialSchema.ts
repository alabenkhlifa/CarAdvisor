import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1798641357877 implements MigrationInterface {
    name = 'InitialSchema1798641357877'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "brands" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "logoUrl" character varying, "country" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_96db6bbbaa6f23cad26871339b6" UNIQUE ("name"), CONSTRAINT "PK_b0c437120b624da1034a81fc561" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."models_bodytype_enum" AS ENUM('sedan', 'suv', 'hatchback', 'minivan', 'coupe', 'convertible', 'wagon', 'pickup')`);
        await queryRunner.query(`CREATE TABLE "models" ("id" SERIAL NOT NULL, "brandId" integer NOT NULL, "name" character varying NOT NULL, "bodyType" "public"."models_bodytype_enum" NOT NULL, "fuelTypes" text NOT NULL, "yearStart" integer, "yearEnd" integer, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_47d4c91fd721d3534c80617b490" UNIQUE ("brandId", "name"), CONSTRAINT "PK_ef9ed7160ea69013636466bf2d5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "markets" ("id" SERIAL NOT NULL, "code" character varying NOT NULL, "name" character varying NOT NULL, "currency" character varying NOT NULL, "locale" character varying NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_eee173bc5f1c64176563c31a429" UNIQUE ("code"), CONSTRAINT "PK_dda44129b32f21ae9f1c28dcf99" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."vehicles_bodytype_enum" AS ENUM('sedan', 'suv', 'hatchback', 'minivan', 'coupe', 'convertible', 'wagon', 'pickup')`);
        await queryRunner.query(`CREATE TYPE "public"."vehicles_condition_enum" AS ENUM('new', 'used')`);
        await queryRunner.query(`CREATE TABLE "vehicles" ("id" SERIAL NOT NULL, "modelId" integer NOT NULL, "marketId" integer NOT NULL, "bodyType" "public"."vehicles_bodytype_enum", "trimName" character varying, "year" integer, "condition" "public"."vehicles_condition_enum" NOT NULL, "price" numeric(10,2) NOT NULL, "mileageKm" integer, "fuelType" character varying NOT NULL, "transmission" character varying NOT NULL, "engineSize" character varying, "horsepower" integer, "cvFiscal" integer, "color" character varying, "features" jsonb, "imageUrl" character varying, "sourceUrl" character varying, "sourceId" character varying NOT NULL, "isAvailable" boolean NOT NULL DEFAULT true, "listedAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_8e03637f3337b7b10b3d0803194" UNIQUE ("marketId", "sourceId"), CONSTRAINT "PK_18d8646b59304dce4af3a9e35b6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_9749edff766d6c24df1191e180" ON "vehicles" ("marketId", "condition", "price") `);
        await queryRunner.query(`CREATE TABLE "chat_sessions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "sessionToken" character varying NOT NULL, "marketId" integer NOT NULL, "preferences" jsonb NOT NULL DEFAULT '{}', "messages" jsonb NOT NULL DEFAULT '[]', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "expiresAt" TIMESTAMP NOT NULL, CONSTRAINT "UQ_d64067f85e590065ad52dfa11fd" UNIQUE ("sessionToken"), CONSTRAINT "PK_efc151a4aafa9a28b73dedc485f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "import_logs" ("id" SERIAL NOT NULL, "marketCode" character varying NOT NULL, "filename" character varying NOT NULL, "rowsProcessed" integer NOT NULL, "rowsInserted" integer NOT NULL, "rowsUpdated" integer NOT NULL, "errors" jsonb NOT NULL DEFAULT '[]', "startedAt" TIMESTAMP NOT NULL, "completedAt" TIMESTAMP, CONSTRAINT "PK_605638f3d14c87ce06601313f0e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "models" ADD CONSTRAINT "FK_1f36b4eb435f410c6749378cf8c" FOREIGN KEY ("brandId") REFERENCES "brands"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "vehicles" ADD CONSTRAINT "FK_5fe3e38b9bf4649e65fdfb04bdf" FOREIGN KEY ("modelId") REFERENCES "models"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "vehicles" ADD CONSTRAINT "FK_6445bc2216c188b4965cb331ac1" FOREIGN KEY ("marketId") REFERENCES "markets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "chat_sessions" ADD CONSTRAINT "FK_b6a33c0f22ba027c79dc9e1d431" FOREIGN KEY ("marketId") REFERENCES "markets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "chat_sessions" DROP CONSTRAINT "FK_b6a33c0f22ba027c79dc9e1d431"`);
        await queryRunner.query(`ALTER TABLE "vehicles" DROP CONSTRAINT "FK_6445bc2216c188b4965cb331ac1"`);
        await queryRunner.query(`ALTER TABLE "vehicles" DROP CONSTRAINT "FK_5fe3e38b9bf4649e65fdfb04bdf"`);
        await queryRunner.query(`ALTER TABLE "models" DROP CONSTRAINT "FK_1f36b4eb435f410c6749378cf8c"`);
        await queryRunner.query(`DROP TABLE "import_logs"`);
        await queryRunner.query(`DROP TABLE "chat_sessions"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9749edff766d6c24df1191e180"`);
        await queryRunner.query(`DROP TABLE "vehicles"`);
        await queryRunner.query(`DROP TYPE "public"."vehicles_condition_enum"`);
        await queryRunner.query(`DROP TYPE "public"."vehicles_bodytype_enum"`);
        await queryRunner.query(`DROP TABLE "markets"`);
        await queryRunner.query(`DROP TABLE "models"`);
        await queryRunner.query(`DROP TYPE "public"."models_bodytype_enum"`);
        await queryRunner.query(`DROP TABLE "brands"`);
    }

}
