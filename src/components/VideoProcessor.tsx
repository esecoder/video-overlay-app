'use client';

import { useState } from 'react';
import { processVideoWithCharacters, type CharacterOverlay } from '../lib/ffmpeg';
import type { Character } from './CharacterEditor';

interface VideoProcessorProps {
  videoFile: File | null;
  characters: Character[];
}

export default function VideoProcessor({ videoFile, characters }: VideoProcessorProps) {
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [processedVideoUrl, setProcessedVideoUrl] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loadingFFmpeg, setLoadingFFmpeg] = useState(false);

  const handleProcess = async () => {
    if (!videoFile || characters.length === 0) {
      alert('Please upload a video and add some characters first');
      return;
    }

    setProcessing(true);
    setLoadingFFmpeg(true);
    setProgress(0);
    setProcessedVideoUrl('');
    setError('');

    try {
      console.log('Starting video processing...');
      console.log('Video file:', videoFile.name, 'Size:', videoFile.size);
      console.log('Characters:', characters);

      setLoadingFFmpeg(false);

      const overlays: CharacterOverlay[] = characters.map(char => ({
        id: char.id,
        character: char.character,
        x: char.x,
        y: char.y,
        size: char.size,
        startTime: char.startTime,
        endTime: char.endTime,
      }));

      const processedBlob = await processVideoWithCharacters(
        videoFile,
        overlays,
        (prog) => {
          console.log('Progress:', prog);
          setProgress(prog);
        }
      );

      console.log('Processing complete, blob size:', processedBlob.size);

      if (processedBlob.size === 0) {
        throw new Error('Processed video is empty');
      }

      const url = URL.createObjectURL(processedBlob);
      setProcessedVideoUrl(url);
      
      console.log('Video processed successfully');
      
    } catch (error) {
      console.error('Processing failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setError(errorMessage);
      
      // Show more specific error messages
      if (errorMessage.includes('FS error')) {
        alert('File system error. This might be due to:\n- Video file is corrupted or unsupported\n- Browser compatibility issues\n- Insufficient memory\n\nTry with a smaller video file.');
      } else if (errorMessage.includes('Failed to load FFmpeg')) {
        alert('Failed to load FFmpeg. Please check your internet connection and try again.');
      } else {
        alert(`Processing failed: ${errorMessage}`);
      }
    } finally {
      setProcessing(false);
      setLoadingFFmpeg(false);
      setProgress(0);
    }
  };

  const downloadVideo = () => {
    if (!processedVideoUrl) return;
    
    const a = document.createElement('a');
    a.href = processedVideoUrl;
    a.download = 'video-with-characters.mp4';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="card">
      <h2 style={{ marginBottom: '16px', fontSize: '20px', fontWeight: '600' }}>
        Process Video
      </h2>

      <div style={{ marginBottom: '16px' }}>
        <p style={{ marginBottom: '8px', color: '#666' }}>
          Characters to add: {characters.length}
        </p>
        
        {videoFile && (
          <p style={{ marginBottom: '8px', color: '#666', fontSize: '14px' }}>
            Video: {videoFile.name} ({(videoFile.size / 1024 / 1024).toFixed(1)} MB)
          </p>
        )}
        
        <button 
          className="btn"
          onClick={handleProcess}
          disabled={processing || !videoFile || characters.length === 0}
          style={{ marginRight: '12px' }}
        >
          {loadingFFmpeg ? 'Loading FFmpeg...' : processing ? 'Processing...' : 'Process Video'}
        </button>

        {processedVideoUrl && (
          <button className="btn" onClick={downloadVideo}>
            Download Processed Video
          </button>
        )}
      </div>

      {processing && (
        <div>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${Math.max(progress, loadingFFmpeg ? 10 : 0)}%` }}
            />
          </div>
          <p style={{ textAlign: 'center', fontSize: '14px', color: '#666' }}>
            {loadingFFmpeg ? 'Loading FFmpeg...' : `${Math.round(progress)}% complete`}
          </p>
        </div>
      )}

      {error && (
        <div style={{ 
          background: '#fed7d7', 
          color: '#c53030', 
          padding: '12px', 
          borderRadius: '6px', 
          marginTop: '16px',
          fontSize: '14px'
        }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {processedVideoUrl && (
        <div style={{ marginTop: '16px' }}>
          <h3 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: '600' }}>
            Processed Video
          </h3>
          <video
            src={processedVideoUrl}
            controls
            style={{ width: '100%', maxWidth: '600px', borderRadius: '8px' }}
          />
        </div>
      )}
    </div>
  );
}