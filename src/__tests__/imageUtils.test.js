const ImageUtils = require('../utils/imageUtils');

describe('ImageUtils', () => {
  describe('isValidImageExtension', () => {
    it('should return true for valid image extensions', () => {
      expect(ImageUtils.isValidImageExtension('test.jpg')).toBe(true);
      expect(ImageUtils.isValidImageExtension('test.jpeg')).toBe(true);
      expect(ImageUtils.isValidImageExtension('test.png')).toBe(true);
      expect(ImageUtils.isValidImageExtension('test.webp')).toBe(true);
      expect(ImageUtils.isValidImageExtension('test.gif')).toBe(true);
      expect(ImageUtils.isValidImageExtension('TEST.JPG')).toBe(true); // case insensitive
    });

    it('should return false for invalid extensions', () => {
      expect(ImageUtils.isValidImageExtension('test.txt')).toBe(false);
      expect(ImageUtils.isValidImageExtension('test.pdf')).toBe(false);
      expect(ImageUtils.isValidImageExtension('test.doc')).toBe(false);
      expect(ImageUtils.isValidImageExtension('test')).toBe(false);
    });
  });

  describe('generateFilename', () => {
    it('should generate unique filename without suffix', () => {
      const result = ImageUtils.generateFilename('test.jpg');
      expect(result).toMatch(/^test_\d+_[a-z0-9]+\.jpg$/);
    });

    it('should generate unique filename with suffix', () => {
      const result = ImageUtils.generateFilename('test.jpg', 'thumbnail');
      expect(result).toMatch(/^test_thumbnail_\d+_[a-z0-9]+\.jpg$/);
    });

    it('should handle filenames without extension', () => {
      const result = ImageUtils.generateFilename('test', 'small');
      expect(result).toMatch(/^test_small_\d+_[a-z0-9]+$/);
    });
  });

  describe('calculateAspectRatio', () => {
    it('should calculate correct aspect ratio', () => {
      expect(ImageUtils.calculateAspectRatio(1920, 1080)).toBeCloseTo(1.777, 2);
      expect(ImageUtils.calculateAspectRatio(1080, 1920)).toBeCloseTo(0.5625, 4);
      expect(ImageUtils.calculateAspectRatio(100, 100)).toBe(1);
    });

    it('should handle zero values', () => {
      expect(ImageUtils.calculateAspectRatio(100, 0)).toBe(Infinity);
      expect(ImageUtils.calculateAspectRatio(0, 100)).toBe(0);
    });
  });

  describe('calculateDimensions', () => {
    it('should maintain aspect ratio when scaling down', () => {
      const result = ImageUtils.calculateDimensions(1920, 1080, 500, 500);
      expect(result.width).toBe(500);
      expect(result.height).toBe(281);
    });

    it('should maintain aspect ratio when height is limiting factor', () => {
      const result = ImageUtils.calculateDimensions(1080, 1920, 500, 500);
      expect(result.width).toBe(281);
      expect(result.height).toBe(500);
    });

    it('should handle square images', () => {
      const result = ImageUtils.calculateDimensions(1000, 1000, 200, 200);
      expect(result.width).toBe(200);
      expect(result.height).toBe(200);
    });

    it('should round dimensions to whole numbers', () => {
      const result = ImageUtils.calculateDimensions(1333, 1000, 200, 200);
      expect(result.width).toBe(200);
      expect(result.height).toBe(150); // Should be rounded
    });
  });

  describe('formatFileSize', () => {
    it('should format bytes correctly', () => {
      expect(ImageUtils.formatFileSize(0)).toBe('0 Bytes');
      expect(ImageUtils.formatFileSize(1024)).toBe('1 KB');
      expect(ImageUtils.formatFileSize(1024 * 1024)).toBe('1 MB');
      expect(ImageUtils.formatFileSize(1024 * 1024 * 1024)).toBe('1 GB');
    });

    it('should handle decimal values', () => {
      expect(ImageUtils.formatFileSize(1536)).toBe('1.5 KB');
      expect(ImageUtils.formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
    });

    it('should handle large numbers', () => {
      const size = 5.75 * 1024 * 1024 * 1024;
      expect(ImageUtils.formatFileSize(size)).toBe('5.75 GB');
    });
  });

  describe('validateDimensions', () => {
    it('should return valid for dimensions within limits', () => {
      const result = ImageUtils.validateDimensions(800, 600, {
        minWidth: 100,
        maxWidth: 1000,
        minHeight: 100,
        maxHeight: 800
      });

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return errors for dimensions below minimum', () => {
      const result = ImageUtils.validateDimensions(50, 50, {
        minWidth: 100,
        minHeight: 100
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Width must be at least 100px');
      expect(result.errors).toContain('Height must be at least 100px');
    });

    it('should return errors for dimensions above maximum', () => {
      const result = ImageUtils.validateDimensions(2000, 1500, {
        maxWidth: 1000,
        maxHeight: 1000
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Width must not exceed 1000px');
      expect(result.errors).toContain('Height must not exceed 1000px');
    });

    it('should work with empty limits object', () => {
      const result = ImageUtils.validateDimensions(800, 600, {});
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should work with no limits provided', () => {
      const result = ImageUtils.validateDimensions(800, 600);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });
});