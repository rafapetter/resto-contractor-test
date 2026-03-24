const express = require('express');
const router = express.Router();
const imageService = require('../services/imageService');
const uploadMiddleware = require('../middleware/upload');

/**
 * Upload single product image
 * POST /api/images/upload
 */
router.post('/upload', uploadMiddleware.single, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please select an image file to upload'
      });
    }

    const result = await imageService.uploadImage(
      req.file.path,
      req.file.originalname
    );

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Upload failed',
      message: error.message
    });
  }
});

/**
 * Upload multiple product images
 * POST /api/images/upload-multiple
 */
router.post('/upload-multiple', uploadMiddleware.multiple, async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        error: 'No files uploaded',
        message: 'Please select image files to upload'
      });
    }

    const uploadPromises = req.files.map(file =>
      imageService.uploadImage(file.path, file.originalname)
    );

    const results = await Promise.all(uploadPromises);

    res.status(201).json({
      success: true,
      message: `${results.length} images uploaded successfully`,
      data: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Upload failed',
      message: error.message
    });
  }
});

/**
 * Get all uploaded images metadata
 * GET /api/images
 */
router.get('/', async (req, res) => {
  try {
    const images = await imageService.getImageMetadata();
    res.json({
      success: true,
      count: images.length,
      data: images
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch images',
      message: error.message
    });
  }
});

/**
 * Get specific image metadata by ID
 * GET /api/images/:imageId
 */
router.get('/:imageId', async (req, res) => {
  try {
    const images = await imageService.getImageMetadata();
    const image = images.find(img => img.imageId === req.params.imageId);

    if (!image) {
      return res.status(404).json({
        success: false,
        error: 'Image not found',
        message: 'No image found with the provided ID'
      });
    }

    res.json({
      success: true,
      data: image
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch image',
      message: error.message
    });
  }
});

/**
 * Health check endpoint
 * GET /api/images/health
 */
router.get('/health/check', (req, res) => {
  res.json({
    success: true,
    service: 'Image Upload Pipeline',
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;