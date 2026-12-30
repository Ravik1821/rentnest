import multer from 'multer';

const MAX_FILE_SIZE = 3 * 1024 * 1024;
const MAX_FILES = 13;
const MIN_FILES = 3;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and WEBP are allowed.'), false);
  }
};

export const uploadPropertyImages = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES
  }
}).array('files', MAX_FILES);

export const validateImageUpload = (req, res, next) => {
  if (!req.files || req.files.length < MIN_FILES) {
    return res.status(400).json({ message: `At least ${MIN_FILES} images are required.` });
  }

  for (const file of req.files) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return res.status(400).json({ message: `Invalid file type: ${file.originalname}. Only JPEG, PNG, and WEBP are allowed.` });
    }
    if (file.size > MAX_FILE_SIZE) {
      return res.status(400).json({ message: `File ${file.originalname} exceeds maximum size of ${MAX_FILE_SIZE / 1024 / 1024}MB.` });
    }
  }

  next();
};

export const validateImageUpdate = (req, res, next) => {
  if (!req.files || req.files.length === 0) {
    return next();
  }

  for (const file of req.files) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return res.status(400).json({ message: `Invalid file type: ${file.originalname}. Only JPEG, PNG, and WEBP are allowed.` });
    }
    if (file.size > MAX_FILE_SIZE) {
      return res.status(400).json({ message: `File ${file.originalname} exceeds maximum size of ${MAX_FILE_SIZE / 1024 / 1024}MB.` });
    }
  }

  next();
};
