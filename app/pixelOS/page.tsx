"use client"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    MousePointer2,
    Eraser,
    Wand2,
    ImageDown,
    Undo2,
    Redo2,
    Download,
    ZoomIn,
    ZoomOut,
    Type,
    Image as ImageIcon,
    Pencil,
    Crop as CropIcon,
    RotateCw,
    FlipHorizontal,
    FlipVertical,
    Lock,
    User,
    Scan,
    Mountain,
    RotateCcw,
    Sparkles,
    Trash2,
    ChevronDown,
    Zap,
    LayoutTemplate,
    Check,
    ScanFace,
    Monitor,
    Split,
    Bold,
    Italic,
    Underline,
    AlignLeft,
    AlignCenter,
    AlignRight,
    Palette,
    ALargeSmall,
    Spline,
    Ghost,
    Baseline,
    Grid3X3,
    X
} from "lucide-react"
import { useState, useRef, useEffect, useMemo } from "react"
import Image from "next/image"
import dynamic from 'next/dynamic'
import { type Crop as ReactCropType } from 'react-image-crop'
import { getCroppedImg, downloadFilteredImage } from './utils'

// Dynamically import the CanvasEditor to avoid SSR issues with Konva and ensure consistent ID generation
const CanvasEditor = dynamic(() => import('@/components/pixelOS/CanvasEditor'), { ssr: false })

