import PDFDocument from 'pdfkit';
import { RequestModel, Invoice } from '../models';
import cloudinary from '../config/cloudinary';

function streamToCloudinary(doc: PDFKit.PDFDocument, folder: string, publicId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => {
      const buffer = Buffer.concat(chunks);
      cloudinary.uploader
        .upload_stream({ folder: `volt/${folder}`, resource_type: 'raw', public_id: publicId, format: 'pdf' }, (err, result) => {
          if (err || !result) return reject(err ?? new Error('PDF upload failed'));
          resolve(result.secure_url);
        })
        .end(buffer);
    });
    doc.on('error', reject);
  });
}

function drawHeader(doc: PDFKit.PDFDocument, title: string) {
  doc.fontSize(22).fillColor('#0EA5E9').text('⚡ Volt', { continued: true });
  doc.fontSize(10).fillColor('#666').text('  Powering Trust in Every EV', { align: 'left' });
  doc.moveDown(1.5);
  doc.fontSize(16).fillColor('#111').text(title);
  doc.moveDown();
  doc.strokeColor('#ddd').moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown();
}

/**
 * Generates a PDF invoice for a completed request, uploads it to Cloudinary,
 * and links it on the Invoice record. Safe to call multiple times (idempotent
 * via upsert on requestId).
 */
export async function generateInvoicePdf(requestId: string): Promise<string | null> {
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    console.log('[pdf] Cloudinary not configured — skipping invoice generation for', requestId);
    return null;
  }

  const request = await RequestModel.findById(requestId)
    .populate('service')
    .populate('vehicle')
    .populate('customer')
    .populate({ path: 'mechanic', populate: { path: 'user' } });
  if (!request || !(request as any).mechanic) return null;

  const req = request.toObject() as any;

  const doc = new PDFDocument({ margin: 50 });
  drawHeader(doc, 'Service Invoice');

  doc.fontSize(10).fillColor('#333');
  doc.text(`Invoice Date: ${new Date().toLocaleDateString()}`);
  doc.text(`Request ID: ${req.id}`);
  doc.moveDown();

  doc.fontSize(12).fillColor('#111').text('Customer');
  doc.fontSize(10).fillColor('#333').text(req.customer.name);
  doc.text(req.customer.phone);
  doc.moveDown();

  doc.fontSize(12).fillColor('#111').text('Mechanic');
  doc.fontSize(10).fillColor('#333').text(req.mechanic.user.name);
  doc.text(req.mechanic.garageAddress);
  doc.moveDown();

  doc.fontSize(12).fillColor('#111').text('Service Details');
  doc.fontSize(10).fillColor('#333');
  doc.text(`Vehicle: ${req.vehicle?.make ?? '—'} ${req.vehicle?.model ?? ''}`);
  doc.text(`Service: ${req.service.name}`);
  doc.text(`Budget Range: ${req.budgetRange}`);
  doc.text(`Completed: ${req.completedAt ? new Date(req.completedAt).toLocaleString() : '—'}`);
  doc.moveDown(2);

  doc.fontSize(9).fillColor('#999').text('This invoice was generated automatically by Volt.', { align: 'center' });

  doc.end();

  const url = await streamToCloudinary(doc, 'invoices', `invoice-${requestId}`);

  await Invoice.findOneAndUpdate(
    { requestId },
    { requestId, pdfUrl: url },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return url;
}

/**
 * Generates an inspection report PDF from the mechanic's findings text +
 * photo URLs already attached to the request.
 */
export async function generateInspectionReportPdf(requestId: string, findings: string): Promise<string | null> {
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    console.log('[pdf] Cloudinary not configured — skipping inspection report for', requestId);
    return null;
  }

  const request = await RequestModel.findById(requestId)
    .populate('service')
    .populate('vehicle')
    .populate('customer')
    .populate({ path: 'mechanic', populate: { path: 'user' } });
  if (!request) return null;

  const req = request.toObject() as any;

  const doc = new PDFDocument({ margin: 50 });
  drawHeader(doc, 'EV Inspection Report');

  doc.fontSize(10).fillColor('#333');
  doc.text(`Report Date: ${new Date().toLocaleDateString()}`);
  doc.text(`Vehicle: ${req.vehicle?.make ?? '—'} ${req.vehicle?.model ?? ''} (${req.vehicle?.year ?? 'N/A'})`);
  doc.text(`Inspected by: ${req.mechanic?.user?.name ?? '—'}`);
  doc.moveDown();

  doc.fontSize(12).fillColor('#111').text('Findings');
  doc.fontSize(10).fillColor('#333').text(findings, { align: 'left' });
  doc.moveDown(2);

  doc.fontSize(9).fillColor('#999').text('This report was generated automatically by Volt.', { align: 'center' });

  doc.end();

  return streamToCloudinary(doc, 'inspection-reports', `inspection-${requestId}-${Date.now()}`);
}
