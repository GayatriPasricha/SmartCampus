const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOADS_ROOT = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '..', 'uploads');
const submissionsDir = path.join(UPLOADS_ROOT, 'submissions');
const resourcesDir = path.join(UPLOADS_ROOT, 'resources');
if (!fs.existsSync(submissionsDir)) {
  fs.mkdirSync(submissionsDir, { recursive: true });
}
if (!fs.existsSync(resourcesDir)) {
  fs.mkdirSync(resourcesDir, { recursive: true });
}

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.zip', '.txt', '.png', '.jpg', '.jpeg', '.ppt', '.pptx'];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, submissionsDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniquePrefix = `${req.user?._id || 'anon'}_${Date.now()}`;
    cb(null, `${uniquePrefix}_${safeName}`);
  },
});

const resourceStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, resourcesDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    const err = new Error(`Unsupported file type "${ext}". Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
};

const maxFileSizeMb = parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 5;

const uploadSubmission = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxFileSizeMb * 1024 * 1024,
  },
});

const uploadResource = multer({
  storage: resourceStorage,
  fileFilter,
  limits: {
    fileSize: maxFileSizeMb * 1024 * 1024,
  },
});

module.exports = {
  uploadSubmission,
  uploadResource,
  ALLOWED_EXTENSIONS,
  maxFileSizeMb,
};