export default function Page() {
    const [title, setTitle] = useState("Untitled Design")
    const [isEditing, setIsEditing] = useState(false)
    const [activeTool, setActiveTool] = useState("move")
    const [selectedStyle, setSelectedStyle] = useState<string | null>(null)
    const [smartGrid, setSmartGrid] = useState(true)
    const inputRef = useRef<HTMLInputElement>(null)
    const fontDropdownRef = useRef<HTMLDivElement>(null)
    const weightDropdownRef = useRef<HTMLDivElement>(null)

    // Font State
    const fonts = ["Inter", "Poppins", "Montserrat", "Roboto", "Playfair Display", "Bebas Neue", "Oswald", "Lato", "DM Sans", "Anton"]
    const weights = ["Thin", "Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold", "Black"]
    const [selectedFont, setSelectedFont] = useState("Inter")
    const [selectedWeight, setSelectedWeight] = useState("Regular")
    const [fontSize, setFontSize] = useState("48")
    const [isFontOpen, setIsFontOpen] = useState(false)
    const [isWeightOpen, setIsWeightOpen] = useState(false)


    // Color Picker State
    const [isColorPickerOpen, setIsColorPickerOpen] = useState(false)
    const [colorHex, setColorHex] = useState("#FFFFFF")
    const [colorOpacity, setColorOpacity] = useState(100)
    const [colorHue, setColorHue] = useState(0)
    const [colorSaturation, setColorSaturation] = useState(0)
    const [colorBrightness, setColorBrightness] = useState(100)

    // Color Picker Refs
    const satBoxRef = useRef<HTMLDivElement>(null)
    const hueSliderRef = useRef<HTMLDivElement>(null)
    const opacitySliderRef = useRef<HTMLDivElement>(null)
    const [isDraggingSat, setIsDraggingSat] = useState(false)
    const [isDraggingHue, setIsDraggingHue] = useState(false)
    const [isDraggingOpacity, setIsDraggingOpacity] = useState(false)

    // URL Import State
    const [isUrlImportOpen, setIsUrlImportOpen] = useState(false)
    const [importUrl, setImportUrl] = useState("")
    const [urlError, setUrlError] = useState("")
    const [isValidUrl, setIsValidUrl] = useState(false)

    // Image Adjustments State
    const [brightness, setBrightness] = useState(0) // -1 to 1
    const [contrast, setContrast] = useState(0) // -100 to 100
    const [saturation, setSaturation] = useState(0) // -2 to 10 (approx)
    const [blur, setBlur] = useState(0) // 0 to 40
    const [noise, setNoise] = useState(0) // 0 to 1
    const [enhance, setEnhance] = useState(0) // 0 to 1 (Sharpness)

    // New Advanced Light & Shape State
    const [highlights, setHighlights] = useState(0) // -1 to 1
    const [shadows, setShadows] = useState(0) // -1 to 1
    const [cornerRadius, setCornerRadius] = useState(0) // px

    // RGB Adjustments (Temp/Tint)
    const [red, setRed] = useState(0) // -255 to 255
    const [green, setGreen] = useState(0)
    const [blue, setBlue] = useState(0)

    // Dimensions
    const [canvasWidth, setCanvasWidth] = useState(1920)
    const [canvasHeight, setCanvasHeight] = useState(1080)

    // Interactive Transform State
    const [imgState, setImgState] = useState({
        scale: 1,
        rotate: 0,
        flipH: false,
        flipV: false,
        x: 0,
        y: 0
    })

    // Crop State
    const [isCropping, setIsCropping] = useState(false)
    const [crop, setCrop] = useState<ReactCropType>()
    const [cropAspect, setCropAspect] = useState<number | undefined>(undefined)

    const startCrop = (aspect?: number) => {
        setCropAspect(aspect)
        setIsCropping(true)
        // Reset transform when cropping usually good practice
        setImgState(prev => ({ ...prev, x: 0, y: 0, scale: 1, rotate: 0 }))
    }

    const applyCrop = async () => {
        if (canvasImage && crop && crop.width && crop.height) {
            try {
                // IMPORTANT: crop coordinates are currently in SCREEN pixels (scaled by zoom)
                // We must convert them back to NATURAL image pixels for the actual crop operation.
                const scale = zoom / 100

                const naturalCrop = {
                    x: crop.x / scale,
                    y: crop.y / scale,
                    width: crop.width / scale,
                    height: crop.height / scale,
                    unit: 'px' as const
                }

                const croppedImage = await getCroppedImg(
                    canvasImage,
                    naturalCrop,
                    imgState.rotate,
                    { horizontal: imgState.flipH, vertical: imgState.flipV }
                )
                if (croppedImage) {
                    const img = new window.Image()
                    img.onload = () => {
                        // Update Canvas Dimensions to match the NEW cropped image
                        setCanvasWidth(img.naturalWidth)
                        setCanvasHeight(img.naturalHeight)
                        setCanvasImage(croppedImage)

                        // Reset editing state
                        setIsCropping(false)
                        setImgState({
                            scale: 1,
                            rotate: 0,
                            flipH: false,
                            flipV: false,
                            x: 0,
                            y: 0
                        })
                    }
                    img.src = croppedImage
                }
            } catch (e) {
                console.error(e)
            }
        } else {
            setIsCropping(false)
        }
    }

    const cancelCrop = () => {
        setIsCropping(false)
        setCrop(undefined)
    }

    const resetAdjustments = () => {
        setBrightness(0)
        setContrast(0)
        setSaturation(0)
        setBlur(0)
        setNoise(0)
        setEnhance(0)
        setHighlights(0)
        setShadows(0)
        setCornerRadius(0)
        setRed(0)
        setGreen(0)
        setBlue(0)
        setImgState({
            scale: 1,
            rotate: 0,
            flipH: false,
            flipV: false,
            x: 0,
            y: 0
        })
        setIsCropping(false)
    }

    const handleAutoEnhance = () => {
        setBrightness(0.1)
        setContrast(10)
        setSaturation(0.2)
        setEnhance(0.3)
    }

    // Upload & Canvas State
    const [uploadedFiles, setUploadedFiles] = useState<Array<{
        id: string
        url: string
        name: string
        size: number
        date: number
    }>>([])
    const [sortType, setSortType] = useState<'recent' | 'name' | 'size'>('recent')
    const [canvasImage, setCanvasImage] = useState<string | null>(null)
    const [isDraggingFile, setIsDraggingFile] = useState(false)
    const [zoom, setZoom] = useState(100)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const viewportRef = useRef<HTMLDivElement>(null)

    // Calculate Fit Zoom
    const calculateFitZoom = (imgWidth: number, imgHeight: number) => {
        if (!viewportRef.current) return 100
        // Get viewport dimensions (subtracting padding for UI - e.g. 96px total)
        const vw = viewportRef.current.clientWidth - 96
        const vh = viewportRef.current.clientHeight - 96

        if (vw <= 0 || vh <= 0) return 100

        const scaleW = vw / imgWidth
        const scaleH = vh / imgHeight

        // Use the smaller scale to fit entirely
        const fitScale = Math.min(scaleW, scaleH)

        return Math.floor(fitScale * 100)
    }

    const handleFitScreen = () => {
        const newZoom = calculateFitZoom(canvasWidth, canvasHeight)
        setZoom(newZoom)
    }

    const handleWheelZoom = (e: React.WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault()
            const delta = e.deltaY > 0 ? -10 : 10
            setZoom(z => Math.max(10, Math.min(500, z + delta)))
        }
    }

    const updateCanvasImage = (url: string) => {
        // "First calculate the height and width... then only display"
        const img = new window.Image()
        img.onload = () => {
            // 1. Get Dimensions
            const naturalWidth = img.naturalWidth
            const naturalHeight = img.naturalHeight

            // 2. Calculate Fit Zoom IMMEDIATELLY
            const fitZoom = calculateFitZoom(naturalWidth, naturalHeight)

            // 3. Set State in Batch (Zoom + Size + Image Source)
            // This ensures that when 'canvasImage' becomes truthy in the render, 
            // it ALREADY has the correct width/height/zoom applied.
            setCanvasWidth(naturalWidth)
            setCanvasHeight(naturalHeight)
            setZoom(fitZoom)
            setImgState({ scale: 1, rotate: 0, flipH: false, flipV: false, x: 0, y: 0 }) // Reset transforms
            setCanvasImage(url) // Show it now
        }
        img.src = url
    }

    const processFiles = (files: File[]) => {
        const newUploads = files.filter(f => f.type.startsWith('image/')).map(file => ({
            id: Math.random().toString(36).substr(2, 9),
            url: URL.createObjectURL(file),
            name: file.name,
            size: file.size,
            date: Date.now()
        }))

        setUploadedFiles(prev => [...newUploads, ...prev])
        if (newUploads.length > 0 && !canvasImage) {
            updateCanvasImage(newUploads[0].url)
        }
    }

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            processFiles(Array.from(e.target.files))
        }
    }

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDraggingFile(true)
    }

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDraggingFile(false)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDraggingFile(false)
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            processFiles(Array.from(e.dataTransfer.files))
        }
    }

    const handlePaste = async () => {
        try {
            const items = await navigator.clipboard.read()
            for (const item of items) {
                if (item.types.some(type => type.startsWith('image/'))) {
                    const blob = await item.getType(item.types.find(type => type.startsWith('image/'))!)
                    const file = new File([blob], "pasted-image.png", { type: blob.type })
                    processFiles([file])
                }
            }
        } catch (err) {
            console.error('Failed to read clipboard contents: ', err)
            // Fallback for older browsers or if permissions issues
            alert("Please use Ctrl+V to paste directly onto the page.")
        }
    }

    // Global paste listener
    useEffect(() => {
        const onPaste = (e: ClipboardEvent) => {
            if (e.clipboardData?.files?.length) {
                processFiles(Array.from(e.clipboardData.files))
            }
        }
        window.addEventListener('paste', onPaste)
        return () => window.removeEventListener('paste', onPaste)
    }, [])

    const getSortedFiles = () => {
        return [...uploadedFiles].sort((a, b) => {
            if (sortType === 'recent') return b.date - a.date
            if (sortType === 'name') return a.name.localeCompare(b.name)
            if (sortType === 'size') return b.size - a.size
            return 0
        })
    }

    const formatSize = (bytes: number) => {
        if (bytes === 0) return '0 B'
        const k = 1024
        const sizes = ['B', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
    }

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus()
            inputRef.current.select()
        }
    }, [isEditing])

    // Prevent global browser zoom
    useEffect(() => {
        const handleGlobalWheel = (e: WheelEvent) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault()
            }
        }

        // Prevent pinch zoom gestures on trackpads
        const handleGesture = (e: Event) => {
            e.preventDefault()
        }

        document.addEventListener('wheel', handleGlobalWheel, { passive: false })
        document.addEventListener('gesturestart', handleGesture)
        document.addEventListener('gesturechange', handleGesture)

        return () => {
            document.removeEventListener('wheel', handleGlobalWheel)
            document.removeEventListener('gesturestart', handleGesture)
            document.removeEventListener('gesturechange', handleGesture)
        }
    }, [])

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (fontDropdownRef.current && !fontDropdownRef.current.contains(event.target as Node)) {
                setIsFontOpen(false)
            }
            if (weightDropdownRef.current && !weightDropdownRef.current.contains(event.target as Node)) {
                setIsWeightOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [])

    // Color Picker Helper Functions
    const hsbToHex = (h: number, s: number, b: number) => {
        // Convert HSB to RGB
        s = s / 100;
        b = b / 100;

        const c = b * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = b - c;

        let r = 0, g = 0, bl = 0;

        if (h >= 0 && h < 60) {
            r = c; g = x; bl = 0;
        } else if (h >= 60 && h < 120) {
            r = x; g = c; bl = 0;
        } else if (h >= 120 && h < 180) {
            r = 0; g = c; bl = x;
        } else if (h >= 180 && h < 240) {
            r = 0; g = x; bl = c;
        } else if (h >= 240 && h < 300) {
            r = x; g = 0; bl = c;
        } else {
            r = c; g = 0; bl = x;
        }

        const red = Math.round((r + m) * 255);
        const green = Math.round((g + m) * 255);
        const blue = Math.round((bl + m) * 255);

        return `#${red.toString(16).padStart(2, '0')}${green.toString(16).padStart(2, '0')}${blue.toString(16).padStart(2, '0')}`;
    };

    const updateColorFromHSB = (h: number, s: number, b: number) => {
        const newHex = hsbToHex(h, s, b);
        setColorHex(newHex);
    }

    const handleSatMouseDown = (e: React.MouseEvent) => {
        setIsDraggingSat(true)
        updateSaturation(e.clientX, e.clientY)
    }

    const updateSaturation = (clientX: number, clientY: number) => {
        if (satBoxRef.current) {
            const rect = satBoxRef.current.getBoundingClientRect();
            const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
            const y = Math.min(Math.max(clientY - rect.top, 0), rect.height);
            const newSat = (x / rect.width) * 100;
            const newBright = 100 - ((y / rect.height) * 100);
            setColorSaturation(newSat);
            setColorBrightness(newBright);
            updateColorFromHSB(colorHue, newSat, newBright);
        }
    }

    const handleHueMouseDown = (e: React.MouseEvent) => {
        setIsDraggingHue(true)
        updateHue(e.clientX)
    }

    const updateHue = (clientX: number) => {
        if (hueSliderRef.current) {
            const rect = hueSliderRef.current.getBoundingClientRect();
            const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
            const newHue = (x / rect.width) * 360;
            setColorHue(newHue);
            updateColorFromHSB(newHue, colorSaturation, colorBrightness);
        }
    }

    const handleOpacityMouseDown = (e: React.MouseEvent) => {
        setIsDraggingOpacity(true)
        updateOpacity(e.clientX)
    }

    const updateOpacity = (clientX: number) => {
        if (opacitySliderRef.current) {
            const rect = opacitySliderRef.current.getBoundingClientRect();
            const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
            const newOpacity = Math.round((x / rect.width) * 100);
            setColorOpacity(newOpacity);
        }
    }

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDraggingSat) updateSaturation(e.clientX, e.clientY);
            if (isDraggingHue) updateHue(e.clientX);
            if (isDraggingOpacity) updateOpacity(e.clientX);
        }
        const handleMouseUp = () => {
            setIsDraggingSat(false)
            setIsDraggingHue(false)
            setIsDraggingOpacity(false)
        }
        if (isDraggingSat || isDraggingHue || isDraggingOpacity) {
            window.addEventListener('mousemove', handleMouseMove)
            window.addEventListener('mouseup', handleMouseUp)
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('mouseup', handleMouseUp)
        }
    }, [isDraggingSat, isDraggingHue, isDraggingOpacity, colorHue, colorSaturation, colorBrightness])

    // --- History & Export State ---
    const [history, setHistory] = useState<any[]>([])
    const [historyIndex, setHistoryIndex] = useState(-1)
    const [isExportOpen, setIsExportOpen] = useState(false)
    const exportDropdownRef = useRef<HTMLDivElement>(null)

    // Debounced History Saver
    useEffect(() => {
        const timeout = setTimeout(() => {
            if (canvasImage) {
                const snapshot = {
                    canvasImage,
                    canvasWidth,
                    canvasHeight,
                    brightness, contrast, saturation, blur, noise, enhance, red, green, blue,
                    highlights, shadows, cornerRadius,
                    imgState,
                    zoom
                }

                // Check if different from current history tip to avoid dupes
                const current = history[historyIndex]
                if (JSON.stringify(current) !== JSON.stringify(snapshot)) {
                    const newHistory = history.slice(0, historyIndex + 1)
                    newHistory.push(snapshot)
                    // Limit history size if needed
                    if (newHistory.length > 20) newHistory.shift()
                    setHistory(newHistory)
                    setHistoryIndex(newHistory.length - 1)
                }
            }
        }, 800) // 800ms debounce
        return () => clearTimeout(timeout)
    }, [canvasImage, canvasWidth, canvasHeight, brightness, contrast, saturation, blur, noise, enhance, red, green, blue, imgState])

    const handleUndo = () => {
        if (historyIndex > 0) {
            const prev = history[historyIndex - 1]
            restoreSnapshot(prev)
            setHistoryIndex(historyIndex - 1)
        }
    }

    const handleRedo = () => {
        if (historyIndex < history.length - 1) {
            const next = history[historyIndex + 1]
            restoreSnapshot(next)
            setHistoryIndex(historyIndex + 1)
        }
    }

    const restoreSnapshot = (snap: any) => {
        setCanvasImage(snap.canvasImage)
        setCanvasWidth(snap.canvasWidth)
        setCanvasHeight(snap.canvasHeight)
        setBrightness(snap.brightness)
        setContrast(snap.contrast)
        setSaturation(snap.saturation)
        setBlur(snap.blur)
        setNoise(snap.noise)
        setEnhance(snap.enhance)
        setHighlights(snap.highlights || 0)
        setShadows(snap.shadows || 0)
        setCornerRadius(snap.cornerRadius || 0)
        setRed(snap.red)
        setGreen(snap.green)
        setBlue(snap.blue)
        setImgState(snap.imgState)
    }

    const handleExport = async (format: 'png' | 'jpeg' | 'webp', quality = 1) => {
        if (!canvasImage) return

        setIsExportOpen(false)

        try {
            const url = await downloadFilteredImage(
                canvasImage,
                { brightness, contrast, saturation, blur, noise, red, green, blue },
                format,
                quality
            )

            const link = document.createElement('a')
            link.href = url
            link.download = `loopsync-studio-3.0-${Date.now()}.${format}`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
        } catch (e) {
            console.error("Export failed", e)
        }
    }

    // Close export dropdown validation
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (exportDropdownRef.current && !exportDropdownRef.current.contains(event.target as Node)) {
                setIsExportOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    const finishEditing = () => {
        if (!title.trim()) {
            setTitle("Untitled Design")
        }
        setIsEditing(false)
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            finishEditing()
        }
    }

    // URL Import Validation
    const validateUrl = (url: string) => {
        setImportUrl(url)

        if (!url.trim()) {
            setUrlError("")
            setIsValidUrl(false)
            return
        }

        // Check if it's a valid URL
        try {
            const urlObj = new URL(url)

            // Check if it's http or https
            if (!['http:', 'https:'].includes(urlObj.protocol)) {
                setUrlError("URL must start with http:// or https://")
                setIsValidUrl(false)
                return
            }

            // Check for common image extensions
            const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp']
            const hasImageExtension = imageExtensions.some(ext =>
                urlObj.pathname.toLowerCase().endsWith(ext)
            )

            if (!hasImageExtension) {
                setUrlError("URL should point to an image file")
                setIsValidUrl(false)
                return
            }

            setUrlError("")
            setIsValidUrl(true)
        } catch (error) {
            setUrlError("Please enter a valid URL")
            setIsValidUrl(false)
        }
    }

    const handleImportFromUrl = () => {
        if (isValidUrl) {
            const newFile = {
                id: Math.random().toString(36).substr(2, 9),
                url: importUrl,
                name: 'Imported Image',
                size: 0,
                date: Date.now()
            }
            setUploadedFiles(prev => [newFile, ...prev])
            updateCanvasImage(importUrl)

            // Reset after import
            setImportUrl("")
            setIsUrlImportOpen(false)
            setUrlError("")
            setIsValidUrl(false)
        }
    }

    return (
        <div className="flex flex-col h-full w-full">
            {/* Fixed Header */}
            <div className="flex-none p-6 lg:p-8 pb-4 z-20 border-b border-white/5 bg-[#0a0a0a]/80 backdrop-blur-xl">
                <div className="max-w-[1920px] w-full mx-auto">
                    <header className="flex items-center justify-between">
                        {/* ... (Left side unchanged) ... */}
                        <div className="flex items-center gap-4">
                            {/* Re-implementing Left Header Part abbreviated for simpler replace if needed, 
                                but I must replace the WHOLE Header block to be safe with context. 
                                Wait, I am targeted specific lines in replace_file_content.
                             */}
                            <SidebarTrigger className="-ml-1" />
                            <div className="h-6 w-[1px] bg-white/10" />
                            <div>
                                {isEditing ? (
                                    <Input
                                        ref={inputRef}
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        onBlur={finishEditing}
                                        onKeyDown={handleKeyDown}
                                        maxLength={80}
                                        placeholder="Untitled Design"
                                        className="h-7 text-xl font-medium text-white placeholder:text-white/50 bg-transparent border-none p-0 focus-visible:ring-0 focus-visible:ring-offset-0 w-[300px] selection:bg-white/20 selection:text-white"
                                    />
                                ) : (
                                    <div className="flex items-center gap-2 group cursor-pointer" onClick={() => setIsEditing(true)}>
                                        <h1 className="text-xl font-medium text-white">{title}</h1>
                                        <Pencil className="h-3.5 w-3.5 text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                )}
                                <p className="text-xs text-zinc-500">
                                    {historyIndex >= 0 ? 'Edited' : 'Auto-saved'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 relative">
                            <Button
                                variant="ghost"
                                size="icon"
                                className={`text-zinc-400 hover:text-zinc-100 ${historyIndex <= 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                onClick={handleUndo}
                                disabled={historyIndex <= 0}
                            >
                                <Undo2 className="h-5 w-5" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className={`text-zinc-400 hover:text-zinc-100 ${historyIndex >= history.length - 1 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                onClick={handleRedo}
                                disabled={historyIndex >= history.length - 1}
                            >
                                <Redo2 className="h-5 w-5" />
                            </Button>
                            <div className="h-6 w-[1px] bg-white/10 mx-2" />

                            {/* Export Dropdown */}
                            <div className="relative" ref={exportDropdownRef}>
                                <Button
                                    className="rounded-full bg-white text-black hover:bg-zinc-200"
                                    onClick={() => setIsExportOpen(!isExportOpen)}
                                >
                                    <Download className="h-4 w-4 mr-2 font-semibold" />
                                    Export
                                </Button>

                                {isExportOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-56 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 animate-in slide-in-from-top-2 fade-in duration-200">
                                        <div className="p-2 border-b border-white/10">
                                            <div className="px-3 py-2 text-xs font-semibold text-zinc-400 uppercase tracking-wider">Download As</div>
                                        </div>
                                        <div className="p-2 space-y-1">
                                            <button onClick={() => handleExport('png')} className="w-full text-left px-3 py-2 text-sm text-white hover:bg-white/10 rounded-lg transition-colors flex items-center justify-between group">
                                                <span>PNG <span className="text-zinc-500 text-xs ml-2">(High Quality)</span></span>
                                                <Download className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </button>
                                            <button onClick={() => handleExport('jpeg', 0.9)} className="w-full text-left px-3 py-2 text-sm text-white hover:bg-white/10 rounded-lg transition-colors flex items-center justify-between group">
                                                <span>JPG <span className="text-zinc-500 text-xs ml-2">(Small Size)</span></span>
                                                <Download className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </button>
                                            <button onClick={() => handleExport('webp', 0.9)} className="w-full text-left px-3 py-2 text-sm text-white hover:bg-white/10 rounded-lg transition-colors flex items-center justify-between group">
                                                <span>WebP <span className="text-zinc-500 text-xs ml-2">(Optimized)</span></span>
                                                <Download className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </button>
                                        </div>
                                        {/* PDF Placeholder - requires jsPDF or similar, skipping for now unless specifically requested as library add */}
                                        <div className="p-2 border-t border-white/10 bg-white/5">
                                            <button onClick={() => handleExport('png')} className="w-full text-center py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors">
                                                HD Download (4K)
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </header>
                </div>
            </div>

            {/* Editor Workspace */}
            <div className="flex-1 flex overflow-hidden">

                {/* Left Tool Sidebar */}
                <div className="w-[72px] flex-none flex flex-col items-center py-4 gap-4 border-r border-white/5 bg-[#0a0a0a] z-10">
                    <ToolButton icon={<MousePointer2 className="h-5 w-5" />} label="Move" active={activeTool === "move"} onClick={() => setActiveTool("move")} />
                    <ToolButton icon={<Wand2 className="h-5 w-5" />} label="Magic" active={activeTool === "magic"} onClick={() => setActiveTool("magic")} />
                    <ToolButton icon={<Eraser className="h-5 w-5" />} label="Eraser" active={activeTool === "eraser"} onClick={() => setActiveTool("eraser")} />
                    <ToolButton icon={<ImageDown className="h-5 w-5" />} label="Upscale" active={activeTool === "upscale"} onClick={() => setActiveTool("upscale")} />
                    <ToolButton icon={<Type className="h-5 w-5" />} label="Text" active={activeTool === "text"} onClick={() => setActiveTool("text")} />
                    <ToolButton icon={<ImageIcon className="h-5 w-5" />} label="Uploads" active={activeTool === "uploads"} onClick={() => setActiveTool("uploads")} />
                </div>

                {/* Sub-Sidebar / Properties Panel */}
                <div className="w-[280px] flex-none border-r border-white/5 bg-black/40 flex flex-col hidden lg:flex z-20">
                    {activeTool === "magic" ? (
                        <div className="flex flex-col h-full animate-in slide-in-from-left-5 duration-300 fade-in">
                            <div className="p-4 border-b border-white/5">
                                <h2 className="font-medium text-sm text-white">Auto Craft</h2>
                            </div>
                            <div className="p-4 space-y-6 overflow-y-auto flex-1 flex flex-col">
                                {/* Face Swap UI */}
                                <div className="p-4 bg-transparent rounded-3xl border border-white/10 space-y-3">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-full bg-transparent flex items-center justify-center border border-white/20">
                                            <ScanFace className="h-5 w-5 text-white" />
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium text-white">Face Swap</div>
                                            <div className="text-xs text-zinc-500">Replace faces in photos</div>
                                        </div>
                                    </div>
                                    <Button className="w-full rounded-full bg-white hover:bg-white/90 cursor-pointer text-black shadow-lg shadow-white/10 transition-all font-medium h-9">
                                        Try Beta Version
                                    </Button>
                                </div>
                                <AdjustmentSection title="Your Vision" icon={Type}>
                                    <textarea
                                        className="w-full h-32 bg-transparent mt-0 border border-white/5 rounded-xl p-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-1 focus:ring-white/10 resize-none"
                                        placeholder="Make this look like a cinematic movie poster with dark lighting..."
                                    />
                                </AdjustmentSection>

                                <Button className="w-full cursor-pointer rounded-full bg-white text-black hover:bg-zinc-200 shadow-lg shadow-white/5 z-10">
                                    Generate Magic
                                </Button>

                                <AdjustmentSection title="Style Reference" icon={Wand2}>
                                    <div className="grid grid-cols-1 gap-4 p-1">
                                        <StyleRefCard title="Cinematic" image="/assets/bollywood_poster.png" selected={selectedStyle === "Cinematic"} onClick={() => setSelectedStyle("Cinematic")} />
                                        <StyleRefCard title="Anime" image="/assets/girl_with_pearl.png" selected={selectedStyle === "Anime"} onClick={() => setSelectedStyle("Anime")} />
                                        <StyleRefCard title="Cyberpunk" image="/assets/holiday_card.png" selected={selectedStyle === "Cyberpunk"} onClick={() => setSelectedStyle("Cyberpunk")} />
                                        <StyleRefCard title="Oil Painting" image="/assets/bollywood_poster.png" selected={selectedStyle === "Oil Painting"} onClick={() => setSelectedStyle("Oil Painting")} />
                                        <StyleRefCard title="Polaroid" image="/assets/girl_with_pearl.png" selected={selectedStyle === "Polaroid"} onClick={() => setSelectedStyle("Polaroid")} />
                                        <StyleRefCard title="Studio" image="/assets/holiday_card.png" selected={selectedStyle === "Studio"} onClick={() => setSelectedStyle("Studio")} />
                                    </div>
                                </AdjustmentSection>
                            </div>
                        </div>
                    ) : activeTool === "eraser" ? (
                        <div className="flex flex-col h-full animate-in slide-in-from-left-5 duration-300 fade-in">
                            <div className="p-4 border-b border-white/5">
                                <h2 className="font-medium text-sm text-white">Eraser</h2>
                            </div>
                            <div className="p-4 space-y-6 overflow-y-auto">
                                <AdjustmentSection title="Smart Erase" icon={Eraser}>
                                    <SliderControl label="Brush Size" value={50} min={1} max={100} />
                                    <SliderControl label="Hardness" value={80} min={0} max={100} />
                                    <SliderControl label="Opacity" value={100} min={0} max={100} />
                                </AdjustmentSection>

                                <AdjustmentSection title="Auto Remove" icon={Scan}>
                                    <div className="grid grid-cols-3 gap-2">
                                        <Button variant="outline" className="h-16 flex flex-col items-center justify-center gap-2 bg-white/5 border-transparent hover:bg-white/10 hover:text-white text-zinc-400">
                                            <Scan className="h-5 w-5" />
                                            <span className="text-[10px]">Object</span>
                                        </Button>
                                        <Button variant="outline" className="h-16 flex flex-col items-center justify-center gap-2 bg-white/5 border-transparent hover:bg-white/10 hover:text-white text-zinc-400">
                                            <User className="h-5 w-5" />
                                            <span className="text-[10px]">Person</span>
                                        </Button>
                                        <Button variant="outline" className="h-16 flex flex-col items-center justify-center gap-2 bg-white/5 border-transparent hover:bg-white/10 hover:text-white text-zinc-400">
                                            <Mountain className="h-5 w-5" />
                                            <span className="text-[10px]">BG</span>
                                        </Button>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Restore" icon={RotateCcw}>
                                    <SliderControl label="Brush Size" value={40} min={1} max={100} />
                                </AdjustmentSection>

                                <AdjustmentSection title="Presets" icon={Sparkles}>
                                    <div className="space-y-2">
                                        <PresetButton icon={User} label="Remove People" />
                                        <PresetButton icon={Trash2} label="Clean Background" />
                                        <PresetButton icon={Type} label="Remove Text" />
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Advanced" icon={ChevronDown}>
                                    {/* Implied accordion content later, using placeholder or collapsed view */}
                                    {/* User asked to 'add more suitable' here */}
                                    <SliderControl label="Edge Detection" value={50} min={0} max={100} />
                                    <SliderControl label="Feathering" value={10} min={0} max={50} />
                                </AdjustmentSection>
                            </div>
                        </div>
                    ) : activeTool === "upscale" ? (
                        <div className="flex flex-col h-full animate-in slide-in-from-left-5 duration-300 fade-in">
                            <div className="p-4 border-b border-white/5">
                                <h2 className="font-medium text-sm text-white">Upscale</h2>
                            </div>
                            <div className="p-4 space-y-6 overflow-y-auto">

                                <div className="aspect-[3/2] w-full rounded-xl bg-black border border-white/10 relative overflow-hidden group">
                                    <div className="absolute inset-0 bg-[#0f0f0f] flex items-center justify-center">
                                        <ImageIcon className="h-8 w-8 text-zinc-700" />
                                    </div>
                                    <div className="absolute inset-0 flex">
                                        <div className="w-1/2 h-full border-r border-white/20 bg-black/50 backdrop-blur-[1px] flex items-center justify-center">
                                            <span className="text-[10px] font-medium text-white/50 bg-black/50 px-2 py-1 rounded-full backdrop-blur-md">Before</span>
                                        </div>
                                        <div className="w-1/2 h-full flex items-center justify-center">
                                            <span className="text-[10px] font-medium text-white bg-black/50 px-2 py-1 rounded-full backdrop-blur-md">After</span>
                                        </div>
                                    </div>
                                    <div className="absolute top-2 right-2 px-2 py-1 rounded-full bg-red-500/20 text-red-100 text-[10px] font-medium border border-red-500/20">
                                        4×
                                    </div>
                                </div>

                                <AdjustmentSection title="Mode" icon={LayoutTemplate}>
                                    <div className="grid grid-cols-1 gap-2">
                                        <button className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 text-left transition-all group">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center">
                                                    <Monitor className="h-4 w-4 text-white group-hover:text-white" />
                                                </div>
                                                <div>
                                                    <div className="text-xs font-medium text-white">Standard</div>
                                                    <div className="text-[10px] text-zinc-500">Fast, balanced quality</div>
                                                </div>
                                            </div>
                                            <div className="h-4 w-4 rounded-full border border-white/10" />
                                        </button>
                                        <button className="flex items-center justify-between p-3 rounded-xl bg-white text-black border border-transparent shadow-lg shadow-white/5 text-left transition-all">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-full bg-black/5 flex items-center justify-center">
                                                    <Sparkles className="h-4 w-4 text-black" />
                                                </div>
                                                <div>
                                                    <div className="text-xs font-medium">High Quality</div>
                                                    <div className="text-[10px] text-black/60">Best for photos</div>
                                                </div>
                                            </div>
                                            <div className="h-4 w-4 rounded-full border border-black/20 flex items-center justify-center">
                                                <div className="h-2 w-2 rounded-full bg-black" />
                                            </div>
                                        </button>
                                        <button className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:border-white/20 text-left transition-all group">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center">
                                                    <Zap className="h-4 w-4 text-white" />
                                                </div>
                                                <div>
                                                    <div className="text-xs font-medium text-white flex items-center gap-2">
                                                        Ultra
                                                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-200 border border-yellow-500/20">PRO</span>
                                                    </div>
                                                    <div className="text-[10px] text-zinc-500">Maximum detail logic</div>
                                                </div>
                                            </div>
                                            <div className="h-4 w-4 rounded-full border border-white/10" />
                                        </button>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Scale" icon={ImageDown}>
                                    <div className="grid grid-cols-3 gap-2 bg-black/20 p-1 rounded-xl">
                                        <button className="py-2 text-xs font-medium text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors">2×</button>
                                        <button className="py-2 text-xs font-medium text-black bg-white rounded-lg shadow-sm">4×</button>
                                        <button className="py-2 text-xs font-medium text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors">8×</button>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Enhance" icon={Wand2}>
                                    <div className="space-y-1">
                                        <CheckboxItem label="Details" defaultChecked />
                                        <CheckboxItem label="Noise Reduction" defaultChecked />
                                        <CheckboxItem label="Sharpen" defaultChecked />
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Optimize" icon={ScanFace}>
                                    <div className="space-y-1">
                                        <CheckboxItem label="Face Enhance" defaultChecked />
                                        <CheckboxItem label="Text Clarity" defaultChecked />
                                    </div>
                                </AdjustmentSection>

                                <Button className="w-full h-10 bg-white text-black hover:bg-zinc-200 shadow-lg shadow-white/5 rounded-full font-medium">
                                    Upscale Image
                                </Button>
                            </div>
                        </div>
                    ) : activeTool === "text" ? (
                        <div className="flex flex-col h-full animate-in slide-in-from-left-5 duration-300 fade-in">
                            <div className="p-4 border-b border-white/5">
                                <h2 className="font-medium text-sm text-white">Text</h2>
                            </div>
                            <div className="p-4 space-y-6 overflow-y-auto">

                                <AdjustmentSection title="Add Text" icon={Type}>
                                    <div className="space-y-2">
                                        <button className="w-full text-left p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all group">
                                            <div className="text-xl font-bold text-white mb-1">Heading</div>
                                            <div className="text-xs text-zinc-500 group-hover:text-zinc-400">Add a title</div>
                                        </button>
                                        <button className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all group">
                                            <div className="text-sm font-semibold text-white/90 mb-0.5">Subheading</div>
                                            <div className="text-[10px] text-zinc-500 group-hover:text-zinc-400">Add a subtitle</div>
                                        </button>
                                        <button className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all group">
                                            <div className="text-xs text-white/70">Body specific text</div>
                                        </button>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Font" icon={ALargeSmall} className={isFontOpen || isWeightOpen ? "z-50" : ""}>
                                    <div className="space-y-4">
                                        <div className="relative" ref={fontDropdownRef}>
                                            <div
                                                className="p-2 rounded-xl bg-black/20 border border-white/5 flex items-center justify-between cursor-pointer hover:bg-black/30"
                                                onClick={() => setIsFontOpen(!isFontOpen)}
                                            >
                                                <span className="text-sm text-white pl-2">{selectedFont}</span>
                                                <ChevronDown className={`h-4 w-4 text-zinc-500 transition-transform ${isFontOpen ? 'rotate-180' : ''}`} />
                                            </div>
                                            {isFontOpen && (
                                                <div className="absolute top-full left-0 right-0 mt-1 bg-[#1c1c1c] border border-white/10 rounded-xl overflow-hidden z-20 max-h-48 overflow-y-auto shadow-xl">
                                                    {fonts.map((font) => (
                                                        <div
                                                            key={font}
                                                            className={`px-4 py-2 text-sm cursor-pointer hover:bg-white/5 ${selectedFont === font ? 'text-white bg-white/5' : 'text-zinc-400'}`}
                                                            onClick={() => {
                                                                setSelectedFont(font)
                                                                setIsFontOpen(false)
                                                            }}
                                                        >
                                                            {font}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex gap-3 relative">
                                            <div className="flex-1">
                                                <Input
                                                    className="h-9 bg-black/20 border-white/5 text-white text-center focus:border-white/20"
                                                    value={fontSize}
                                                    onChange={(e) => setFontSize(e.target.value)}
                                                />
                                            </div>

                                            <div className="flex-1 relative" ref={weightDropdownRef}>
                                                <div
                                                    className="h-9 px-2 rounded-xl bg-black/20 border border-white/5 flex items-center justify-center cursor-pointer hover:bg-black/30 gap-2"
                                                    onClick={() => setIsWeightOpen(!isWeightOpen)}
                                                >
                                                    <span className="text-xs text-white truncate">{selectedWeight}</span>
                                                    <ChevronDown className={`h-3 w-3 text-zinc-500 transition-transform ${isWeightOpen ? 'rotate-180' : ''}`} />
                                                </div>
                                                {isWeightOpen && (
                                                    <div className="absolute top-full left-0 right-0 mt-1 bg-[#1c1c1c] border border-white/10 rounded-xl overflow-hidden z-20 max-h-48 overflow-y-auto shadow-xl">
                                                        {weights.map((weight) => (
                                                            <div
                                                                key={weight}
                                                                className={`px-3 py-2 text-xs cursor-pointer hover:bg-white/5 ${selectedWeight === weight ? 'text-white bg-white/5' : 'text-zinc-400'}`}
                                                                onClick={() => {
                                                                    setSelectedWeight(weight)
                                                                    setIsWeightOpen(false)
                                                                }}
                                                            >
                                                                {weight}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Style" icon={Sparkles}>
                                    <div className="flex p-1 bg-black/20 rounded-xl">
                                        <button className="flex-1 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"><Bold className="h-4 w-4" /></button>
                                        <div className="w-[1px] bg-white/5 my-2" />
                                        <button className="flex-1 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"><Italic className="h-4 w-4" /></button>
                                        <div className="w-[1px] bg-white/5 my-2" />
                                        <button className="flex-1 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"><Underline className="h-4 w-4" /></button>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Color & Effects" icon={Palette}>
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-3">
                                            <div className="h-8 w-8 rounded-full bg-white border border-white/10 cursor-pointer" />
                                            <div className="h-8 w-8 rounded-full bg-red-500 border border-white/10 cursor-pointer ring-2 ring-white/20" />
                                            <div className="h-8 w-8 rounded-full bg-blue-500 border border-white/10 cursor-pointer" />
                                            <div className="h-8 w-8 rounded-full bg-yellow-400 border border-white/10 cursor-pointer" />
                                            <button
                                                className={`h-8 w-8 rounded-full border flex items-center justify-center transition-all ${isColorPickerOpen ? 'bg-white text-black border-white' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'}`}
                                                onClick={() => setIsColorPickerOpen(!isColorPickerOpen)}
                                            >
                                                <Palette className="h-4 w-4" />
                                            </button>
                                        </div>

                                        {isColorPickerOpen && (
                                            <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-4 animate-in slide-in-from-top-2 fade-in duration-200">
                                                <div className="space-y-3">
                                                    <div className="flex justify-between items-center text-xs text-zinc-400">
                                                        <span>Color</span>
                                                        <span>Solid</span>
                                                    </div>

                                                    {/* Saturation/Brightness Square */}
                                                    <div
                                                        ref={satBoxRef}
                                                        onMouseDown={handleSatMouseDown}
                                                        className="h-32 w-full rounded-lg bg-gradient-to-b from-white to-black relative cursor-crosshair border border-white/10 overflow-hidden touch-none"
                                                        style={{ background: `linear-gradient(to bottom, transparent, #000), linear-gradient(to right, #fff, hsl(${colorHue}, 100%, 50%))` }}
                                                    >
                                                        <div
                                                            className="absolute h-3 w-3 -ml-1.5 -mt-1.5 rounded-full border-2 border-white shadow-sm ring-1 ring-black/20 pointer-events-none"
                                                            style={{ left: `${colorSaturation}%`, top: `${100 - colorBrightness}%` }}
                                                        ></div>
                                                    </div>

                                                    {/* Hue Slider */}
                                                    <div
                                                        ref={hueSliderRef}
                                                        onMouseDown={handleHueMouseDown}
                                                        className="h-3 w-full rounded-full relative cursor-pointer touch-none"
                                                        style={{ background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)' }}
                                                    >
                                                        <div className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-white rounded-full border border-black/10 shadow-sm pointer-events-none" style={{ left: `${(colorHue / 360) * 100}%` }}></div>
                                                    </div>

                                                    {/* Opacity Slider */}
                                                    <div className="space-y-1">
                                                        <div className="flex justify-between text-[10px] text-zinc-500">
                                                            <span>Opacity</span>
                                                            <span>{colorOpacity}%</span>
                                                        </div>
                                                        <div
                                                            ref={opacitySliderRef}
                                                            onMouseDown={handleOpacityMouseDown}
                                                            className="h-3 w-full rounded-full bg-zinc-800 relative cursor-pointer overflow-hidden touch-none"
                                                        >
                                                            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white" style={{ opacity: colorOpacity / 100 }}></div>
                                                            <div className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-white rounded-full border border-black/10 shadow-sm pointer-events-none" style={{ left: `${colorOpacity}%` }}></div>
                                                        </div>
                                                    </div>

                                                    {/* Hex Input */}
                                                    <div className="flex gap-2">
                                                        <div className="flex-1 bg-black/20 border border-white/10 rounded-lg flex items-center px-2">
                                                            <span className="text-zinc-500 text-xs">#</span>
                                                            <Input
                                                                value={colorHex.replace('#', '')}
                                                                onChange={(e) => setColorHex(`#${e.target.value}`)}
                                                                className="h-7 border-none bg-transparent text-xs text-white focus-visible:ring-0 p-1 uppercase"
                                                            />
                                                        </div>
                                                        <div className="w-[30%] bg-black/20 border border-white/10 rounded-lg flex items-center justify-center">
                                                            <div className="h-4 w-4 rounded-full border border-white/10" style={{ backgroundColor: colorHex }}></div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        <div className="space-y-1">
                                            <CheckboxItem label="Shadow" />
                                            <CheckboxItem label="Outline" />
                                        </div>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Spacing" icon={Baseline}>
                                    <SliderControl label="Line Height" value={1.2} min={0.5} max={3} />
                                    <SliderControl label="Letter Spacing" value={0} min={-10} max={25} />
                                </AdjustmentSection>

                                <AdjustmentSection title="Layout" icon={LayoutTemplate}>
                                    <div className="flex p-1 bg-black/20 rounded-xl mb-4">
                                        <button className="flex-1 h-9 flex items-center justify-center rounded-lg bg-white/10 text-white transition-colors"><AlignLeft className="h-4 w-4" /></button>
                                        <button className="flex-1 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"><AlignCenter className="h-4 w-4" /></button>
                                        <button className="flex-1 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"><AlignRight className="h-4 w-4" /></button>
                                    </div>
                                    <SliderControl label="Rotate" value={0} min={-180} max={180} />
                                    <SliderControl label="Curve" value={0} min={-100} max={100} />
                                </AdjustmentSection>

                                <AdjustmentSection title="Presets" icon={Sparkles}>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button className="h-12 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-xs text-center font-bold text-white uppercase tracking-widest flex items-center justify-center">Poster</button>
                                        <button className="h-12 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-xs text-center font-black text-white stroke-black flex items-center justify-center" style={{ textShadow: '2px 2px 0 #000' }}>MEME</button>
                                        <button className="h-12 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-xs text-center font-medium text-yellow-300 bg-black/50 flex items-center justify-center">Subtitle</button>
                                    </div>
                                </AdjustmentSection>

                            </div>
                        </div>
                    ) : activeTool === "uploads" ? (
                        <div className="flex flex-col h-full animate-in slide-in-from-left-5 duration-300 fade-in">
                            <div className="p-4 border-b border-white/5">
                                <h2 className="font-medium text-sm text-white">Uploads</h2>
                            </div>
                            <div className="p-4 space-y-6 overflow-y-auto">

                                <AdjustmentSection title="Drag & Drop" icon={ImageIcon}>
                                    <div
                                        className={`p-8 rounded-xl border-2 border-dashed transition-all cursor-pointer group relative overflow-hidden ${isDraggingFile ? 'border-white bg-white/10' : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/20'}`}
                                        onDragOver={handleDragOver}
                                        onDragLeave={handleDragLeave}
                                        onDrop={handleDrop}
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            className="hidden"
                                            onChange={handleFileSelect}
                                            accept="image/*"
                                            multiple
                                        />
                                        <div className="flex flex-col items-center justify-center gap-3 text-center relative z-10">
                                            <div className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors ${isDraggingFile ? 'bg-white text-black' : 'bg-white/5 group-hover:bg-white/10'}`}>
                                                <ImageIcon className={`h-6 w-6 transition-colors ${isDraggingFile ? 'text-black' : 'text-zinc-400 group-hover:text-white'}`} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-white mb-1">{isDraggingFile ? 'Drop to Upload' : 'Drop files here'}</p>
                                                <p className="text-xs text-zinc-500">{isDraggingFile ? 'Release to add' : 'or Browse Files'}</p>
                                            </div>
                                        </div>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Paste / Import" icon={Spline}>
                                    <div className="space-y-2">
                                        <button
                                            className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all group"
                                            onClick={handlePaste}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-full bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition-colors">
                                                    <Ghost className="h-4 w-4 text-white" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-xs font-medium text-white">Paste from Clipboard</div>
                                                    <div className="text-[10px] text-zinc-500 group-hover:text-zinc-400">Ctrl + V</div>
                                                </div>
                                            </div>
                                        </button>
                                        <button
                                            onClick={() => setIsUrlImportOpen(!isUrlImportOpen)}
                                            className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all group"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-full bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition-colors">
                                                    <Spline className="h-4 w-4 text-white" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-xs font-medium text-white">Import from URL</div>
                                                    <div className="text-[10px] text-zinc-500 group-hover:text-zinc-400">Paste image link</div>
                                                </div>
                                                <ChevronDown className={`h-4 w-4 text-zinc-500 transition-transform ${isUrlImportOpen ? 'rotate-180' : ''}`} />
                                            </div>
                                        </button>

                                        {isUrlImportOpen && (
                                            <div className="p-4 rounded-xl bg-black/20 border border-white/10 space-y-3 animate-in slide-in-from-top-2 fade-in duration-200">
                                                <div className="space-y-2">
                                                    <label className="text-xs text-zinc-400 font-medium">Image URL</label>
                                                    <Input
                                                        value={importUrl}
                                                        onChange={(e) => validateUrl(e.target.value)}
                                                        placeholder="https://example.com/image.jpg"
                                                        className={`h-9 bg-black/20 border text-white text-xs ${urlError
                                                            ? 'border-red-500/50 focus:border-red-500'
                                                            : isValidUrl
                                                                ? 'border-green-500/50 focus:border-green-500'
                                                                : 'border-white/10 focus:border-white/20'
                                                            }`}
                                                    />
                                                    {urlError && (
                                                        <p className="text-[10px] text-red-400 flex items-center gap-1">
                                                            <span className="inline-block w-1 h-1 rounded-full bg-red-400"></span>
                                                            {urlError}
                                                        </p>
                                                    )}
                                                    {isValidUrl && (
                                                        <p className="text-[10px] text-green-400 flex items-center gap-1">
                                                            <span className="inline-block w-1 h-1 rounded-full bg-green-400"></span>
                                                            Valid image URL
                                                        </p>
                                                    )}
                                                </div>
                                                <Button
                                                    onClick={handleImportFromUrl}
                                                    disabled={!isValidUrl}
                                                    className={`w-full h-9 rounded-lg font-medium text-xs transition-all ${isValidUrl
                                                        ? 'bg-white text-black hover:bg-zinc-200'
                                                        : 'bg-white/10 text-white/40 cursor-not-allowed'
                                                        }`}
                                                >
                                                    Import Image
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title={`Your Uploads (${uploadedFiles.length})`} icon={ImageIcon}>
                                    {uploadedFiles.length === 0 ? (
                                        <div className="text-center py-6 text-zinc-500 text-xs">
                                            No images uploaded yet
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-3 gap-2">
                                            {getSortedFiles().map((file) => (
                                                <div
                                                    key={file.id}
                                                    className={`aspect-square rounded-lg border transition-all cursor-pointer group relative overflow-hidden ${canvasImage === file.url ? 'ring-2 ring-white border-transparent' : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/20'}`}
                                                    onClick={() => updateCanvasImage(file.url)}
                                                >
                                                    <Image src={file.url} alt={file.name} fill className="object-cover" unoptimized />
                                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                                                        <span className="text-[9px] text-white truncate w-full">{formatSize(file.size)}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </AdjustmentSection>

                                <AdjustmentSection title="Sort" icon={LayoutTemplate}>
                                    <div className="flex p-1 bg-black/20 rounded-xl">
                                        <button
                                            onClick={() => setSortType('recent')}
                                            className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${sortType === 'recent' ? 'bg-white text-black shadow-sm' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
                                        >
                                            Recent
                                        </button>
                                        <button
                                            onClick={() => setSortType('name')}
                                            className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${sortType === 'name' ? 'bg-white text-black shadow-sm' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
                                        >
                                            Name
                                        </button>
                                        <button
                                            onClick={() => setSortType('size')}
                                            className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${sortType === 'size' ? 'bg-white text-black shadow-sm' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
                                        >
                                            Size
                                        </button>
                                    </div>
                                </AdjustmentSection>

                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col h-full animate-in slide-in-from-left-5 duration-300 fade-in">
                            <div className="p-4 border-b border-white/5">
                                <h2 className="font-medium text-sm text-white">Adjustments</h2>
                            </div>
                            <div className="p-4 space-y-8 overflow-y-auto">

                                <AdjustmentSection title="Enhance" icon={Wand2}>
                                    <div className="p-1">
                                        <div
                                            className="p-3 rounded-2xl bg-white/5 border border-white/5 cursor-pointer hover:bg-white/10 transition-colors flex items-center justify-center gap-3 active:scale-95 duration-200"
                                            onClick={handleAutoEnhance}
                                        >
                                            <Wand2 className="h-4 w-4 text-white" />
                                            <span className="text-sm text-white font-medium">Auto Enhance</span>
                                        </div>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Crop & Shape" icon={CropIcon}>
                                    <div className="space-y-4">

                                        {/* <div className="space-y-1">
                                            <div className="flex justify-between text-[10px] text-zinc-500">
                                                <span>Rounded Corners</span>
                                                <span>{cornerRadius}px</span>
                                            </div>
                                            <SliderControl
                                                label=""
                                                value={cornerRadius}
                                                min={0}
                                                max={300}
                                                onChange={setCornerRadius}
                                            />
                                        </div> */}

                                        <div className="grid grid-cols-4 gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => startCrop(undefined)}
                                                className={`h-8 text-[11px] rounded-xl px-0 border-transparent transition-colors ${isCropping && cropAspect === undefined ? 'bg-white text-white hover:bg-white/90' : 'bg-white/5 text-white/80 hover:bg-white/10 hover:text-white'}`}
                                            >
                                                Free
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => startCrop(1)}
                                                className={`h-8 text-[11px] rounded-xl px-0 border-transparent transition-colors ${isCropping && cropAspect === 1 ? 'bg-white text-white hover:bg-white/90' : 'bg-white/5 text-white/80 hover:bg-white/10 hover:text-white'}`}
                                            >
                                                1:1
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => startCrop(4 / 5)}
                                                className={`h-8 text-[11px] rounded-xl px-0 border-transparent transition-colors ${isCropping && cropAspect === 4 / 5 ? 'bg-white text-white hover:bg-white/90' : 'bg-white/5 text-white/80 hover:bg-white/10 hover:text-white'}`}
                                            >
                                                4:5
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => startCrop(16 / 9)}
                                                className={`h-8 text-[11px] rounded-xl px-0 border-transparent transition-colors ${isCropping && cropAspect === 16 / 9 ? 'bg-white text-white hover:bg-white/90' : 'bg-white/5 text-white/80 hover:bg-white/10 hover:text-white'}`}
                                            >
                                                16:9
                                            </Button>
                                        </div>

                                        {isCropping && (
                                            <div className="flex gap-2 animate-in slide-in-from-top-2 fade-in">
                                                <Button onClick={applyCrop} className="flex-1 rounded-full bg-white text-black hover:bg-white/90">
                                                    <Check className="h-4 w-4 mr-2" /> Apply
                                                </Button>
                                                <Button onClick={cancelCrop} variant="outline" className="flex-1 rounded-full border-white/10 hover:bg-white/10 text-white">
                                                    <X className="h-4 w-4 mr-2" /> Cancel
                                                </Button>
                                            </div>
                                        )}

                                        <div className="flex items-center gap-2 justify-center">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-9 w-9 rounded-xl bg-white/5 border-transparent text-white/80 hover:bg-white/10 hover:text-white"
                                                onClick={() => setImgState(prev => ({ ...prev, rotate: (prev.rotate + 90) % 360 }))}
                                            >
                                                <RotateCw className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className={`h-9 w-9 rounded-xl border-transparent hover:text-white ${imgState.flipH ? 'bg-white text-white hover:bg-white/90' : 'bg-white/5 text-white/80 hover:bg-white/10'}`}
                                                onClick={() => setImgState(prev => ({ ...prev, flipH: !prev.flipH }))}
                                            >
                                                <FlipHorizontal className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className={`h-9 w-9 rounded-xl border-transparent hover:text-white ${imgState.flipV ? 'bg-white text-white hover:bg-white/90' : 'bg-white/5 text-white/80 hover:bg-white/10'}`}
                                                onClick={() => setImgState(prev => ({ ...prev, flipV: !prev.flipV }))}
                                            >
                                                <FlipVertical className="h-4 w-4" />
                                            </Button>
                                        </div>

                                        <div className="pt-2 border-t border-white/5">
                                            <div className="flex items-center gap-3">
                                                <div className="relative flex-1">
                                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-white/50 font-bold">W</span>
                                                    <Input
                                                        className="h-9 text-xs text-white rounded-xl bg-black/20 border-transparent pl-6 pr-2 text-center"
                                                        value={canvasWidth}
                                                        onChange={(e) => setCanvasWidth(Number(e.target.value))}
                                                    />
                                                </div>
                                                <div className="p-1.5 rounded-lg hover:bg-white/5 text-white/50 cursor-pointer">
                                                    <Lock className="h-3.5 w-3.5" />
                                                </div>
                                                <div className="relative flex-1">
                                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-white/50 font-bold">H</span>
                                                    <Input
                                                        className="h-9 text-xs text-white rounded-xl bg-black/20 border-transparent pl-6 pr-2 text-center"
                                                        value={canvasHeight}
                                                        onChange={(e) => setCanvasHeight(Number(e.target.value))}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </AdjustmentSection>

                                <AdjustmentSection title="Light">
                                    <SliderControl
                                        label="Exposure"
                                        value={Math.round(brightness * 100)}
                                        min={-100} max={100}
                                        onChange={(v) => setBrightness(v / 100)}
                                    />
                                    <SliderControl
                                        label="Contrast"
                                        value={contrast}
                                        min={-100} max={100}
                                        onChange={setContrast}
                                    />
                                    <SliderControl
                                        label="Highlights (Sim)"
                                        value={Math.round(highlights * 100)}
                                        min={-100} max={100}
                                        onChange={(v) => setHighlights(v / 100)}
                                    />
                                    <SliderControl
                                        label="Shadows"
                                        value={Math.round(shadows * 100)}
                                        min={-100} max={100}
                                        onChange={(v) => setShadows(v / 100)}
                                    />
                                </AdjustmentSection>

                                <AdjustmentSection title="Color">
                                    <SliderControl
                                        label="Saturation"
                                        value={Math.round(saturation * 10)}
                                        min={-20} max={50}
                                        onChange={(v) => setSaturation(v / 10)}
                                    />
                                    <SliderControl
                                        label="Temperature"
                                        value={red}
                                        min={-100} max={100}
                                        onChange={(v) => { setRed(v); setBlue(-v) }}
                                    />
                                    <SliderControl
                                        label="Tint"
                                        value={green}
                                        min={-100} max={100}
                                        onChange={setGreen}
                                    />
                                </AdjustmentSection>

                                <AdjustmentSection title="Advanced">
                                    <SliderControl
                                        label="Blur"
                                        value={blur}
                                        min={0} max={40}
                                        onChange={setBlur}
                                    />
                                    <SliderControl
                                        label="Enhance (Sharp)"
                                        value={Math.round(enhance * 100)}
                                        min={0} max={100}
                                        onChange={(v) => setEnhance(v / 100)}
                                    />
                                    <SliderControl
                                        label="Noise"
                                        value={Math.round(noise * 100)}
                                        min={0} max={100}
                                        onChange={(v) => setNoise(v / 100)}
                                    />
                                </AdjustmentSection>
                            </div>
                        </div>
                    )}
                </div>

                {/* Main Canvas Area - REBUILT FROM SCRATCH */}
                <div
                    ref={viewportRef}
                    className="flex-1 bg-[#18181b]/70 relative overflow-hidden flex items-center justify-center"
                    style={{
                        backgroundImage: 'radial-gradient(#000 1px, transparent 1px)',
                        backgroundSize: '25px 25px'
                    }}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onWheel={handleWheelZoom}
                >
                    {canvasImage ? (
                        <>
                            {/* The Stage - Represents the exact dimensions of the image file */}
                            {/* The Stage - Explicitly sized to the visual zoom level for accurate pointer events */}
                            <div
                                style={{
                                    width: canvasWidth * (zoom / 100),
                                    height: canvasHeight * (zoom / 100),
                                    transition: 'width 0.1s ease-out, height 0.1s ease-out',
                                    // boxShadow: '0 0 50px -12px rgba(0,0,0,0.5)'
                                }}
                                className="relative backface-visibility-hidden flex-shrink-0 mx-auto my-auto"
                            >
                                <CanvasEditor
                                    imageUrl={canvasImage}
                                    width={canvasWidth * (zoom / 100)} // Pass SCALED width
                                    height={canvasHeight * (zoom / 100)} // Pass SCALED height
                                    filters={{
                                        brightness,
                                        contrast,
                                        saturation,
                                        blur,
                                        noise,
                                        enhance,
                                        red,
                                        green,
                                        blue
                                    }}
                                    transform={imgState}
                                    onTransformChange={setImgState}
                                    isCropping={isCropping}
                                    crop={crop}
                                    onCropChange={setCrop}
                                    cropAspect={cropAspect}
                                    showGrid={smartGrid}
                                    zoom={zoom / 100}
                                />
                            </div>

                            {/* Floating Toolbar for canvas-specific actions could go here */}
                        </>
                    ) : (
                        /* Empty State */
                        <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-zinc-800 rounded-3xl bg-zinc-900/50">
                            <div className="bg-zinc-800 rounded-full p-6 mb-4">
                                <ImageIcon className="h-10 w-10 text-zinc-500" />
                            </div>
                            <h3 className="text-zinc-300 font-medium mb-1">No Image Selected</h3>
                            <p className="text-zinc-500 text-sm mb-6">Drag and drop an image or choose from uploads</p>
                            <Button onClick={() => setActiveTool("uploads")} variant="outline" className="border-zinc-700 bg-zinc-800 hover:bg-zinc-700 hover:text-white">
                                Open Library
                            </Button>
                        </div>
                    )}

                    {/* Drag Overlay */}
                    {isDraggingFile && (
                        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                            <div className="bg-white text-black px-8 py-4 rounded-full font-bold shadow-2xl transform transition-transform scale-110">
                                Drop Image Here
                            </div>
                        </div>
                    )}

                    {/* Zoom Controls */}
                    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-zinc-900/90 border border-white/10 backdrop-blur shadow-2xl rounded-full px-4 py-2 flex items-center gap-4 z-50">
                        <button onClick={() => setZoom(z => Math.max(z - 10, 10))} className="p-1 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors">
                            <ZoomOut className="w-4 h-4" />
                        </button>
                        <span className="font-mono text-xs w-12 text-center text-zinc-300">{Math.round(zoom)}%</span>
                        <button onClick={() => setZoom(z => Math.min(z + 10, 500))} className="p-1 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors">
                            <ZoomIn className="w-4 h-4" />
                        </button>
                        <div className="w-px h-4 bg-white/10 mx-1"></div>
                        <button onClick={handleFitScreen} className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white transition-colors px-2">
                            Fit
                        </button>
                    </div>
                </div>

            </div>
        </div>
    )
}

function AdjustmentSection({ title, children, icon: Icon, className = "" }: { title: string, children: React.ReactNode, icon?: React.ElementType, className?: string }) {
    return (
        <div className={`space-y-3 relative ${className || 'z-10'}`}>
            <div className="flex items-center gap-2 px-1">
                {Icon && <Icon className="h-3.5 w-3.5 text-white" />}
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider">{title}</h3>
            </div>
            <div className="bg-white/[0.02] backdrop-blur-xl rounded-[24px] p-5 border border-white/5 space-y-5 shadow-sm">
                {children}
            </div>
        </div>
    )
}

function SliderControl({ label, value: initialValue = 0, min = -100, max = 100, onChange, disabled }: { label: string, value?: number, min?: number, max?: number, onChange?: (val: number) => void, disabled?: boolean }) {
    const [value, setValue] = useState(initialValue)
    const [isDragging, setIsDragging] = useState(false)
    const [isHovered, setIsHovered] = useState(false)
    const trackRef = useRef<HTMLDivElement>(null)

    // Sync internal state with props
    useEffect(() => {
        setValue(initialValue)
    }, [initialValue])

    const updateValue = (clientX: number) => {
        if (trackRef.current && !disabled) {
            const rect = trackRef.current.getBoundingClientRect()
            const x = clientX - rect.left
            const percentage = Math.min(Math.max(x / rect.width, 0), 1)
            const newValue = Math.round(min + percentage * (max - min))
            setValue(newValue)
            if (onChange) onChange(newValue)
        }
    }

    const handleMouseDown = (e: React.MouseEvent) => {
        if (disabled) return
        setIsDragging(true)
        updateValue(e.clientX)
    }

    useEffect(() => {
        if (isDragging) {
            const handleMouseMove = (e: MouseEvent) => {
                e.preventDefault()
                updateValue(e.clientX)
            }
            const handleMouseUp = () => {
                setIsDragging(false)
            }
            window.addEventListener('mousemove', handleMouseMove)
            window.addEventListener('mouseup', handleMouseUp)
            return () => {
                window.removeEventListener('mousemove', handleMouseMove)
                window.removeEventListener('mouseup', handleMouseUp)
            }
        }
    }, [isDragging, min, max])

    // Calculate width percentage relative to range
    const percentage = ((value - min) / (max - min)) * 100

    return (
        <div className={`space-y-2.5 ${disabled ? 'opacity-40 pointer-events-none' : ''}`}>
            <div className="flex justify-between text-xs select-none">
                <span className="text-white font-medium cursor-default">{label}</span>
                <span className="text-white/60 font-mono tabular-nums w-8 text-right">{value}</span>
            </div>
            <div
                ref={trackRef}
                onMouseDown={handleMouseDown}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                className="h-1.5 bg-zinc-800/50 rounded-full w-full cursor-pointer relative touch-none py-1 -my-1 bg-clip-content select-none"
            >
                <div
                    className={`absolute left-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full transition-colors duration-200 ${isDragging || isHovered ? 'bg-white' : 'bg-zinc-600'}`}
                    style={{ width: `${percentage}%`, transition: isDragging ? 'none' : 'width 0.1s ease-out, background-color 0.2s' }}
                >
                    <div className={`absolute right-0 top-1/2 -translate-y-1/2 translate-x-1.5 h-3.5 w-3.5 bg-white rounded-full shadow-md transition-all duration-200 ${isDragging || isHovered ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`} />
                </div>
            </div>
        </div>
    )
}

function ToolButton({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void }) {
    return (
        <div onClick={onClick} className={`flex flex-col items-center gap-1.5 cursor-pointer group w-full py-2 relative`}>
            {active && <div className="absolute left-0 top-2 bottom-2 w-1 bg-white rounded-r-full" />}
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center transition-all ${active ? 'bg-white text-black' : 'text-zinc-400 group-hover:bg-white/10 group-hover:text-zinc-100'}`}>
                {icon}
            </div>
            <span className={`text-[10px] font-medium ${active ? 'text-white' : 'text-zinc-500 group-hover:text-zinc-400'}`}>{label}</span>
        </div>
    )
}

function StyleRefCard({ title, image, selected, onClick }: { title: string, image: string, selected?: boolean, onClick?: () => void }) {
    return (
        <div onClick={onClick} className={`relative h-24 w-full rounded-xl overflow-hidden cursor-pointer group transition-all border ${selected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0f0f0f] border-transparent' : 'border-white/5 hover:border-white/20'}`}>
            <Image src={image} alt={title} fill className={`object-cover transition-transform duration-500 ${selected ? 'scale-110' : 'group-hover:scale-110'}`} sizes="280px" />
            <div className={`absolute inset-0 transition-colors ${selected ? 'bg-black/40' : 'bg-gradient-to-t from-black/90 via-black/20 to-transparent'}`} />
            <span className="absolute bottom-3 left-3 text-xs font-medium text-white shadow-black/50 drop-shadow-md">{title}</span>
            {selected && (
                <div className="absolute top-2 right-2 h-4 w-4 bg-white rounded-full flex items-center justify-center">
                    <div className="h-1.5 w-1.5 bg-black rounded-full" />
                </div>
            )}
        </div>
    )
}

function PresetButton({ icon: Icon, label }: { icon: React.ElementType, label: string }) {
    return (
        <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 cursor-pointer hover:bg-white/10 transition-colors group">
            <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-white/20 transition-colors">
                    <Icon className="h-4 w-4 text-white" />
                </div>
                <span className="text-xs text-zinc-300 group-hover:text-white transition-colors">{label}</span>
            </div>
            <div className="h-6 w-6 rounded-full border border-white/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="h-1.5 w-1.5 bg-white rounded-full gap-1" />
            </div>
        </div>
    )
}

function CheckboxItem({ label, defaultChecked }: { label: string, defaultChecked?: boolean }) {
    const [checked, setChecked] = useState(defaultChecked || false)
    return (
        <div
            onClick={() => setChecked(!checked)}
            className="flex items-center justify-between p-2 rounded-lg cursor-pointer hover:bg-white/5 transition-colors group"
        >
            <span className={`text-xs font-medium transition-colors ${checked ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-300'}`}>{label}</span>
            <div className={`h-4 w-4 rounded border flex items-center justify-center transition-all ${checked ? 'bg-white border-white' : 'border-white/20 group-hover:border-white/40'}`}>
                {checked && <Check className="h-3 w-3 text-black" />}
            </div>
        </div>
    )
}

function ColorPicker({
    hue, setHue,
    saturation, setSaturation,
    brightness, setBrightness,
    opacity, setOpacity,
    hex, setHex
}: {
    hue: number, setHue: (v: number) => void,
    saturation: number, setSaturation: (v: number) => void,
    brightness: number, setBrightness: (v: number) => void,
    opacity: number, setOpacity: (v: number) => void,
    hex: string, setHex: (v: string) => void
}) {
    const satBoxRef = useRef<HTMLDivElement>(null)
    const hueSliderRef = useRef<HTMLDivElement>(null)
    const opacitySliderRef = useRef<HTMLDivElement>(null)
    const [isDraggingSat, setIsDraggingSat] = useState(false)
    const [isDraggingHue, setIsDraggingHue] = useState(false)
    const [isDraggingOpacity, setIsDraggingOpacity] = useState(false)

    const hslToHex = (h: number, s: number, l: number) => {
        l /= 100;
        const a = s * Math.min(l, 1 - l) / 100;
        const f = (n: number) => {
            const k = (n + h / 30) % 12;
            const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * color).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`;
    };

    const updateColor = (h: number, s: number, b: number) => {
        const newHex = hslToHex(h, s, b);
        setHex(newHex);
    }

    const handleSatMouseDown = (e: React.MouseEvent) => {
        setIsDraggingSat(true)
        updateSat(e.clientX, e.clientY)
    }

    const updateSat = (clientX: number, clientY: number) => {
        if (satBoxRef.current) {
            const rect = satBoxRef.current.getBoundingClientRect();
            const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
            const y = Math.min(Math.max(clientY - rect.top, 0), rect.height);
            const newSat = (x / rect.width) * 100;
            const newBright = 100 - ((y / rect.height) * 100);
            setSaturation(newSat);
            setBrightness(newBright);
            updateColor(hue, newSat, newBright);
        }
    }

    const handleHueMouseDown = (e: React.MouseEvent) => {
        setIsDraggingHue(true)
        updateHue(e.clientX)
    }

    const updateHue = (clientX: number) => {
        if (hueSliderRef.current) {
            const rect = hueSliderRef.current.getBoundingClientRect();
            const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
            const newHue = (x / rect.width) * 360;
            setHue(newHue);
            updateColor(newHue, saturation, brightness);
        }
    }

    const handleOpacityMouseDown = (e: React.MouseEvent) => {
        setIsDraggingOpacity(true)
        updateOpacity(e.clientX)
    }

    const updateOpacity = (clientX: number) => {
        if (opacitySliderRef.current) {
            const rect = opacitySliderRef.current.getBoundingClientRect();
            const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
            const newOpacity = Math.round((x / rect.width) * 100);
            setOpacity(newOpacity);
        }
    }

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDraggingSat) updateSat(e.clientX, e.clientY);
            if (isDraggingHue) updateHue(e.clientX);
            if (isDraggingOpacity) updateOpacity(e.clientX);
        }
        const handleMouseUp = () => {
            setIsDraggingSat(false)
            setIsDraggingHue(false)
            setIsDraggingOpacity(false)
        }
        if (isDraggingSat || isDraggingHue || isDraggingOpacity) {
            window.addEventListener('mousemove', handleMouseMove)
            window.addEventListener('mouseup', handleMouseUp)
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('mouseup', handleMouseUp)
        }
    }, [isDraggingSat, isDraggingHue, isDraggingOpacity])

    return (
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-4 animate-in slide-in-from-top-2 fade-in duration-200">
            <div className="space-y-3">
                <div className="flex justify-between items-center text-xs text-zinc-400">
                    <span>Color</span>
                    <span>Solid</span>
                </div>

                {/* Saturation/Brightness Square */}
                <div
                    ref={satBoxRef}
                    onMouseDown={handleSatMouseDown}
                    className="h-32 w-full rounded-lg bg-gradient-to-b from-white to-black relative cursor-crosshair border border-white/10 overflow-hidden touch-none"
                    style={{ background: `linear-gradient(to bottom, transparent, #000), linear-gradient(to right, #fff, hsl(${hue}, 100%, 50%))` }}
                >
                    <div
                        className="absolute w-3 h-3 rounded-full border-2 border-white shadow-sm ring-1 ring-black/20 -ml-1.5 -mt-1.5 pointer-events-none"
                        style={{ left: `${saturation}%`, top: `${100 - brightness}%` }}
                    />
                </div>

                {/* Hue Slider */}
                <div
                    ref={hueSliderRef}
                    onMouseDown={handleHueMouseDown}
                    className="h-3 w-full rounded-full relative cursor-pointer touch-none"
                    style={{ background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)' }}
                >
                    <div
                        className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-white rounded-full border border-black/10 shadow-sm pointer-events-none"
                        style={{ left: `${(hue / 360) * 100}%` }}
                    />
                </div>

                {/* Opacity Slider */}
                <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-zinc-500">
                        <span>Opacity</span>
                        <span>{opacity}%</span>
                    </div>
                    <div
                        ref={opacitySliderRef}
                        onMouseDown={handleOpacityMouseDown}
                        className="h-3 w-full rounded-full bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAMUlEQVQ4T2nk5+d/D8R0QA8DmHg0gGhg0AA0wGgA0ACjAUADjAYADTAaADTAaACBAACWewEE/p7A7AAAAABJRU5ErkJggg==')] bg-zinc-800 relative cursor-pointer overflow-hidden touch-none"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white" style={{ opacity: opacity / 100 }}></div>
                        <div
                            className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-white rounded-full border border-black/10 shadow-sm pointer-events-none"
                            style={{ left: `${opacity}%` }}
                        />
                    </div>
                </div>

                {/* Hex Input */}
                <div className="flex gap-2">
                    <div className="flex-1 bg-black/20 border border-white/10 rounded-lg flex items-center px-2">
                        <span className="text-zinc-500 text-xs">#</span>
                        <Input
                            value={hex.replace('#', '')}
                            onChange={(e) => setHex(`#${e.target.value}`)}
                            className="h-7 border-none bg-transparent text-xs text-white focus-visible:ring-0 p-1 uppercase opacity-100"
                        />
                    </div>
                    <div className="w-[30%] bg-black/20 border border-white/10 rounded-lg flex items-center justify-center">
                        <div className="h-4 w-4 rounded-full border border-white/10" style={{ backgroundColor: hex, opacity: opacity / 100 }}></div>
                    </div>
                </div>
            </div>
        </div>
    )
}

// End of file
