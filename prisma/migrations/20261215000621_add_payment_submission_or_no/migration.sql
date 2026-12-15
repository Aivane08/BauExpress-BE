-- DropForeignKey
ALTER TABLE "PaymentSubmission" DROP CONSTRAINT "PaymentSubmission_orderId_fkey";

-- AlterTable
ALTER TABLE "PaymentSubmission" ADD COLUMN     "orNo" TEXT;

-- AddForeignKey
ALTER TABLE "PaymentSubmission" ADD CONSTRAINT "PaymentSubmission_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
