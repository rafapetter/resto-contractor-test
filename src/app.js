const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
const config = require('./config/config');
const imageRoutes = require('./routes/images');
const uploadMiddleware = require('./middleware/upload');

const app = express();

// Security middleware
app.use(helmet());

// CORS middleware
app.use(cors({
  origin: config.isDevelopment ? '*' : ['https://yourdomain.com'],
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Ensure upload directory exists
if (!fs.existsSync(config.upload.localPath)) {
  fs.mkdirSync(config.upload.localPath, { recursive: true });
}

// Routes
app.use('/api/images', imageRoutes);

// Static file serving for development (serve uploaded images)
if (config.isDevelopment) {
  app.use('/uploads', express.static(config.upload.localPath));
}

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'Resto Image Upload Pipeline',
    version: '1.0.0',
    description: 'Image upload, resize, and CDN pipeline for product images',
    endpoints: {
      'POST /api/images/upload': 'Upload single image',
      'POST /api/images/upload-multiple': 'Upload multiple images',
      'GET /api/images': 'Get all images',
      'GET /api/images/:imageId': 'Get specific image',
      'GET /api/images/health/check': 'Health check'
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested resource was not found',
    path: req.originalUrl
  });
});

// Upload error handler
app.use(uploadMiddleware.handleUploadError);

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);

  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: config.isDevelopment ? err.message : 'Something went wrong',
    ...(config.isDevelopment && { stack: err.stack })
  });
});

// Start server
const PORT = config.port;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Resto Image Upload Pipeline running on port ${PORT}`);
    console.log(`📁 Upload directory: ${config.upload.localPath}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📸 Supported formats: ${config.upload.allowedMimeTypes.join(', ')}`);
    console.log(`📏 Max file size: ${config.upload.maxFileSize / (1024 * 1024)}MB`);
  });
}

module.exports = app;