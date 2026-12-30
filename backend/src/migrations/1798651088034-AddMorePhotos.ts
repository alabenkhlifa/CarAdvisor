import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMorePhotos1798651088034 implements MigrationInterface {
    name = 'AddMorePhotos1798651088034'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vehicles" ADD "moreImageUrls" text array NOT NULL DEFAULT '{}'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vehicles" DROP COLUMN "moreImageUrls"`);
    }

}
