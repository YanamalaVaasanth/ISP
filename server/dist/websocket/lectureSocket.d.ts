import { Server } from 'socket.io';
import { LiveSessionState } from '../types/index.js';
export declare function initializeWebSocket(io: Server): void;
export declare function getSessionState(sessionId: string): LiveSessionState | undefined;
