'use client';

import { useState, useRef, useEffect } from 'react';
import VideoUploader from '../components/VideoUploader';
import CharacterEditor, { type Character } from '../components/CharacterEditor';
import VideoProcessor from '../components/VideoProcessor';

export default function Home() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [characters, setCharacters] = useState<Character[]>([]);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleVideoUpload = (file: File) => {
    setVideoFile(file);
    
    // Clean up previous URL
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setCharacters([]); // Reset characters when new video is uploaded
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setVideoDuration(videoRef.current.duration);
    }
  };

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  return (
    <div className="container">
      <header style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h1 style={{ 
          fontSize: '32px', 
          fontWeight: 'bold', 
          color: 'white', 
          marginBottom: '8px',
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
        }}>
          Video Character Overlay
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '16px' }}>
          Upload a video and add animated characters on top
        </p>
      </header>

      <VideoUploader onVideoUpload={handleVideoUpload} />

      {videoUrl && (
        <div className="card">
          <h2 style={{ marginBottom: '16px', fontSize: '20px', fontWeight: '600' }}>
            Preview Video
          </h2>
          <div className="video-container">
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              onLoadedMetadata={handleLoadedMetadata}
              style={{ width: '100%', maxWidth: '800px', display: 'block' }}
            />
          </div>
        </div>
      )}

      {videoFile && videoRef.current && (
        <CharacterEditor
          videoElement={videoRef.current}
          characters={characters}
          onCharactersChange={setCharacters}
          videoDuration={videoDuration}
        />
      )}

      {videoFile && (
        <VideoProcessor
          videoFile={videoFile}
          characters={characters}
        />
      )}
    </div>
  );
}