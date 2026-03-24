const fs = require('fs');
const path = require('path');
const imageService = require('../services/imageService');
const config = require('../config/config');

// Mock AWS SDK
jest.mock('aws-sdk');
const AWS = require('aws-sdk');

// Mock sharp
jest.mock('sharp');
const sharp = require('sharp');

// Mock fs operations
jest.mock('fs');

describe('ImageService', () => {
  let mockS3Instance;
  let mockSharpInstance;

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock S3 instance
    mockS3Instance = {
      upload: jest.fn().mockReturnValue({
        promise: jest.fn().mockResolvedValue({
          Location: 'https://test-bucket.s3.amazonaws.com/test-key'
        })
      })
    };
    AWS.S3.mockImplementation(() => mockS3Instance);

    // Mock sharp instance
    mockSharpInstance = {
      metadata: jest.fn().mockResolvedValue({
        width: 1000,
        height: 800,
        format: 'jpeg',
        size: 150000
      }),
      resize: jest.fn().mockReturnThis(),
      jpeg: jest.fn().mockReturnThis(),
      toFile: jest.fn().mockResolvedValue()
    };
    sharp.mockImplementation(() => mockSharpInstance);

    // Mock fs operations
    fs.existsSync.mockReturnValue(true);
    fs.readFileSync.mockReturnValue(JSON.stringify([]));
    fs.writeFileSync.mockImplementation(() => {});
    fs.renameSync.mockImplementation(() => {});
    fs.unlinkSync.mockImplementation(() => {});
  });

  describe('processImage', () => {
    it('should process image and create multiple sizes', async () => {
      const result = await imageService.processImage('/test/path.jpg', 'test-image.jpg');

      expect(result).toHaveProperty('imageId');
      expect(result).toHaveProperty('originalName', 'test-image.jpg');
      expect(result).toHaveProperty('sizes');
      expect(result.sizes).toHaveProperty('thumbnail');
      expect(result.sizes).toHaveProperty('medium');
      expect(result.sizes).toHaveProperty('large');
      expect(result.sizes).toHaveProperty('original');

      // Verify sharp was called for each size
      expect(sharp).toHaveBeenCalledWith('/test/path.jpg');
      expect(mockSharpInstance.resize).toHaveBeenCalledTimes(3); // thumbnail, medium, large
    });

    it('should handle image processing errors', async () => {
      mockSharpInstance.metadata.mockRejectedValue(new Error('Invalid image'));

      await expect(imageService.processImage('/invalid/path.jpg', 'invalid.jpg'))
        .rejects.toThrow('Image processing failed: Invalid image');
    });
  });

  describe('uploadToCDN', () => {
    const mockProcessedImages = {
      imageId: 'test-id',
      uploadedAt: '2023-01-01T00:00:00.000Z',
      metadata: { width: 1000, height: 800, format: 'jpeg', size: 150000 },
      sizes: {
        thumbnail: { path: '/test/thumb.jpg', filename: 'test-id_thumbnail.jpg' },
        original: { path: '/test/orig.jpg', filename: 'test-id_original.jpg' }
      }
    };

    it('should upload images to S3 in production', async () => {
      const originalEnv = config.isDevelopment;
      config.isDevelopment = false;

      fs.readFileSync.mockReturnValue(Buffer.from('fake-image-data'));

      const result = await imageService.uploadToCDN(mockProcessedImages);

      expect(result).toHaveProperty('imageId', 'test-id');
      expect(result).toHaveProperty('cdnUrls');
      expect(result.cdnUrls).toHaveProperty('thumbnail');
      expect(result.cdnUrls).toHaveProperty('original');

      expect(mockS3Instance.upload).toHaveBeenCalledTimes(2);

      config.isDevelopment = originalEnv;
    });

    it('should simulate CDN upload in development', async () => {
      const originalEnv = config.isDevelopment;
      config.isDevelopment = true;

      const result = await imageService.uploadToCDN(mockProcessedImages);

      expect(result.cdnUrls.thumbnail).toContain('s3.amazonaws.com');
      expect(mockS3Instance.upload).not.toHaveBeenCalled();

      config.isDevelopment = originalEnv;
    });

    it('should handle S3 upload errors', async () => {
      const originalEnv = config.isDevelopment;
      config.isDevelopment = false;

      mockS3Instance.upload.mockReturnValue({
        promise: jest.fn().mockRejectedValue(new Error('S3 error'))
      });

      await expect(imageService.uploadToCDN(mockProcessedImages))
        .rejects.toThrow('CDN upload failed: S3 error');

      config.isDevelopment = originalEnv;
    });
  });

  describe('cleanupLocalFiles', () => {
    it('should delete local files after successful upload', async () => {
      const mockProcessedImages = {
        sizes: {
          thumbnail: { path: '/test/thumb.jpg' },
          original: { path: '/test/orig.jpg' }
        }
      };

      await imageService.cleanupLocalFiles(mockProcessedImages);

      expect(fs.existsSync).toHaveBeenCalledTimes(2);
      expect(fs.unlinkSync).toHaveBeenCalledTimes(2);
      expect(fs.unlinkSync).toHaveBeenCalledWith('/test/thumb.jpg');
      expect(fs.unlinkSync).toHaveBeenCalledWith('/test/orig.jpg');
    });

    it('should handle cleanup errors gracefully', async () => {
      const mockProcessedImages = {
        sizes: {
          thumbnail: { path: '/test/thumb.jpg' }
        }
      };

      fs.unlinkSync.mockImplementation(() => {
        throw new Error('Delete failed');
      });

      // Should not throw error
      await expect(imageService.cleanupLocalFiles(mockProcessedImages))
        .resolves.toBeUndefined();
    });
  });

  describe('uploadImage', () => {
    it('should complete full upload pipeline', async () => {
      const originalEnv = config.isDevelopment;
      config.isDevelopment = true; // Keep files in dev mode

      // Mock all the methods
      const mockProcessedImages = {
        imageId: 'test-id',
        uploadedAt: '2023-01-01T00:00:00.000Z',
        metadata: { width: 1000, height: 800 },
        sizes: { thumbnail: { path: '/test/thumb.jpg', filename: 'test_thumb.jpg' } }
      };

      imageService.processImage = jest.fn().mockResolvedValue(mockProcessedImages);
      imageService.uploadToCDN = jest.fn().mockResolvedValue({
        imageId: 'test-id',
        cdnUrls: { thumbnail: 'https://cdn.example.com/thumb.jpg' }
      });
      imageService.cleanupLocalFiles = jest.fn().mockResolvedValue();
      imageService.saveImageMetadata = jest.fn().mockResolvedValue();

      const result = await imageService.uploadImage('/test/upload.jpg', 'test.jpg');

      expect(imageService.processImage).toHaveBeenCalledWith('/test/upload.jpg', 'test.jpg');
      expect(imageService.uploadToCDN).toHaveBeenCalledWith(mockProcessedImages);
      expect(imageService.saveImageMetadata).toHaveBeenCalled();

      config.isDevelopment = originalEnv;
    });
  });

  describe('getImageMetadata', () => {
    it('should return empty array when no metadata file exists', async () => {
      fs.existsSync.mockReturnValue(false);

      const result = await imageService.getImageMetadata();
      expect(result).toEqual([]);
    });

    it('should return parsed metadata when file exists', async () => {
      const testMetadata = [{ imageId: 'test-1' }, { imageId: 'test-2' }];
      fs.existsSync.mockReturnValue(true);
      fs.readFileSync.mockReturnValue(JSON.stringify(testMetadata));

      const result = await imageService.getImageMetadata();
      expect(result).toEqual(testMetadata);
    });

    it('should return empty array on parse error', async () => {
      fs.existsSync.mockReturnValue(true);
      fs.readFileSync.mockReturnValue('invalid json');

      const result = await imageService.getImageMetadata();
      expect(result).toEqual([]);
    });
  });

  describe('getMimeType', () => {
    it('should return correct MIME types for image extensions', () => {
      expect(imageService.getMimeType('test.jpg')).toBe('image/jpeg');
      expect(imageService.getMimeType('test.jpeg')).toBe('image/jpeg');
      expect(imageService.getMimeType('test.png')).toBe('image/png');
      expect(imageService.getMimeType('test.webp')).toBe('image/webp');
      expect(imageService.getMimeType('test.gif')).toBe('image/gif');
      expect(imageService.getMimeType('test.unknown')).toBe('application/octet-stream');
    });
  });
});