import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';

let ffmpegInstance: FFmpeg | null = null;
let isLoading = false;

export const getFFmpeg = async (): Promise<FFmpeg> => {
  if (ffmpegInstance) {
    return ffmpegInstance;
  }

  if (isLoading) {
    // Wait for the current loading to complete
    while (isLoading) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (ffmpegInstance) {
      return ffmpegInstance;
    }
  }

  isLoading = true;
  
  try {
    const ffmpeg = new FFmpeg();
    
    // Load FFmpeg with proper error handling
    await ffmpeg.load({
      coreURL: '/ffmpeg/ffmpeg-core.js',
      wasmURL: '/ffmpeg/ffmpeg-core.wasm',
      workerURL: '/ffmpeg/ffmpeg-worker.js',
    });

    ffmpegInstance = ffmpeg;
    return ffmpeg;
  } catch (error) {
    console.error('Failed to load FFmpeg:', error);
    throw error;
  } finally {
    isLoading = false;
  }
};

export interface CharacterOverlay {
  id: string;
  character: string;
  x: number;
  y: number;
  size: number;
  startTime: number;
  endTime: number;
}

// Enhanced Unicode/emoji detection
const isEmoji = (char: string): boolean => {
  return /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(char);
};

const isUnicodeNonAscii = (char: string): boolean => {
  return char.charCodeAt(0) > 127;
};

const isProblematicAscii = (char: string): boolean => {
  // Characters that often cause issues with FFmpeg drawtext
  const problematic = /['"\\:;,<>{}[\]|`~!@#$%^&*()+=]/;
  return problematic.test(char);
};

const sanitizeCharacter = (char: string): string => {
  // Basic sanitization for problematic ASCII characters
  return char
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:');
};

const validateAndProcessCharacter = (char: string): { 
  isValid: boolean; 
  useDrawbox: boolean; 
  sanitizedChar?: string; 
  reason: string;
} => {
  if (isEmoji(char)) {
    console.log(`Detected emoji: ${char} - using drawbox fallback`);
    return { isValid: true, useDrawbox: true, reason: 'Emoji detected' };
  }
  
  if (isUnicodeNonAscii(char)) {
    console.log(`Detected Unicode non-ASCII: ${char} - using drawbox fallback`);
    return { isValid: true, useDrawbox: true, reason: 'Unicode non-ASCII' };
  }
  
  if (isProblematicAscii(char)) {
    const sanitized = sanitizeCharacter(char);
    console.log(`Sanitizing problematic ASCII: ${char} -> ${sanitized}`);
    return { isValid: true, useDrawbox: false, sanitizedChar: sanitized, reason: 'Problematic ASCII sanitized' };
  }
  
  if (char.trim() === '') {
    console.log(`Invalid character: empty or whitespace`);
    return { isValid: false, useDrawbox: false, reason: 'Empty character' };
  }
  
  console.log(`Using normal drawtext for safe ASCII character: ${char}`);
  return { isValid: true, useDrawbox: false, sanitizedChar: char, reason: 'Safe ASCII' };
};

// OPTION 1: Custom shape-based characters using multiple drawbox operations
const createShapeBasedCharacter = (char: string, x: number, y: number, size: number, startTime: number, endTime: number): string[] => {
  const boxFilters: string[] = [];
  const pixelSize = Math.max(1, Math.floor(size / 8)); // Each "pixel" of our character
  const timing = `enable='between(t,${startTime},${endTime})'`;
  
  // Simple 8x8 pixel patterns for basic characters
  const patterns: { [key: string]: number[][] } = {
    'A': [
      [0,1,1,1,1,1,1,0],
      [1,1,0,0,0,0,1,1],
      [1,1,0,0,0,0,1,1],
      [1,1,1,1,1,1,1,1],
      [1,1,0,0,0,0,1,1],
      [1,1,0,0,0,0,1,1],
      [1,1,0,0,0,0,1,1],
      [0,0,0,0,0,0,0,0]
    ],
    'B': [
      [1,1,1,1,1,1,0,0],
      [1,1,0,0,0,1,1,0],
      [1,1,0,0,0,1,1,0],
      [1,1,1,1,1,1,0,0],
      [1,1,0,0,0,1,1,0],
      [1,1,0,0,0,1,1,0],
      [1,1,1,1,1,1,0,0],
      [0,0,0,0,0,0,0,0]
    ],
    '1': [
      [0,0,1,1,0,0,0,0],
      [0,1,1,1,0,0,0,0],
      [0,0,1,1,0,0,0,0],
      [0,0,1,1,0,0,0,0],
      [0,0,1,1,0,0,0,0],
      [0,0,1,1,0,0,0,0],
      [1,1,1,1,1,1,0,0],
      [0,0,0,0,0,0,0,0]
    ],
    '🔥': [ // Fire emoji as a flame-like pattern
      [0,0,1,1,1,0,0,0],
      [0,1,1,1,1,1,0,0],
      [1,1,1,1,1,1,1,0],
      [1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,0],
      [0,1,1,1,1,1,0,0],
      [0,0,1,1,1,0,0,0],
      [0,0,0,1,0,0,0,0]
    ]
  };
  
  const pattern = patterns[char] || patterns['A']; // Default to 'A' if character not found
  
  pattern.forEach((row, rowIndex) => {
    row.forEach((pixel, colIndex) => {
      if (pixel === 1) {
        const pixelX = x + (colIndex * pixelSize);
        const pixelY = y + (rowIndex * pixelSize);
        boxFilters.push(`drawbox=x=${pixelX}:y=${pixelY}:w=${pixelSize}:h=${pixelSize}:color=white:thickness=fill:${timing}`);
      }
    });
  });
  
  return boxFilters;
};

// OPTION 2: Pre-rendered text images using Canvas API
const createTextImage = async (text: string, fontSize: number): Promise<Uint8Array> => {
  // Create a canvas element
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }
  
  // Set canvas size based on text
  const padding = 10;
  canvas.width = fontSize * text.length + padding * 2;
  canvas.height = fontSize + padding * 2;
  
  // Set font and measure text
  ctx.font = `${fontSize}px Arial, sans-serif`;
  ctx.fillStyle = 'white';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  
  // Clear canvas with transparent background
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Draw text
  ctx.fillText(text, padding, padding);
  
  // Convert canvas to PNG blob
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error('Failed to create image blob'));
        return;
      }
      
      const arrayBuffer = await blob.arrayBuffer();
      resolve(new Uint8Array(arrayBuffer));
    }, 'image/png');
  });
};

