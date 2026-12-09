const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: 'bwego/delivery',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        resource_type: 'image',
        transformation: [
            {
                width: 1200,
                height: 1200,
                crop: 'limit',
                quality: 'auto',
                fetch_format: 'auto'
            }
        ]
    }
});

module.exports = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        const formatosPermitidos = ['image/jpeg', 'image/png', 'image/webp'];
        if (!formatosPermitidos.includes(file.mimetype)) {
            return callback(new Error('Formato de imagem não permitido.'));
        }
        callback(null, true);
    }
});
