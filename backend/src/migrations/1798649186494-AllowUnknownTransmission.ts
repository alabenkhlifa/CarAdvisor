import { MigrationInterface, QueryRunner } from "typeorm";

export class AllowUnknownTransmission1798649186494 implements MigrationInterface {
    name = 'AllowUnknownTransmission1798649186494'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vehicles" ALTER COLUMN "transmission" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vehicles" ALTER COLUMN "transmission" SET NOT NULL`);
    }

}