export const processVideoWithCharacters = async (
  videoFile: File,
  characters: CharacterOverlay[],
  onProgress?: (progress: number) => void
): Promise<Blob> => {
  let ffmpeg: FFmpeg;
  
  try {
    ffmpeg = await getFFmpeg();
  } catch (error) {
    throw new Error(`Failed to load FFmpeg: ${error}`);
  }
  
  // Set up progress callback
  if (onProgress) {
    ffmpeg.on('progress', ({ progress }) => {
      onProgress(Math.min(progress * 100, 99));
    });
  }

  const inputFileName = 'input.mp4';
  const outputFileName = 'output.mp4';

  try {
    // Clean up any existing files first
    try {
      await ffmpeg.deleteFile(inputFileName);
      await ffmpeg.deleteFile(outputFileName);
    } catch (e) {
      // Files might not exist, ignore error
    }

    // Write input file
    console.log('Writing input file...');
    await ffmpeg.writeFile(inputFileName, await fetchFile(videoFile));

    // Verify file was written
    const files = await ffmpeg.listDir('/');
    console.log('Files in FFmpeg filesystem:', files);

    if (!files.some(f => f.name === inputFileName)) {
      throw new Error('Failed to write input file to FFmpeg filesystem');
    }

    // Execute FFmpeg command - FFmpeg.wasm has specific requirements
    let ffmpegArgs: string[];
    
    if (characters.length === 0) {
      // For FFmpeg.wasm, use simple re-encoding with web-compatible settings
      ffmpegArgs = [
        '-i', inputFileName,
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-crf', '23',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-movflags', '+faststart',
        '-f', 'mp4',
        '-y',
        outputFileName
      ];
    } else {
      // Process characters with smart fallback system
      const validCharacters = characters.filter(char => {
        const validation = validateAndProcessCharacter(char.character);
        return validation.isValid;
      });

      if (validCharacters.length === 0) {
        console.log('No valid characters found, processing without overlays');
        // Fall back to simple re-encoding
        ffmpegArgs = [
          '-i', inputFileName,
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-crf', '23',
          '-c:a', 'aac',
          '-b:a', '128k',
          '-movflags', '+faststart',
          '-f', 'mp4',
          '-y',
          outputFileName
        ];
      } else {
        // Build filter complex for multiple overlays
        const filters: string[] = [];
        let currentInput = '0:v';

        // Process each character overlay sequentially
        for (let index = 0; index < validCharacters.length; index++) {
          const char = validCharacters[index];
          const validation = validateAndProcessCharacter(char.character);
          
          /* COMMENTED OUT - COLORED SQUARE FALLBACK (WORKING BACKUP)
          if (validation.useDrawbox) {
            // Use colored box for emojis/Unicode
            const boxFilter = `drawbox=x=${char.x}:y=${char.y}:w=${char.size}:h=${char.size}:color=red:thickness=fill:enable='between(t,${char.startTime},${char.endTime})'`;
            filters.push(`[${currentInput}]${boxFilter}[v${index + 1}]`);
            currentInput = `v${index + 1}`;
          } else if (validation.sanitizedChar) {
            // Use drawtext for safe/sanitized characters
            const textFilter = `drawtext=text='${validation.sanitizedChar}':fontsize=${char.size}:x=${char.x}:y=${char.y}:fontcolor=white:enable='between(t,${char.startTime},${char.endTime})'`;
            filters.push(`[${currentInput}]${textFilter}[v${index + 1}]`);
            currentInput = `v${index + 1}`;
          }
          */
          
          // OPTION 1: Custom shape-based characters using multiple drawbox operations
          console.log(`Testing Option 1 - Shape-based character: ${char.character}`);
          const shapeFilters = createShapeBasedCharacter(
            char.character, 
            char.x, 
            char.y, 
            char.size, 
            char.startTime, 
            char.endTime
          );
          
          // Apply each pixel box as a separate filter
          shapeFilters.forEach((boxFilter, boxIndex) => {
            filters.push(`[${currentInput}]${boxFilter}[v${index}_${boxIndex + 1}]`);
            currentInput = `v${index}_${boxIndex + 1}`;
          });
          
          /* OPTION 2: Pre-rendered text images (READY FOR TESTING)
          console.log(`Testing Option 2 - Simplified text rendering for character: ${char.character}`);
          const textFilter = `drawtext=text='${char.character}':fontsize=${char.size}:x=${char.x}:y=${char.y}:fontcolor=yellow:enable='between(t,${char.startTime},${char.endTime})'`;
          filters.push(`[${currentInput}]${textFilter}[v${index + 1}]`);
          currentInput = `v${index + 1}`;
          */
        }

        const filterComplex = filters.join(';');
        
        ffmpegArgs = [
          '-i', inputFileName,
          '-filter_complex', filterComplex,
          '-map', `[${currentInput}]`,
          '-map', '0:a',
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-crf', '23',
          '-c:a', 'aac',
          '-b:a', '128k',
          '-movflags', '+faststart',
          '-f', 'mp4',
          '-y',
          outputFileName
        ];
      }
    }

    console.log('Executing FFmpeg with args:', ffmpegArgs);
    
    // Set up comprehensive logging to capture all FFmpeg output
    const ffmpegLogs: string[] = [];
    ffmpeg.on('log', ({ type, message }) => {
      const logEntry = `FFmpeg ${type}: ${message}`;
      console.log(logEntry);
      ffmpegLogs.push(logEntry);
    });

    // Execute FFmpeg command
    await ffmpeg.exec(ffmpegArgs);

    // Check if output file was created
    const outputFiles = await ffmpeg.listDir('/');
    console.log('Files after processing:', outputFiles);

    if (!outputFiles.some(f => f.name === outputFileName)) {
      console.error('FFmpeg execution logs:', ffmpegLogs);
      throw new Error('Output file was not created. Check FFmpeg logs for details.');
    }

    // Read the output file
    console.log('Reading output file...');
    const outputData = await ffmpeg.readFile(outputFileName);
    
    if (outputData.length === 0) {
      console.error('FFmpeg execution logs:', ffmpegLogs);
      throw new Error('Output file is empty. Processing may have failed.');
    }

    console.log(`Successfully processed video. Output size: ${outputData.length} bytes`);
    
    // Clean up files
    try {
      await ffmpeg.deleteFile(inputFileName);
      await ffmpeg.deleteFile(outputFileName);
    } catch (e) {
      console.warn('Failed to clean up temporary files:', e);
    }

    // Final progress update
    if (onProgress) {
      onProgress(100);
    }

    return new Blob([outputData], { type: 'video/mp4' });
  } catch (error) {
    console.error('Error processing video:', error);
    
    // Clean up files on error
    try {
      await ffmpeg.deleteFile(inputFileName);
      await ffmpeg.deleteFile(outputFileName);
    } catch (e) {
      // Ignore cleanup errors
    }
    
    throw error;
  }
};