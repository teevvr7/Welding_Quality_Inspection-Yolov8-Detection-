from typing import Tuple
from fastapi import UploadFile
from backend.app.core.config import settings
from backend.app.core.exceptions import InvalidImageException, ImageTooLargeException

# Magic byte signatures for secure image type detection
ALLOWED_MAGIC_BYTES = {
    b"\xff\xd8\xff": "image/jpeg",
    b"\x89PNG\r\n\x1a\n": "image/png",
    b"RIFF": "image/webp",
    b"BM": "image/bmp",
}

async def validate_image_upload(file: UploadFile) -> bytes:
    """
    Validates uploaded image file:
    - Checks file presence
    - Validates file size against MAX_UPLOAD_SIZE_MB
    - Validates magic bytes rather than trusting content-type header alone
    """
    if not file or not file.filename:
        raise InvalidImageException("No image file provided in upload request.")

    # Read bytes
    content = await file.read()
    if len(content) == 0:
        raise InvalidImageException("Uploaded file is completely empty (0 bytes).")

    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise ImageTooLargeException(settings.max_upload_size_mb)

    # Magic bytes verification
    is_valid_format = False
    for magic, mime in ALLOWED_MAGIC_BYTES.items():
        if content.startswith(magic):
            is_valid_format = True
            break
        # WEBP check: starts with RIFF and has WEBP at byte 8
        if content.startswith(b"RIFF") and len(content) > 12 and content[8:12] == b"WEBP":
            is_valid_format = True
            break

    if not is_valid_format:
        # Fallback check for extension
        valid_extensions = (".jpg", ".jpeg", ".png", ".webp", ".bmp")
        if not file.filename.lower().endswith(valid_extensions):
            raise InvalidImageException(
                f"Unsupported file format '{file.filename}'. Supported formats: JPEG, PNG, WebP, BMP."
            )

    return content
