import { MigrationInterface, QueryRunner } from "typeorm";

export class AllowUnknownFuelType1798646623421 implements MigrationInterface {
    name = 'AllowUnknownFuelType1798646623421'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vehicles" ALTER COLUMN "fuelType" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vehicles" ALTER COLUMN "fuelType" SET NOT NULL`);
    }

}
