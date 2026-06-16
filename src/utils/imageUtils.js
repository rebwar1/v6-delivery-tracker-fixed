/**
 * Image helpers for the receipt scanner.
 *
 * Photos straight from an iPhone camera can be several megabytes —
 * far more detail than a vision model needs to read a receipt, and
 * needlessly expensive/slow to upload. This resizes the image down to
 * a reasonable max dimension and re-encodes it as JPEG before sending
 * it anywhere.
 */

/**
 * Reads an image File, downsizes it to fit within `maxDimension` on
 * its longest side, and returns it as a base64 JPEG (without the
 * `data:image/jpeg;base64,` prefix) plus its media type.
 *
 * @param {File} file
 * @param {number} [maxDimension] - max width/height in pixels
 * @returns {Promise<{ base64: string, mediaType: string }>}
 */
export function resizeImageFile(file, maxDimension = 1280) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the photo.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not load the photo.'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height / width) * maxDimension)
            width = maxDimension
          } else {
            width = Math.round((width / height) * maxDimension)
            height = maxDimension
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
        const base64 = dataUrl.split(',')[1]
        resolve({ base64, mediaType: 'image/jpeg', dataUrl })
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}
