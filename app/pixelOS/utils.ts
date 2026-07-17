
export const getCroppedImg = async (imageSrc: string, pixelCrop: any, rotation = 0, flip = { horizontal: false, vertical: false }): Promise<string | null> => {
    const image = await createImage(imageSrc)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    if (!ctx) {
        return null
    }

    const rotRad = getRadianAngle(rotation)

    // calculate bounding box of the rotated image
    const { width: bBoxWidth, height: bBoxHeight } = rotateSize(
        image.width,
        image.height,
        rotation
    )

    // set canvas size to match the bounding box
    canvas.width = bBoxWidth
    canvas.height = bBoxHeight

    // translate canvas context to a central location to allow rotating and flipping around the center
    ctx.translate(bBoxWidth / 2, bBoxHeight / 2)
    ctx.rotate(rotRad)
    ctx.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1)
    ctx.translate(-image.width / 2, -image.height / 2)

    // draw rotated image
    ctx.drawImage(image, 0, 0)

    // croppedAreaPixels values are bounding box relative
    // extract the cropped image using these values
    const data = ctx.getImageData(
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height
    )

    // set canvas width to final desired crop size - this will clear existing context
    canvas.width = pixelCrop.width
    canvas.height = pixelCrop.height

    // paste generated rotate image to the top left corner
    ctx.putImageData(data, 0, 0)

    // As Blob
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                // reject(new Error('Canvas is empty'))
                console.error('Canvas is empty')
                return
            }
            // blob.name = fileName
            resolve(URL.createObjectURL(blob))
        }, 'image/png')
    })
}

// Helper interface for filters
interface FilterState {
    brightness: number
    contrast: number
    saturation: number
    blur: number
    noise: number
    red: number
    green: number
    blue: number
    highlights?: number
    shadows?: number
    cornerRadius?: number
}

// Generate the final filtered image blob URL
export const downloadFilteredImage = async (
    imageSrc: string,
    filters: FilterState,
    format: 'png' | 'jpeg' | 'webp' = 'png',
    quality: number = 1
): Promise<string> => {
    const image = await createImage(imageSrc)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    if (!ctx) throw new Error('Could not get canvas context')

    canvas.width = image.width
    canvas.height = image.height

    // 0. Apply Rounded Corners (Clip)
    if (filters.cornerRadius && filters.cornerRadius > 0) {
        ctx.beginPath()
        if (ctx.roundRect) {
            ctx.roundRect(0, 0, canvas.width, canvas.height, filters.cornerRadius)
        } else {
            // @ts-ignore
            ctx.roundRect(0, 0, canvas.width, canvas.height, filters.cornerRadius)
        }
        ctx.clip()
    }

    // 1. Apply CSS-compatible filters (Brightness, Contrast, Saturation, Blur)
    // Note: CSS filters use % or simple multipliers.
    // Our state: brightness (-1 to 1), contrast (-100 to 100), saturation (-2 to 10), blur (px)
    // Canvas filter string requires matching units.

    // Mapping matches CanvasEditor.tsx logic:
    const b = 100 + (filters.brightness * 100) // %
    const c = 100 + (filters.contrast)         // %
    const s = 100 + (filters.saturation * 100) // %
    const bl = filters.blur                    // px

    ctx.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%) blur(${bl}px)`

    // Draw image with CSS filters processed
    ctx.drawImage(image, 0, 0)

    // Reset filter for subsequent operations
    ctx.filter = 'none'

    // 2. Apply RGB Offset (Tint/Temperature) via Pixel Manipulation
    // SVG Matrix was: R' = R + redOffset, G' = G + greenOffset, B' = B + blueOffset
    // Offsets in CanvasEditor were filters.red / 200 (range -0.5 to 0.5 relative to 0-1)
    // In 0-255 land, that's offset * 255.
    // Combined pixel manipulation
    const hasTint = filters.red !== 0 || filters.green !== 0 || filters.blue !== 0
    const hasLight = (filters.highlights && filters.highlights !== 0) || (filters.shadows && filters.shadows !== 0)
    const hasNoise = filters.noise > 0

    if (hasTint || hasLight || hasNoise) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const data = imageData.data

        // Convert our -100..100 range to -127..127 pixel shift approximation
        // Editor logic: val / 200 * 255.
        // Tint Offsets
        const rOff = (filters.red / 200) * 255
        const gOff = (filters.green / 200) * 255
        const bOff = (filters.blue / 200) * 255

        // Highlights/Shadows (match SVG table transfer logic)
        const sVal = (filters.shadows || 0) * 0.3
        const hVal = (filters.highlights || 0) * 0.3
        const slope = 1 + hVal - sVal
        const intercept = sVal * 255

        // Noise
        const noiseAmount = filters.noise * 255 * 0.5

        for (let i = 0; i < data.length; i += 4) {
            // Apply Tint
            if (hasTint) {
                data[i] = Math.max(0, Math.min(255, data[i] + rOff))
                data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + gOff))
                data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + bOff))
            }

            // Apply Highlights/Shadows
            if (hasLight) {
                data[i] = Math.max(0, Math.min(255, (data[i] * slope) + intercept))
                data[i + 1] = Math.max(0, Math.min(255, (data[i + 1] * slope) + intercept))
                data[i + 2] = Math.max(0, Math.min(255, (data[i + 2] * slope) + intercept))
            }

            // Apply Noise
            if (hasNoise) {
                const random = (Math.random() - 0.5) * noiseAmount
                data[i] = Math.max(0, Math.min(255, data[i] + random))
                data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + random))
                data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + random))
            }
        }
        ctx.putImageData(imageData, 0, 0)
    }



    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(URL.createObjectURL(blob))
        }, `image/${format}`, quality)
    })
}

const createImage = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
        const image = new Image()
        image.addEventListener('load', () => resolve(image))
        image.addEventListener('error', (error) => reject(error))
        image.setAttribute('crossOrigin', 'anonymous') // needed to avoid cross-origin issues on CodeSandbox
        image.src = url
    })

function getRadianAngle(degreeValue: number) {
    return (degreeValue * Math.PI) / 180
}

function rotateSize(width: number, height: number, rotation: number) {
    const rotRad = getRadianAngle(rotation)

    return {
        width:
            Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
        height:
            Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
    }
}
