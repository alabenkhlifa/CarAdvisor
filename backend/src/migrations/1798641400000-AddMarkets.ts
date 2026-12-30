import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMarkets1798641400000 implements MigrationInterface {
    name = 'AddMarkets1798641400000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`INSERT INTO "markets" ("code", "name", "currency", "locale") VALUES ('tn', 'Tunisia', 'TND', 'fr-TN'), ('de', 'Germany', 'EUR', 'de-DE') ON CONFLICT ("code") DO NOTHING`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "markets" WHERE "code" IN ('tn', 'de')`);
    }

}
