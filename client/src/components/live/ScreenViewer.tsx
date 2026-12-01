import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSocket } from '../../contexts/SocketContext';
import { Play, Tv, Maximize, Minimize, RefreshCw, WifiOff } from 'lucide-react';

interface ScreenViewerProps {
  sessionId: string;
}

// Same ICE servers as the teacher for consistent NAT traversal
const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
  iceCandidatePoolSize: 10,
};

const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_BASE_DELAY = 1000; // ms

export const ScreenViewer: React.FC<ScreenViewerProps> = ({ sessionId }) => {
  const { socket, screenShareActive } = useSocket();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const [streamReceived, setStreamReceived] = useState(false);
  const [playRequested, setPlayRequested] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [connectionState, setConnectionState] = useState<string>('new');
  // Buffer ICE candidates that arrive before the remote description is set
  const iceCandidateBufferRef = useRef<RTCIceCandidateInit[]>([]);
  // Track the teacher's socket ID for correct ICE candidate routing
  const teacherSocketIdRef = useRef<string | null>(null);
  // Reconnection tracking
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Track if screen share is active via ref to avoid stale closures
  const screenShareActiveRef = useRef(false);

  useEffect(() => {
    screenShareActiveRef.current = screenShareActive;
  }, [screenShareActive]);

  const closeConnection = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.ontrack = null;
      pcRef.current.onicecandidate = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.oniceconnectionstatechange = null;
      pcRef.current.onsignalingstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    iceCandidateBufferRef.current = [];
    teacherSocketIdRef.current = null;
    setStreamReceived(false);
    setPlayRequested(false);
    setConnectionState('new');
  }, []);

  const initWebRTC = useCallback(() => {
    if (!socket) return;

    // Cleanup any existing connections
    closeConnection();

    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;
    iceCandidateBufferRef.current = [];

    pc.ontrack = (event) => {
      if (videoRef.current && event.streams[0]) {
        videoRef.current.srcObject = event.streams[0];
        setStreamReceived(true);
        setConnectionState('connected');
        reconnectAttemptsRef.current = 0; // Reset on successful connection

        // Listen for the stream ending (teacher stopped sharing while we're connected)
        event.streams[0].onremovetrack = () => {
          setStreamReceived(false);
          setConnectionState('disconnected');
        };
      }
    };

    // FIX: Send ICE candidates to the TEACHER, not back to ourselves
    pc.onicecandidate = (event) => {
      if (event.candidate && socket && teacherSocketIdRef.current) {
        socket.emit('screen:ice-candidate', {
          sessionId,
          targetId: teacherSocketIdRef.current,
          candidate: event.candidate.toJSON(),
        });
      }
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log(`[ScreenViewer] Connection state: ${state}`);
      setConnectionState(state);

      if (state === 'failed' || state === 'disconnected') {
        // Attempt reconnection with exponential backoff
        attemptReconnect();
      }
    };

    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      console.log(`[ScreenViewer] ICE connection state: ${state}`);
      if (state === 'failed') {
        // Try ICE restart first
        console.warn('[ScreenViewer] ICE failed, attempting restart...');
        try {
          pc.restartIce();
        } catch {
          attemptReconnect();
        }
      }
    };

    // Request the screen offer from the teacher
    socket.emit('screen:request-offer', { sessionId });
    setConnectionState('connecting');
  }, [socket, sessionId, closeConnection]);

  const attemptReconnect = useCallback(() => {
    if (!screenShareActiveRef.current) return;
    if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
      console.warn('[ScreenViewer] Max reconnection attempts reached');
      setConnectionState('failed');
      return;
    }

    const delay = RECONNECT_BASE_DELAY * Math.pow(2, reconnectAttemptsRef.current);
    reconnectAttemptsRef.current++;
    console.log(`[ScreenViewer] Reconnecting in ${delay}ms (attempt ${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS})`);

    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = setTimeout(() => {
      if (screenShareActiveRef.current) {
        initWebRTC();
      }
    }, delay);
  }, [initWebRTC]);

  const handleManualReconnect = useCallback(() => {
    reconnectAttemptsRef.current = 0;
    initWebRTC();
  }, [initWebRTC]);

  useEffect(() => {
    if (!socket) return;

    const handleOffer = async (data: { offer: RTCSessionDescriptionInit; senderId: string }) => {
      const pc = pcRef.current;
      if (!pc) return;

      // Store the teacher's socket ID for correct ICE candidate routing
      teacherSocketIdRef.current = data.senderId;

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        socket.emit('screen:answer', {
          sessionId,
          targetId: data.senderId,
          answer: pc.localDescription,
        });

        // FIX: Flush buffered ICE candidates now that remote description is set
        for (const candidate of iceCandidateBufferRef.current) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (err) {
            console.warn('[ScreenViewer] Failed to add buffered ICE candidate:', err);
          }
        }
        iceCandidateBufferRef.current = [];
      } catch (err) {
        console.error('Error handling screen offer:', err);
        attemptReconnect();
      }
    };

    const handleIceCandidate = async (data: { candidate: RTCIceCandidateInit }) => {
      const pc = pcRef.current;
      if (!pc) return;

      // FIX: Buffer ICE candidates if remote description hasn't been set yet
      if (!pc.remoteDescription) {
        iceCandidateBufferRef.current.push(data.candidate);
        return;
      }

      try {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      } catch (err) {
        console.warn('[ScreenViewer] Failed to add ICE candidate:', err);
      }
    };

    // FIX: Clean up WebRTC connection when teacher stops sharing
    const handleScreenStopped = () => {
      closeConnection();
    };

    socket.on('screen:offer', handleOffer);
    socket.on('screen:ice-candidate', handleIceCandidate);
    socket.on('screen:stopped', handleScreenStopped);

    if (screenShareActive) {
      initWebRTC();
    }

    return () => {
      socket.off('screen:offer', handleOffer);
      socket.off('screen:ice-candidate', handleIceCandidate);
      socket.off('screen:stopped', handleScreenStopped);
      closeConnection();
    };
  }, [socket, screenShareActive, sessionId, closeConnection, initWebRTC, attemptReconnect]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    document.addEventListener('mozfullscreenchange', handleFsChange);
    document.addEventListener('MSFullscreenChange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      document.removeEventListener('mozfullscreenchange', handleFsChange);
      document.removeEventListener('MSFullscreenChange', handleFsChange);
    };
  }, []);

  const handlePlayVideo = () => {
    if (videoRef.current) {
      videoRef.current.play().catch(e => console.log('Autoplay blocked:', e));
      setPlayRequested(true);
    }
  };

  const handleFullScreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(err => console.log(err));
    } else if (containerRef.current) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      } else if ((containerRef.current as any).webkitRequestFullscreen) {
        (containerRef.current as any).webkitRequestFullscreen();
      } else if ((containerRef.current as any).mozRequestFullScreen) {
        (containerRef.current as any).mozRequestFullScreen();
      } else if ((containerRef.current as any).msRequestFullscreen) {
        (containerRef.current as any).msRequestFullscreen();
      }
    }
  };

  if (!screenShareActive) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="card"
      style={{
        padding: 0,
        margin: isFullscreen ? 0 : '0 0 20px 0',
        overflow: 'hidden',
        background: '#0d1117',
        border: isFullscreen ? 'none' : '1px solid var(--border-color)',
        borderRadius: isFullscreen ? 0 : '16px',
        position: 'relative',
        width: isFullscreen ? '100vw' : '100%',
        height: isFullscreen ? '100vh' : 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 16px',
          borderBottom: '1px solid var(--border-color)',
          background: 'rgba(255,255,255,0.02)',
        }}
      >
        <Tv size={16} color="#0f62fe" />
        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          Teacher's Screen Stream
        </span>
        <span
          style={{
            marginLeft: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.75rem',
            fontWeight: 500,
            padding: '2px 8px',
            borderRadius: '12px',
            background: connectionState === 'connected'
              ? 'rgba(36, 161, 72, 0.15)'
              : connectionState === 'failed'
              ? 'rgba(218, 30, 40, 0.15)'
              : 'rgba(241, 194, 27, 0.15)',
            color: connectionState === 'connected'
              ? '#24a148'
              : connectionState === 'failed'
              ? '#da1e28'
              : '#f1c21b',
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: connectionState === 'connected'
                ? '#24a148'
                : connectionState === 'failed'
                ? '#da1e28'
                : '#f1c21b',
              display: 'inline-block',
              animation: connectionState === 'connecting' ? 'pulse 1.5s infinite' : 'none',
            }}
          />
          {connectionState === 'connected' ? 'Live Screen' :
           connectionState === 'connecting' ? 'Connecting...' :
           connectionState === 'failed' ? 'Connection Failed' : 'Connecting...'}
        </span>

        {connectionState === 'failed' && (
          <button
            onClick={handleManualReconnect}
            style={{
              marginLeft: 8,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '4px 10px',
              borderRadius: '6px',
              border: '1px solid rgba(15, 98, 254, 0.3)',
              background: 'rgba(15, 98, 254, 0.1)',
              color: '#78a9ff',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={12} />
            Reconnect
          </button>
        )}

        <button
          onClick={handleFullScreen}
          disabled={!streamReceived}
          style={{
            marginLeft: connectionState === 'failed' ? 4 : 12,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.75rem',
            fontWeight: 600,
            padding: '4px 10px',
            borderRadius: '6px',
            border: '1px solid var(--border-color)',
            background: 'rgba(255,255,255,0.03)',
            color: 'var(--text-primary)',
            cursor: streamReceived ? 'pointer' : 'not-allowed',
            opacity: streamReceived ? 1 : 0.5,
            transition: 'all 150ms ease',
          }}
          onMouseOver={(e) => { if (streamReceived) e.currentTarget.style.borderColor = 'var(--blue-60)'; }}
          onMouseOut={(e) => { if (streamReceived) e.currentTarget.style.borderColor = 'var(--border-color)'; }}
        >
          {isFullscreen ? <Minimize size={12} /> : <Maximize size={12} />}
          {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
        </button>
      </div>

      <div
        style={{
          position: 'relative',
          width: '100%',
          height: isFullscreen ? 'calc(100% - 49px)' : 'auto',
          paddingBottom: isFullscreen ? 0 : '56.25%', // 16:9 Aspect Ratio
          background: '#070a0e',
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted // Required for browser autoplay policy
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
        />

        {connectionState === 'failed' && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
              gap: 12,
              background: 'rgba(0,0,0,0.6)',
            }}
          >
            <WifiOff size={32} color="#da1e28" />
            <div style={{ color: '#da1e28', fontWeight: 600 }}>Connection Lost</div>
            <button
              onClick={handleManualReconnect}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
                color: 'white',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={14} />
              Reconnect
            </button>
          </div>
        )}

        {!streamReceived && connectionState !== 'failed' && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
              gap: 8,
            }}
          >
            <div className="animate-pulse" style={{ color: '#0f62fe' }}>Connecting stream...</div>
          </div>
        )}

        {streamReceived && !playRequested && (
          <button
            onClick={handlePlayVideo}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'rgba(15, 98, 254, 0.9)',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              cursor: 'pointer',
              boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
            }}
          >
            <Play size={24} style={{ marginLeft: 3 }} />
          </button>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0% { opacity: 0.4; }
          50% { opacity: 1; }
          100% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
};
export default ScreenViewer;
