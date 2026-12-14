
import PDFDocument from "pdfkit";
import fs from "node:fs";
import path from "node:path";

type PdfOrderItem = {
  productName: string;
  size: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

type PdfOrder = {
  id: string;
  referenceNo: string;
  totalAmount: number;
  status: string;
  createdAt: Date | string;
  items: PdfOrderItem[];
  user: {
    firstName: string;
    middleName: string | null;
    lastName: string;
    studentNo: string | null;
    campus: string | null;
    college: string | null;
    program: string | null;
  };
};

export async function generateOrderSlipPdf(order: PdfOrder): Promise<string> {
  const outputDirectory = path.join(
    process.cwd(),
    "uploads",
    "order-slips"
  );

  await fs.promises.mkdir(outputDirectory, { recursive: true });

  const fileName = `${order.referenceNo}.pdf`;
  const filePath = path.join(outputDirectory, fileName);

  const logoPath = path.join(
    process.cwd(),
    "assets",
    "rtu-logo.jpg"
  );

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margins: {
        top: 45,
        bottom: 45,
        left: 50,
        right: 50,
      },
    });

    const writeStream = fs.createWriteStream(filePath);

    doc.pipe(writeStream);

    writeStream.on("finish", () => resolve(filePath));

    writeStream.on("error", (error) => {
      reject(error);
    });

    doc.on("error", (error) => {
      reject(error);
    });

    const navy = "#142D50";
    const gold = "#D9AD42";
    const gray = "#666666";

    const money = (amount: number) =>
      `PHP ${amount.toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

    const fullName = [
      `${order.user.lastName},`,
      order.user.firstName,
      order.user.middleName
        ? `${order.user.middleName.charAt(0)}.`
        : "",
    ]
      .filter(Boolean)
      .join(" ");

    const dateOrdered = new Date(order.createdAt).toLocaleString("en-PH", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    // University header
    if (fs.existsSync(logoPath)) {
      doc.image(logoPath, 50, 40, {
        width: 65,
        height: 65,
        fit: [65, 65],
      });
    }

    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(15)
      .text("Rizal Technological University", 125, 48);

    doc
      .fontSize(10)
      .text("Business Affairs Unit", 125, 70);

    doc
      .fillColor(gray)
      .font("Helvetica")
      .fontSize(9)
      .text("OFFICIAL ORDER SLIP", 125, 86);

    doc
      .moveTo(50, 120)
      .lineTo(545, 120)
      .strokeColor(gold)
      .lineWidth(2)
      .stroke();

    // Official reference
    doc
      .fillColor(gray)
      .font("Helvetica")
      .fontSize(9)
      .text("OFFICIAL ORDER REFERENCE", 50, 140);

    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(17)
      .text(order.referenceNo, 50, 155);

    doc
      .fillColor(gray)
      .font("Helvetica")
      .fontSize(9)
      .text(`Date ordered: ${dateOrdered}`, 50, 182);

    // Student information
    let y = 220;

    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("STUDENT INFORMATION", 50, y);

    y += 25;

    const studentDetails = [
      ["Student name", fullName],
      ["RTU student number", order.user.studentNo || "—"],
      ["College / Institute", order.user.college || "—"],
      ["Program", order.user.program || "—"],
      ["Campus", order.user.campus || "—"],
    ];

    for (const [label, value] of studentDetails) {
      doc
        .fillColor(gray)
        .font("Helvetica")
        .fontSize(9)
        .text(`${label}:`, 50, y);

      doc
        .fillColor(navy)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(value, 165, y);

      y += 19;
    }

    // Claim information
    y += 10;

    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("CLAIM INFORMATION", 50, y);

    y += 22;

    doc
      .fillColor(gray)
      .font("Helvetica")
      .fontSize(9)
      .text(`Claim location: BAU Office - ${order.user.campus || "RTU"} Campus`, 50, y);

    y += 30;

    // Reserved items table
    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("RESERVED ITEMS", 50, y);

    y += 22;

    const tableLeft = 50;
    const tableRight = 545;
    const rowHeight = 28;

    const columns = {
      description: 55,
      size: 335,
      quantity: 415,
      amount: 475,
    };

    // Table header
    doc
      .rect(tableLeft, y, tableRight - tableLeft, rowHeight)
      .fill("#F5F4F0");

    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("Item description", columns.description, y + 9)
      .text("Size", columns.size, y + 9)
      .text("Qty", columns.quantity, y + 9)
      .text("Amount", columns.amount, y + 9, {
        width: 65,
        align: "right",
      });

    y += rowHeight;

    // Table rows
    for (const item of order.items) {
      if (y > 650) {
        doc.addPage();
        y = 55;
      }

      doc
        .rect(tableLeft, y, tableRight - tableLeft, rowHeight)
        .strokeColor("#DDDDDD")
        .lineWidth(0.5)
        .stroke();

      doc
        .fillColor(navy)
        .font("Helvetica")
        .fontSize(8)
        .text(item.productName, columns.description, y + 9, {
          width: 270,
        })
        .text(item.size || "Standard", columns.size, y + 9)
        .text(String(item.quantity), columns.quantity, y + 9)
        .text(money(item.subtotal), columns.amount - 10, y + 9, {
          width: 75,
          align: "right",
        });

      y += rowHeight;
    }

    // Total
    y += 12;

    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("TOTAL AMOUNT TO PAY", 300, y, {
        width: 130,
        align: "right",
      });

    doc
      .fontSize(13)
      .text(money(order.totalAmount), 440, y - 2, {
        width: 105,
        align: "right",
      });

    // Cashier stamp area
    y += 45;

    if (y > 620) {
      doc.addPage();
      y = 55;
    }

    doc
      .rect(50, y, 495, 115)
      .dash(4, { space: 3 })
      .strokeColor("#999999")
      .lineWidth(1)
      .stroke();

    doc.undash();

    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("CASHIER'S STAMP", 62, y + 12);

    doc
      .fillColor(gray)
      .font("Helvetica")
      .fontSize(8)
      .text("Official receipt no. __________________", 62, y + 85)
      .text("Date __________________", 350, y + 85);

    // Footer
    doc
      .fillColor(gray)
      .font("Helvetica")
      .fontSize(8)
      .text(
        "BAUExpress - Rizal Technological University",
        50,
        760,
        {
          width: 495,
          align: "center",
        }
      );

    doc.end();
  });
}
