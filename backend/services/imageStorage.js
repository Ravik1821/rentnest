import mongoose from 'mongoose';
import { GridFSBucket } from 'mongodb';

let bucket = null;

export const getImageBucket = () => {
  if (!bucket) {
    const conn = mongoose.connection;
    bucket = new GridFSBucket(conn.db, { bucketName: 'property_images' });
  }
  return bucket;
};

export const uploadImageToGridFS = async (fileBuffer, filename, contentType) => {
  const bucket = getImageBucket();
  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, { contentType });
    uploadStream.end(fileBuffer);
    uploadStream.on('error', reject);
    uploadStream.on('finish', () => resolve(uploadStream.gridFSFile));
  });
};

export const deleteImageFromGridFS = async (fileId) => {
  const conn = mongoose.connection;
  const filesCollection = conn.db.collection('property_images.files');
  const chunksCollection = conn.db.collection('property_images.chunks');

  const result = await filesCollection.deleteOne({ _id: new mongoose.Types.ObjectId(fileId) });
  if (result.deletedCount > 0) {
    await chunksCollection.deleteMany({ files_id: new mongoose.Types.ObjectId(fileId) });
  }

  return;
};

export const getImageFromGridFS = async (fileId, res) => {
  const bucket = getImageBucket();
  return new Promise((resolve, reject) => {
    bucket.find({ _id: new mongoose.Types.ObjectId(fileId) }).toArray((err, files) => {
      if (err || !files.length) {
        return reject(new Error('Image not found'));
      }
      const file = files[0];
      res.set('Content-Type', file.contentType || 'application/octet-stream');
      const downloadStream = bucket.openDownloadStream(file._id);
      downloadStream.pipe(res);
      downloadStream.on('error', reject);
      downloadStream.on('end', resolve);
    });
  });
};
