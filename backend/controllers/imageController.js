import mongoose from 'mongoose';
import { getImageBucket } from '../services/imageStorage.js';

export const serveImage = async (req, res) => {
  try {
    const { imageId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(imageId)) {
      return res.status(404).json({ message: 'Image not found.' });
    }

    const bucket = getImageBucket();
    const files = await bucket.find({ _id: new mongoose.Types.ObjectId(imageId) }).toArray();

    if (!files || files.length === 0) {
      return res.status(404).json({ message: 'Image not found.' });
    }

    const file = files[0];
    res.set('Content-Type', file.contentType || 'application/octet-stream');

    const downloadStream = bucket.openDownloadStream(file._id);
    downloadStream.pipe(res);

    downloadStream.on('error', () => {
      res.status(404).json({ message: 'Image not found.' });
    });
  } catch (error) {
    console.error('Serve Image Error:', error);
    res.status(404).json({ message: 'Image not found.' });
  }
};
