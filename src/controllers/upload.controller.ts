import { Request, Response } from 'express';
import multer from 'multer';
import cloudinary from '../config/cloudinary';
import { AppError } from '../middleware/errorHandler';

// Files land in memory only long enough to stream to Cloudinary — never written to disk.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'application/pdf'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new AppError(`Unsupported file type: ${file.mimetype}`, 400));
    }
    cb(null, true);
  },
});

type UploadFolder = 'profile-pictures' | 'request-media' | 'mechanic-documents' | 'vehicle-photos';

function streamUpload(buffer: Buffer, folder: UploadFolder, resourceType: 'image' | 'video' | 'raw' | 'auto'): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `volt/${folder}`, resource_type: resourceType },
      (error, result) => {
        if (error || !result) return reject(error ?? new Error('Upload failed'));
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

/**
 * POST /api/uploads/:folder  (multipart/form-data, field name: "file")
 * Returns a Cloudinary URL the client then attaches to a request/profile/document field.
 */
export async function uploadFile(req: Request, res: Response) {
  const folder = req.params.folder as UploadFolder;
  const validFolders: UploadFolder[] = ['profile-pictures', 'request-media', 'mechanic-documents', 'vehicle-photos'];
  if (!validFolders.includes(folder)) throw new AppError('Invalid upload folder', 400);

  if (!req.file) throw new AppError('No file provided', 400);
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw new AppError('Media storage is not configured on this server yet', 503);
  }

  const resourceType = req.file.mimetype.startsWith('video')
    ? 'video'
    : req.file.mimetype === 'application/pdf'
      ? 'raw'
      : 'image';

  const result = await streamUpload(req.file.buffer, folder, resourceType);
  res.status(201).json(result);
}
