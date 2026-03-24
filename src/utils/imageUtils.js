const path = require('path');

/**
 * Utility functions for image processing
 */
class ImageUtils {
  /**
   * Validate file extension
   * @param {string} filename - Filename to validate
   * @returns {boolean} - True if valid image extension
   */
  static isValidImageExtension(filename) {
    const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const ext = path.extname(filename).toLowerCase();
    return validExtensions.includes(ext);
  }

  /**
   * Generate unique filename
   * @param {string} originalName - Original filename
   * @param {string} suffix - Suffix to add (e.g., 'thumbnail', 'medium')
   * @returns {string} - Unique filename
   */
  static generateFilename(originalName, suffix = '') {
    const ext = path.extname(originalName);
    const baseName = path.basename(originalName, ext);
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(7);

    if (suffix) {
      return `${baseName}_${suffix}_${timestamp}_${random}${ext}`;
    }
    return `${baseName}_${timestamp}_${random}${ext}`;
  }

  /**
   * Calculate aspect ratio
   * @param {number} width - Image width
   * @param {number} height - Image height
   * @returns {number} - Aspect ratio
   */
  static calculateAspectRatio(width, height) {
    return width / height;
  }

  /**
   * Calculate dimensions maintaining aspect ratio
   * @param {number} originalWidth - Original width
   * @param {number} originalHeight - Original height
   * @param {number} maxWidth - Maximum width
   * @param {number} maxHeight - Maximum height
   * @returns {Object} - New dimensions {width, height}
   */
  static calculateDimensions(originalWidth, originalHeight, maxWidth, maxHeight) {
    const aspectRatio = this.calculateAspectRatio(originalWidth, originalHeight);

    let newWidth = maxWidth;
    let newHeight = maxWidth / aspectRatio;

    if (newHeight > maxHeight) {
      newHeight = maxHeight;
      newWidth = maxHeight * aspectRatio;
    }

    return {
      width: Math.round(newWidth),
      height: Math.round(newHeight)
    };
  }

  /**
   * Format file size for display
   * @param {number} bytes - Size in bytes
   * @returns {string} - Formatted size string
   */
  static formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Validate image dimensions
   * @param {number} width - Image width
   * @param {number} height - Image height
   * @param {Object} limits - Dimension limits {minWidth, maxWidth, minHeight, maxHeight}
   * @returns {Object} - Validation result {valid, errors}
   */
  static validateDimensions(width, height, limits = {}) {
    const errors = [];

    if (limits.minWidth && width < limits.minWidth) {
      errors.push(`Width must be at least ${limits.minWidth}px`);
    }

    if (limits.maxWidth && width > limits.maxWidth) {
      errors.push(`Width must not exceed ${limits.maxWidth}px`);
    }

    if (limits.minHeight && height < limits.minHeight) {
      errors.push(`Height must be at least ${limits.minHeight}px`);
    }

    if (limits.maxHeight && height > limits.maxHeight) {
      errors.push(`Height must not exceed ${limits.maxHeight}px`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = ImageUtils;