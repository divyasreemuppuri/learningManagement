const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp'];

const ALLOWED_RESOURCE_MIME = [
  'application/pdf',
  'text/plain',
  'image/jpeg',
  'image/png',
  'image/webp',
];
const ALLOWED_RESOURCE_EXT = ['.pdf', '.txt', '.jpg', '.jpeg', '.png', '.webp'];

const BLOCKED_EXTENSIONS = [
  '.exe', '.sh', '.bat', '.cmd', '.msi', '.js', '.mjs', '.cjs',
  '.php', '.py', '.ps1', '.vbs', '.dll', '.com', '.scr', '.html', '.htm',
];

const ensureUploadDir = (subfolder) => {
  const dir = path.join(__dirname, '..', 'uploads', subfolder);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
};

const createDiskStorage = (subfolder) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, ensureUploadDir(subfolder));
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });

const createFileFilter = (allowedMimes, allowedExts, errorLabel) => (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (BLOCKED_EXTENSIONS.includes(ext)) {
    return cb(new ApiError(400, 'Executable or script files are not permitted'), false);
  }
  if (!allowedMimes.includes(file.mimetype) || !allowedExts.includes(ext)) {
    return cb(new ApiError(400, `Invalid file type. Allowed ${errorLabel}: ${allowedExts.join(', ')}`), false);
  }
  cb(null, true);
};

const uploadProfileImage = multer({
  storage: createDiskStorage('profiles'),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: createFileFilter(ALLOWED_IMAGE_MIME, ALLOWED_IMAGE_EXT, 'images'),
});

const uploadCourseThumbnail = multer({
  storage: createDiskStorage('thumbnails'),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: createFileFilter(ALLOWED_IMAGE_MIME, ALLOWED_IMAGE_EXT, 'images'),
});

const uploadCategoryImage = multer({
  storage: createDiskStorage('categories'),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: createFileFilter(ALLOWED_IMAGE_MIME, ALLOWED_IMAGE_EXT, 'images'),
});

const uploadLessonResource = multer({
  storage: createDiskStorage('resources'),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: createFileFilter(ALLOWED_RESOURCE_MIME, ALLOWED_RESOURCE_EXT, 'resources'),
});

/**
 * Returns a clean relative URL path for an uploaded file.
 */
const getUploadedFileUrl = (file, subfolder) => {
  if (!file) return null;
  return `/uploads/${subfolder}/${file.filename}`;
};

module.exports = {
  uploadProfileImage,
  uploadCourseThumbnail,
  uploadCategoryImage,
  uploadLessonResource,
  getUploadedFileUrl,
};
