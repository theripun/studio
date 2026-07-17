"use client"

import React, { useState, useRef } from "react"
import ReactCrop, { type Crop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'

const CanvasEditor = ({
    imageUrl,
    width,
    height,
    filters,
    transform = { x: 0, y: 0, scale: 1, rotate: 0, flipH: false, flipV: false },
    onTransformChange,
    isCropping = false,
    crop,
    onCropChange,
    cropAspect,
    showGrid = false,
    zoom = 1
}: {
    imageUrl: string,
    width: number,
    height: number,
    filters: any,
    transform?: { x: number, y: number, scale: number, rotate: number, flipH: boolean, flipV: boolean },
    onTransformChange?: (newTransform: any) => void,
    isCropping?: boolean,
    crop?: Crop,
    onCropChange?: (crop: Crop) => void,
    cropAspect?: number,
    showGrid?: boolean,
    zoom?: number
}) => {
    // 1. Generate CSS Filter String
    const brightness = 100 + (filters.brightness * 100)
    const contrast = 100 + (filters.contrast)
    const saturate = 100 + (filters.saturation * 100)
    const blur = filters.blur

    // Hue Rotate
    const hueRotate = 0



    // 2. SVG Filter for Tint/Temp AND Highlights/Shadows
    // We use a unique ID to avoid conflicts if multiple editors were present, though simple ID works here.
    const colorFilterId = "pixelOS-color-filter"
    const rOffset = filters.red / 200 // Normalizing -100..100 to -0.5..0.5 range
    const gOffset = filters.green / 200
    const bOffset = filters.blue / 200

    // Highlights / Shadows Simulation
    // Shadows (-1 to 1) -> lifts/depresses black point. range +/- 0.3
    // Highlights (-1 to 1) -> lifts/depresses white point. range +/- 0.3
    const sOff = (filters.shadows || 0) * 0.3
    const hOff = (filters.highlights || 0) * 0.3
    // tableValues="min max" -> linearly maps 0..1 input to min..max output.
    // Shadows affects min (0). Highlights affects max (1).
    const tableValues = `${sOff} ${1 + hOff}`

    const filterString = `
        brightness(${brightness}%)
        contrast(${contrast}%)
        saturate(${saturate}%)
        blur(${blur}px)
        hue-rotate(${hueRotate}deg)
        url(#${colorFilterId})
    `

    // 3. Interaction Logic (Zoom only via wheel, no panning)
    // "keep it fixed" -> Disable drag/pan

    const handleWheel = (e: React.WheelEvent) => {
        if (isCropping || !onTransformChange) return

        const scaleFactor = 0.001
        const newScale = Math.max(0.1, Math.min(10, transform.scale - e.deltaY * scaleFactor))

        onTransformChange({
            ...transform,
            scale: newScale
        })
    }

    // Combine transforms
    // We apply this to a WRAPPER div. 
    // This allows the Image + The Crop Overlay to rotate/scale together.
    const transformString = `
        rotate(${transform.rotate}deg)
        scale(${transform.scale}) 
        scaleX(${transform.flipH ? -1 : 1})
        scaleY(${transform.flipV ? -1 : 1})
    `

    const ImageElement = (
        <img
            src={imageUrl}
            alt="Canvas Content"
            draggable={false}
            className={`select-none ${isCropping ? '' : 'pointer-events-none'}`}
            style={{
                width: '100%',
                height: '100%',
                display: 'block',
                objectFit: 'contain',
                borderRadius: `${(filters.cornerRadius || 0) * (zoom / 100)}px`, // WYSIWYG: Scale radius with zoom
                // Using 'contain' ensures we don't stretch if aspect ratio forces slightly off pixels, 
                // but usually with correct width/height calculated it fits perfectly.
                filter: isCropping ? undefined : filterString,
            }}
        />
    )

    return (
        <div
            className={`relative w-full h-full bg-transparent flex items-center justify-center`}
            onWheel={handleWheel}
        >
            {/* SVG Filter Definition (Hidden) ... */}
            <svg style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}>
                <defs>
                    <filter id={colorFilterId}>
                        <feColorMatrix
                            type="matrix"
                            values={`
                                1 0 0 0 ${rOffset}
                                0 1 0 0 ${gOffset}
                                0 0 1 0 ${bOffset}
                                0 0 0 1 0
                            `}
                            result="tinted"
                        />
                        <feComponentTransfer in="tinted">
                            <feFuncR type="table" tableValues={tableValues} />
                            <feFuncG type="table" tableValues={tableValues} />
                            <feFuncB type="table" tableValues={tableValues} />
                        </feComponentTransfer>
                    </filter>
                </defs>
            </svg>

            {/* Transform Wrapper: Applies Rotate/Scale/Flip to the content */}
            <div
                style={{
                    transform: transformString,
                    willChange: 'transform',
                    transition: isCropping ? 'none' : 'transform 0.1s ease-out',
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}
            >
                {isCropping ? (
                    <ReactCrop
                        crop={crop}
                        onChange={c => onCropChange && onCropChange(c)}
                        aspect={cropAspect}
                        className="w-full h-full"
                    >
                        {ImageElement}
                    </ReactCrop>
                ) : (
                    ImageElement
                )}
            </div>

            {/* Noise Overlay - Kept separate for now as user prioritized Color/Tint fix */}
            {!isCropping && filters.noise > 0 && (
                <div
                    className="absolute inset-0 pointer-events-none z-10"
                    style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='${filters.noise}'/%3E%3C/svg%3E")`,
                        opacity: filters.noise,
                        mixBlendMode: 'overlay'
                    }}
                />
            )}

        </div>
    )
}

export default CanvasEditor
