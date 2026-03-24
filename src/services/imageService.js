const sharp = require('sharp');
const AWS = require('aws-sdk');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/config');

// Initialize AWS S3
const s3 = new AWS.S3({
  region: config.aws.region,
  accessKeyId: config.aws.accessKeyId,
  secretAccessKey: config.aws.secretAccessKey
});

class ImageService {
  /**
   * Process uploaded image - resize to multiple sizes
   * @param {string} imagePath - Path to the uploaded image
   * @param {string} originalName - Original filename
   * @returns {Object} - Processing results
   */
  async processImage(imagePath, originalName) {
    try {
      const imageId = uuidv4();
      const ext = path.extname(originalName);
      const baseName = path.basename(originalName, ext);

      const results = {
        imageId,
        originalName,
        sizes: {},
        uploadedAt: new Date().toISOString()
      };

      // Get image metadata
      const metadata = await sharp(imagePath).metadata();
      results.metadata = {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size
      };

      // Process each size variant
      for (const [sizeName, dimensions] of Object.entries(config.resize.sizes)) {
        const outputPath = path.join(
          config.upload.localPath,
          `${imageId}_${sizeName}${ext}`
        );

        await sharp(imagePath)
          .resize(dimensions.width, dimensions.height, {
            fit: 'cover',
            position: 'centre'
          })
          .jpeg({ quality: config.resize.quality })
          .toFile(outputPath);

        results.sizes[sizeName] = {
          path: outputPath,
          width: dimensions.width,
          height: dimensions.height,
          filename: `${imageId}_${sizeName}${ext}`
        };
      }

      // Keep original with unique name
      const originalPath = path.join(config.upload.localPath, `${imageId}_original${ext}`);
      fs.renameSync(imagePath, originalPath);
      results.sizes.original = {
        path: originalPath,
        width: metadata.width,
        height: metadata.height,
        filename: `${imageId}_original${ext}`
      };

      return results;
    } catch (error) {
      throw new Error(`Image processing failed: ${error.message}`);
    }
  }

  /**
   * Upload processed images to CDN (AWS S3)
   * @param {Object} processedImages - Results from processImage
   * @returns {Object} - CDN URLs for each size
   */
  async uploadToCDN(processedImages) {
    try {
      const cdnUrls = {};
      const productId = processedImages.imageId;

      for (const [sizeName, sizeInfo] of Object.entries(processedImages.sizes)) {
        const fileContent = fs.readFileSync(sizeInfo.path);
        const key = `products/${productId}/${sizeName}/${sizeInfo.filename}`;

        const uploadParams = {
          Bucket: config.aws.bucketName,
          Key: key,
          Body: fileContent,
          ContentType: this.getMimeType(sizeInfo.filename),
          ACL: 'public-read'
        };

        if (config.isDevelopment) {
          // In development, simulate CDN upload
          cdnUrls[sizeName] = `https://${config.aws.bucketName}.s3.amazonaws.com/${key}`;
        } else {
          // Actual upload to S3
          const result = await s3.upload(uploadParams).promise();
          cdnUrls[sizeName] = result.Location;
        }
      }

      return {
        imageId: processedImages.imageId,
        cdnUrls,
        metadata: processedImages.metadata,
        uploadedAt: processedImages.uploadedAt
      };
    } catch (error) {
      throw new Error(`CDN upload failed: ${error.message}`);
    }
  }

  /**
   * Clean up local files after successful upload
   * @param {Object} processedImages - Results from processImage
   */
  async cleanupLocalFiles(processedImages) {
    try {
      for (const sizeInfo of Object.values(processedImages.sizes)) {
        if (fs.existsSync(sizeInfo.path)) {
          fs.unlinkSync(sizeInfo.path);
        }
      }
    } catch (error) {
      console.warn(`Cleanup warning: ${error.message}`);
    }
  }

  /**
   * Complete image upload pipeline
   * @param {string} imagePath - Path to uploaded image
   * @param {string} originalName - Original filename
   * @param {boolean} keepLocal - Whether to keep local files
   * @returns {Object} - Complete upload results
   */
  async uploadImage(imagePath, originalName, keepLocal = false) {
    try {
      // Step 1: Process image (resize to multiple sizes)
      const processedImages = await this.processImage(imagePath, originalName);

      // Step 2: Upload to CDN
      const cdnResult = await this.uploadToCDN(processedImages);

      // Step 3: Clean up local files (optional)
      if (!keepLocal && !config.isDevelopment) {
        await this.cleanupLocalFiles(processedImages);
      }

      // Step 4: Save metadata (in a real app, this would go to a database)
      await this.saveImageMetadata(cdnResult);

      return cdnResult;
    } catch (error) {
      throw new Error(`Image upload pipeline failed: ${error.message}`);
    }
  }

  /**
   * Save image metadata to storage (simulated with JSON file)
   * @param {Object} imageData - Image metadata to save
   */
  async saveImageMetadata(imageData) {
    try {
      const metadataFile = path.join(config.upload.localPath, 'image-metadata.json');

      let metadata = [];
      if (fs.existsSync(metadataFile)) {
        const existing = fs.readFileSync(metadataFile, 'utf8');
        metadata = JSON.parse(existing);
      }

      metadata.push(imageData);
      fs.writeFileSync(metadataFile, JSON.stringify(metadata, null, 2));
    } catch (error) {
      console.warn(`Metadata save warning: ${error.message}`);
    }
  }

  /**
   * Get all uploaded images metadata
   * @returns {Array} - Array of image metadata
   */
  async getImageMetadata() {
    try {
      const metadataFile = path.join(config.upload.localPath, 'image-metadata.json');

      if (!fs.existsSync(metadataFile)) {
        return [];
      }

      const data = fs.readFileSync(metadataFile, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      return [];
    }
  }

  /**
   * Get MIME type from filename
   * @param {string} filename - Filename
   * @returns {string} - MIME type
   */
  getMimeType(filename) {
    const ext = path.extname(filename).toLowerCase();
    const mimeTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.gif': 'image/gif'
    };
    return mimeTypes[ext] || 'application/octet-stream';
  }
}

module.exports = new ImageService();