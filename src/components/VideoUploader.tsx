'use client';

import { useCallback, useState } from 'react';

interface VideoUploaderProps {
  onVideoUpload: (file: File) => void;
}

export default function VideoUploader({ onVideoUpload }: VideoUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('video/')) {
      alert('Please upload a video file');
      return;
    }

    // Check video duration (optional - for 10s limit)
    const video = document.createElement('video');
    video.preload = 'metadata';
    
    video.onloadedmetadata = () => {
      if (video.duration > 10) {
        alert('Please upload a video that is 10 seconds or shorter');
        return;
      }
      
      setUploading(false);
      onVideoUpload(file);
    };

    setUploading(true);
    video.src = URL.createObjectURL(file);
  };

  return (
    <div className="card">
      <h2 style={{ marginBottom: '16px', fontSize: '20px', fontWeight: '600' }}>
        Upload Video
      </h2>
      
      <div
        className={`upload-zone ${dragOver ? 'dragover' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => document.getElementById('video-input')?.click()}
      >
        {uploading ? (
          <div>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
            <p>Processing video...</p>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎬</div>
            <p style={{ fontSize: '16px', marginBottom: '8px' }}>
              Drop your video here or click to browse
            </p>
            <p style={{ fontSize: '14px', color: '#666' }}>
              Supports MP4, WebM, MOV • Max 10 seconds
            </p>
          </div>
        )}
      </div>

      <input
        id="video-input"
        type="file"
        accept="video/*"
        onChange={handleFileInput}
        style={{ display: 'none' }}
      />
    </div>
  );
}