import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSocket } from '../../contexts/SocketContext';
import { Monitor, MonitorOff, AlertCircle, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

interface ScreenShareProps {
  sessionId: string;
}

// Multiple STUN/TURN servers for reliability
const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
  iceCandidatePoolSize: 10,
};

export const ScreenShare: React.FC<ScreenShareProps> = ({ sessionId }) => {
  const { socket, isScreenSharing, setIsScreenSharing } = useSocket();
  const [error, setError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  // Use a ref for sharing state to avoid stale closures in event handlers
  const isSharingRef = useRef(false);

  // Keep the ref in sync with the state
  useEffect(() => {
    isSharingRef.current = isScreenSharing;
  }, [isScreenSharing]);

  // Check browser compatibility
  const checkCompatibility = () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia || !window.RTCPeerConnection) {
      setError('Screen sharing is not supported by this browser. Please use Chrome, Firefox, Edge, or Safari.');
      return false;
    }
    return true;
  };

  const cleanupPeer = useCallback((peerId: string) => {
    const pc = peersRef.current.get(peerId);
    if (pc) {
      pc.onicecandidate = null;
      pc.onconnectionstatechange = null;
      pc.oniceconnectionstatechange = null;
      pc.close();
      peersRef.current.delete(peerId);
    }
  }, []);

  const startShare = async () => {
    if (!checkCompatibility()) return;
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: 'always',
          frameRate: { ideal: 15, max: 30 },
        } as any,
        audio: false,
      });

      streamRef.current = stream;
      setIsScreenSharing(true);
      isSharingRef.current = true;
      socket?.emit('screen:start', { sessionId });

      // Handle native browser stop sharing button click
      stream.getVideoTracks()[0].onended = () => {
        stopShare();
      };

      toast.success('Screen sharing started!');
    } catch (err: any) {
      if (err.name === 'NotAllowedError') {
        toast.error('Permission denied to share screen.');
      } else if (err.name === 'NotReadableError') {
        toast.error('Screen capture source is not available.');
      } else if (err.name === 'AbortError') {
        // User cancelled the picker — not an error
      } else {
        toast.error('Failed to start screen sharing.');
        console.error('Screen share error:', err);
      }
      setIsScreenSharing(false);
      isSharingRef.current = false;
    }
  };

  const stopShare = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    peersRef.current.forEach((peer, id) => {
      peer.onicecandidate = null;
      peer.onconnectionstatechange = null;
      peer.oniceconnectionstatechange = null;
      peer.close();
    });
    peersRef.current.clear();
    setIsScreenSharing(false);
    isSharingRef.current = false;
    socket?.emit('screen:stop', { sessionId });
    toast.success('Screen sharing stopped.');
  }, [socket, sessionId, setIsScreenSharing]);

  useEffect(() => {
    if (!socket) return;

    // Listen for late joining students requesting screen offer
    const handleRequestOffer = async (data: { senderId: string }) => {
      const { senderId } = data;
      // Use ref instead of state to avoid stale closure
      if (!streamRef.current || !isSharingRef.current) return;

      // Clean up any existing peer connection for this student (reconnection case)
      cleanupPeer(senderId);

      try {
        const pc = new RTCPeerConnection(ICE_SERVERS);

        peersRef.current.set(senderId, pc);

        pc.onconnectionstatechange = () => {
          const state = pc.connectionState;
          console.log(`[ScreenShare] Peer ${senderId} connection state: ${state}`);
          if (state === 'disconnected' || state === 'failed' || state === 'closed') {
            cleanupPeer(senderId);
          }
        };

        pc.oniceconnectionstatechange = () => {
          const state = pc.iceConnectionState;
          console.log(`[ScreenShare] Peer ${senderId} ICE state: ${state}`);
          if (state === 'failed') {
            // Attempt ICE restart instead of silently failing
            console.warn(`[ScreenShare] ICE failed for ${senderId}, restarting...`);
            pc.restartIce();
          }
        };

        // Add screen share tracks to peer connection
        streamRef.current.getTracks().forEach(track => {
          pc.addTrack(track, streamRef.current!);
        });

        // Relay ICE candidates to the target student
        pc.onicecandidate = (event) => {
          if (event.candidate) {
            socket.emit('screen:ice-candidate', {
              sessionId,
              targetId: senderId,
              candidate: event.candidate.toJSON(),
            });
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        socket.emit('screen:offer', {
          sessionId,
          targetId: senderId,
          offer: pc.localDescription,
        });
      } catch (err) {
        console.error('Error creating offer for client:', senderId, err);
        cleanupPeer(senderId);
      }
    };

    const handleAnswer = async (data: { answer: RTCSessionDescriptionInit; senderId: string }) => {
      const pc = peersRef.current.get(data.senderId);
      if (pc && pc.signalingState === 'have-local-offer') {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        } catch (err) {
          console.error('Error setting remote description for', data.senderId, err);
        }
      }
    };

    const handleIceCandidate = async (data: { candidate: RTCIceCandidateInit; senderId: string }) => {
      const pc = peersRef.current.get(data.senderId);
      if (pc && pc.remoteDescription) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (err) {
          console.error('Error adding ICE candidate from', data.senderId, err);
        }
      }
    };

    socket.on('screen:request-offer', handleRequestOffer);
    socket.on('screen:answer', handleAnswer);
    socket.on('screen:ice-candidate', handleIceCandidate);

    return () => {
      socket.off('screen:request-offer', handleRequestOffer);
      socket.off('screen:answer', handleAnswer);
      socket.off('screen:ice-candidate', handleIceCandidate);
    };
  }, [socket, sessionId, cleanupPeer]);

  useEffect(() => {
    return () => {
      // Clean up on component unmount
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
          track.onended = null;
          track.stop();
        });
      }
      peersRef.current.forEach(peer => {
        peer.onicecandidate = null;
        peer.onconnectionstatechange = null;
        peer.oniceconnectionstatechange = null;
        peer.close();
      });
      peersRef.current.clear();
      setIsScreenSharing(false);
      isSharingRef.current = false;
    };
  }, [setIsScreenSharing]);

  if (error) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ff8389', fontSize: '0.875rem' }}>
        <AlertCircle size={16} />
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div>
      {isScreenSharing ? (
        <button
          onClick={stopShare}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            borderRadius: '10px',
            border: 'none',
            background: 'linear-gradient(135deg, #da1e28, #ff8389)',
            color: 'white',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(218, 30, 40, 0.25)',
          }}
        >
          <MonitorOff size={16} />
          Stop Sharing
        </button>
      ) : (
        <button
          onClick={startShare}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            borderRadius: '10px',
            border: 'none',
            background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
            color: 'white',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(15, 98, 254, 0.25)',
          }}
        >
          <Monitor size={16} />
          Share Screen
        </button>
      )}
    </div>
  );
};
