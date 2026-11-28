import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  ChevronDown,
  ThumbsUp,
  ThumbsDown,
  Download,
  ListPlus,
  MoreHorizontal,
  Send,
  X,
  Play,
  Pause,
  Maximize2,
  PictureInPicture2,
  SkipForward,
  Volume2,
  VolumeX,
  GripHorizontal,
  Shuffle,
  Bell,
  Repeat,
  Check,
  Calendar,
  FileText,
  Sparkles,
  ExternalLink,
  Share2,
  Languages,
  Globe,
  Zap,
  Server,
  Copy,
  RotateCcw,
  Radio,
  AlertCircle,
  RefreshCw,
  Smartphone,
  Bot,
  Activity,
  Cpu,
  Layers
} from 'lucide-react';
import Hls from 'hls.js';
import { Track, RealtimeComment } from '../types';
import { extractYouTubeId, decodeHtmlEntities } from '../utils/youtube';
import { getChannelAvatar, getFallbackChannelAvatar } from '../utils/channelLogos';
import { subscribeToVideoComments, postRealtimeComment, toggleCommentLike } from '../utils/realtimeComments';
import { isLaxmiPujaActive } from '../utils/festivalUtils';
import { INDIAN_LANGUAGES, IndianLanguage, getIndianLanguageById } from '../data/indianLanguages';
import { VideoLanguageTranslatorModal } from './VideoLanguageTranslatorModal';
import { VideoLiveTranslationHUD } from './VideoLiveTranslationHUD';
import { stopSpeechSynthesis } from '../utils/speechTranslator';
interface IPTVOrgStream {
  channel?: string;
  title?: string;
  url: string;
  quality?: string;
}


export interface YouTubeStandardWebPlayerProps {
  isOpen: boolean;
  isMiniPlayerVisible?: boolean;
  track: Track | null;
  isPlaying: boolean;
  onSetPlaying?: (playing: boolean) => void;
  onClose: () => void;
  onMinimizeToMiniPlayer?: () => void;
  onExpandToFullPlayer?: () => void;
  onDismissMiniPlayer?: () => void;
  onTogglePlay?: () => void;
  onPlayTrack: (track: Track) => void;
  onNextTrack?: (trackList?: Track[]) => void;
  onPrevTrack?: () => void;
  volume?: number;
  onVolumeChange?: (vol: number) => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onOpenAddToPlaylist?: (track: Track) => void;
  onDownload?: (track: Track) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (track: Track) => void;
  isSubscribed?: boolean;
  onToggleSubscribe?: (channel: string) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  allTracks?: Track[];
  darkMode?: boolean;
  accentThemeId?: string;
  user?: any;
  userName?: string;
  isAutoplayUpNext?: boolean;
  onToggleAutoplayUpNext?: (enabled?: boolean) => void;
}

// True Fisher-Yates array shuffle
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const YouTubeStandardWebPlayer: React.FC<YouTubeStandardWebPlayerProps> = ({
  isOpen,
  isMiniPlayerVisible = true,
  track,
  isPlaying = false,
  onSetPlaying,
  onClose,
  onMinimizeToMiniPlayer,
  onExpandToFullPlayer,
  onDismissMiniPlayer,
  onTogglePlay,
  onPlayTrack,
  onNextTrack,
  volume = 100,
  isMuted = false,
  onToggleMute,
  onOpenAddToPlaylist,
  onDownload,
  isFavorite = false,
  onToggleFavorite,
  isSubscribed = false,
  onToggleSubscribe,
  onShowToast,
  allTracks = [],
  user,
  userName = 'Bikash Jana',
  isAutoplayUpNext = true,
  onToggleAutoplayUpNext
}) => {
  // Engagement and Player Configuration States
  const [likesCount, setLikesCount] = useState<number>(87);
  const [hasLiked, setHasLiked] = useState<boolean>(isFavorite);
  const [hasDisliked, setHasDisliked] = useState<boolean>(false);
  const [isLooping, setIsLooping] = useState<boolean>(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState<boolean>(false);
  const [isCommentsExpanded, setIsCommentsExpanded] = useState<boolean>(false);
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const [showHighlightsSheet, setShowHighlightsSheet] = useState<boolean>(false);
  const [selectedQuality, setSelectedQuality] = useState<string>('144p');
  const [showDescriptionDrawer, setShowDescriptionDrawer] = useState<boolean>(false);
  const [showTranscript, setShowTranscript] = useState<boolean>(false);
  const [videoSummary, setVideoSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState<boolean>(false);
  const isLaxmiPuja = isLaxmiPujaActive();

  // Real-Time Speech Translator State (Indian & Regional Languages)
  const [showLanguageTranslatorModal, setShowLanguageTranslatorModal] = useState<boolean>(false);
  const [isLanguageTranslatorActive, setIsLanguageTranslatorActive] = useState<boolean>(false);
  const [selectedLanguage, setSelectedLanguage] = useState<IndianLanguage>(() => {
    try {
      const saved = localStorage.getItem('aura_video_target_language');
      return saved ? getIndianLanguageById(saved) : getIndianLanguageById('hi');
    } catch {
      return getIndianLanguageById('hi');
    }
  });
  const [isVoiceDubbingEnabled, setIsVoiceDubbingEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('aura_video_voice_dubbing');
      return saved !== 'false';
    } catch {
      return true;
    }
  });
  const [playbackSeconds, setPlaybackSeconds] = useState<number>(0);

  // Modern Mini Player Layout Mode: 'dock' (YouTube/iOS liquid glass bottom dock bar) vs 'pip' (floating Picture-in-Picture card)
  const [miniPlayerLayout, setMiniPlayerLayout] = useState<'dock' | 'pip'>(() => {
    try {
      const saved = localStorage.getItem('aura_mini_player_layout');
      return (saved as 'dock' | 'pip') || 'dock';
    } catch {
      return 'dock';
    }
  });

  const handleToggleMiniLayout = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const next = miniPlayerLayout === 'dock' ? 'pip' : 'dock';
    setMiniPlayerLayout(next);
    try {
      localStorage.setItem('aura_mini_player_layout', next);
    } catch {}
    queueMicrotask(() => {
      onShowToast?.(
        next === 'pip'
          ? 'Switched to Floating Picture-in-Picture (PiP) Window'
          : 'Switched to Docked Liquid Glass Mini Player Bar',
        'info'
      );
    });
  };

  // Playback timer for synchronized live speech translation pacing
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setPlaybackSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Reset playback timer and enforce lowest 144p quality on every new video played
  useEffect(() => {
    setPlaybackSeconds(0);
    setSelectedQuality('144p');
    stopSpeechSynthesis();
  }, [track?.id]);

  const handleSelectLanguage = (lang: IndianLanguage) => {
    setSelectedLanguage(lang);
    setIsLanguageTranslatorActive(true);
    try {
      localStorage.setItem('aura_video_target_language', lang.id);
    } catch {}
    queueMicrotask(() => {
      onShowToast?.(`Real-time speech translation: Speaking in ${lang.nativeName} (${lang.name}) 🗣️`, 'success');
    });
  };

  const handleToggleVoiceDubbing = () => {
    const next = !isVoiceDubbingEnabled;
    setIsVoiceDubbingEnabled(next);
    try {
      localStorage.setItem('aura_video_voice_dubbing', String(next));
    } catch {}
    queueMicrotask(() => {
      onShowToast?.(
        next 
          ? `🔊 Voice Dubbing ON: Translating and speaking in ${selectedLanguage.nativeName} aloud` 
          : '🔇 Voice Dubbing Muted: Showing Subtitles Only', 
        'info'
      );
    });
  };

  // Recommendations and Queue State
  const [relatedTracks, setRelatedTracks] = useState<Track[]>([]);
  const [randomQueue, setRandomQueue] = useState<Track[]>([]);

  // Real-time Comments State
  const [commentText, setCommentText] = useState<string>('');
  const [realtimeComments, setRealtimeComments] = useState<RealtimeComment[]>([]);
  const [isSubmittingComment, setIsSubmittingComment] = useState<boolean>(false);

  const mainScrollRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);

  // Send postMessage commands to YouTube iframe API for instant zero-reload play/pause/mute & 720p HD quality
  const sendIframeCommand = useCallback((command: 'playVideo' | 'pauseVideo' | 'mute' | 'unMute') => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: command, args: [] }),
        '*'
      );
    } catch {}
  }, []);

  // Enforce YouTube IFrame API playback quality (defaults to 'tiny' = 144p lowest quality)
  const applyIframeQuality = useCallback((qualityLabel: string = '144p') => {
    const qMap: Record<string, string> = {
      '144p': 'tiny',
      '240p': 'small',
      '360p': 'medium',
      '480p': 'large',
      '720p': 'hd720',
      '1080p': 'hd1080',
    };
    const ytCode = qMap[qualityLabel] || 'tiny';
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: 'setPlaybackQualityRange', args: [ytCode, ytCode] }),
        '*'
      );
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: 'setPlaybackQuality', args: [ytCode] }),
        '*'
      );
    } catch {}
  }, []);

  const selectedQualityRef = useRef<string>(selectedQuality);
  selectedQualityRef.current = selectedQuality;

  // Track whether playback has ever been initiated so switching Full <-> Mini never resets or reloads the iframe
  const hasSessionStartedPlaybackRef = useRef<boolean>(false);
  if (isPlaying || isOpen) {
    hasSessionStartedPlaybackRef.current = true;
  }

  // Listen to YouTube IFrame API state changes so native play/pause inside iframe stays synced & 720p HD quality is enforced
  useEffect(() => {
    const handleYouTubeMessage = (event: MessageEvent) => {
      if (!event.origin.includes('youtube')) return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!data) return;
        if (data.event === 'onReady') {
          applyIframeQuality(selectedQualityRef.current);
        }
        const playerState =
          data.event === 'onStateChange'
            ? data.info
            : data.event === 'infoDelivery' && typeof data.info?.playerState === 'number'
              ? data.info.playerState
              : undefined;
        if (playerState === 1 || playerState === 3) {
          applyIframeQuality(selectedQualityRef.current);
        }
        if (playerState === 1) {
          hasSessionStartedPlaybackRef.current = true;
          onSetPlaying?.(true);
        } else if (playerState === 2) {
          onSetPlaying?.(false);
        }
      } catch {}
    };
    window.addEventListener('message', handleYouTubeMessage);
    return () => window.removeEventListener('message', handleYouTubeMessage);
  }, [onSetPlaying, applyIframeQuality]);

  useEffect(() => {
    setHasLiked(isFavorite);
  }, [isFavorite]);

  // Detect whether current track is an HLS live stream or YouTube video
  const isHlsStream = Boolean(
    track?.hlsStreamUrl ||
    track?.streamType === 'hls' ||
    (track?.id && track.id.includes('.m3u8')) ||
    ((track as any)?.youtubeUrl && (track as any)?.youtubeUrl.includes('.m3u8'))
  );

  const initialHlsUrl = track?.hlsStreamUrl || 
    ((track as any)?.youtubeUrl?.includes('.m3u8') ? (track as any).youtubeUrl : '') || 
    (track?.id?.includes('.m3u8') ? track.id : '');

  // Compile all available stream mirrors for live TV failover and server switching
  const allStreams = useMemo<IPTVOrgStream[]>(() => {
    if (!isHlsStream) return [];
    const list: IPTVOrgStream[] = track?.availableStreams && Array.isArray(track.availableStreams) 
      ? [...track.availableStreams] 
      : [];
    if (initialHlsUrl && !list.some(s => s.url === initialHlsUrl)) {
      list.unshift({
        channel: track?.channel || 'Live TV',
        title: `${track?.channel || 'Live TV'} (Primary Server)`,
        url: initialHlsUrl,
        quality: '144p Data Saver'
      });
    }
    return list;
  }, [isHlsStream, track?.availableStreams, initialHlsUrl, track?.channel]);

  const [activeStreamIndex, setActiveStreamIndex] = useState<number>(0);
  const [hlsLoading, setHlsLoading] = useState<boolean>(false);
  const [hlsError, setHlsError] = useState<string | null>(null);
  const [showServerMenu, setShowServerMenu] = useState<boolean>(false);
  const [isCopiedStream, setIsCopiedStream] = useState<boolean>(false);

  // Android Jetpack Media3 (ExoPlayer) Player Engine State
  const [iptvEngine, setIptvEngine] = useState<'media3' | 'hls'>(() => {
    try {
      const saved = localStorage.getItem('aura_iptv_engine');
      return (saved as 'media3' | 'hls') || 'media3';
    } catch {
      return 'media3';
    }
  });

  const [isMedia3HudOpen, setIsMedia3HudOpen] = useState<boolean>(false);
  const [media3Stats, setMedia3Stats] = useState<{
    liveLag: string;
    bufferLength: string;
    bitrate: string;
    wakeLock: boolean;
  }>({
    liveLag: '1.2s',
    bufferLength: '3.5s',
    bitrate: '144p Data Saver',
    wakeLock: false
  });

  const handleToggleIptvEngine = (engine?: 'media3' | 'hls') => {
    const next = engine || (iptvEngine === 'media3' ? 'hls' : 'media3');
    setIptvEngine(next);
    try {
      localStorage.setItem('aura_iptv_engine', next);
    } catch {}
    onShowToast?.(
      next === 'media3'
        ? '🤖 Switched to Android Jetpack Media3 (ExoPlayer) Engine'
        : '⚡ Switched to Standard HLS.js Player Engine',
      'info'
    );
  };

  const handleOpenInAndroidMedia3 = () => {
    if (!activeHlsUrl) return;
    const intentUri = `intent:${activeHlsUrl}#Intent;action=android.intent.action.VIEW;type=video/*;end`;
    try {
      window.location.href = intentUri;
      onShowToast?.('Launching in external Android Media3 / ExoPlayer...', 'info');
    } catch {
      navigator.clipboard?.writeText(activeHlsUrl);
      onShowToast?.('Copied stream URL for Android Media3', 'info');
    }
  };

  const handleCopyMedia3Kotlin = () => {
    const snippet = `// Android Jetpack Media3 (ExoPlayer 1.3.1)
// Channel: ${track?.channel || 'Live TV'}
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView

val player = ExoPlayer.Builder(context).build().apply {
    val mediaItem = MediaItem.fromUri("${activeHlsUrl}")
    setMediaItem(mediaItem)
    prepare()
    playWhenReady = true
}
playerView.player = player
playerView.keepScreenOn = true`;
    navigator.clipboard?.writeText(snippet);
    onShowToast?.('Copied Android Media3 Kotlin code to clipboard!', 'success');
  };

  const handleCopyMedia3Dependencies = () => {
    const gradle = `// Android Jetpack Media3 (ExoPlayer)
implementation("androidx.media3:media3-exoplayer:1.3.1")
implementation("androidx.media3:media3-exoplayer-hls:1.3.1")
implementation("androidx.media3:media3-ui:1.3.1")
implementation("androidx.media3:media3-session:1.3.1")`;
    navigator.clipboard?.writeText(gradle);
    onShowToast?.('Copied Media3 Gradle dependencies!', 'success');
  };

  // Auto-failover counter
  const failoverAttemptsRef = useRef<number>(0);
  const hlsVideoRef = useRef<HTMLVideoElement | null>(null);
  const hlsInstanceRef = useRef<Hls | null>(null);

  const activeHlsStream = allStreams[activeStreamIndex] || { url: initialHlsUrl, title: 'Primary Server' };
  const activeHlsUrl = activeHlsStream?.url || initialHlsUrl;

  // Reset stream index & errors on track change
  useEffect(() => {
    setActiveStreamIndex(0);
    failoverAttemptsRef.current = 0;
    setHlsError(null);
    setShowServerMenu(false);
  }, [track?.id]);

  // Screen WakeLock: Emulate Android Jetpack Media3 PlayerView.keepScreenOn = true
  useEffect(() => {
    let wakeLock: any = null;
    let isCancelled = false;

    if (isHlsStream && isPlaying && iptvEngine === 'media3' && 'wakeLock' in navigator) {
      (navigator as any).wakeLock?.request('screen')
        .then((lock: any) => {
          if (!isCancelled) {
            wakeLock = lock;
            setMedia3Stats(prev => ({ ...prev, wakeLock: true }));
          } else {
            lock.release().catch(() => {});
          }
        })
        .catch(() => {
          setMedia3Stats(prev => ({ ...prev, wakeLock: false }));
        });
    } else {
      setMedia3Stats(prev => ({ ...prev, wakeLock: false }));
    }

    return () => {
      isCancelled = true;
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, [isHlsStream, isPlaying, iptvEngine]);

  // Media3 MediaSession synchronization
  useEffect(() => {
    if (!isHlsStream || !track || !('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.channel || 'IPTV-Org Live TV',
        album: iptvEngine === 'media3' ? 'Android Jetpack Media3 (ExoPlayer)' : 'IPTV-Org Live Stream',
        artwork: [
          {
            src: track.thumbnail || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=512',
            sizes: '512x512',
            type: 'image/jpeg'
          }
        ]
      });

      navigator.mediaSession.setActionHandler('play', () => {
        onSetPlaying?.(true);
        hlsVideoRef.current?.play().catch(() => {});
      });

      navigator.mediaSession.setActionHandler('pause', () => {
        onSetPlaying?.(false);
        hlsVideoRef.current?.pause();
      });

      navigator.mediaSession.setActionHandler('stop', () => {
        onSetPlaying?.(false);
        hlsVideoRef.current?.pause();
      });
    } catch {}
  }, [isHlsStream, track, iptvEngine, onSetPlaying]);

  // Media3 Live stream buffer & latency monitor
  useEffect(() => {
    if (!isHlsStream || !isPlaying) return;

    const interval = setInterval(() => {
      const video = hlsVideoRef.current;
      const hls = hlsInstanceRef.current;
      if (video) {
        let bufLen = 0;
        try {
          if (video.buffered && video.buffered.length > 0) {
            bufLen = Math.max(0, video.buffered.end(video.buffered.length - 1) - video.currentTime);
          }
        } catch {}

        let lag = '1.2s';
        if (hls && typeof hls.liveSyncPosition === 'number' && hls.liveSyncPosition > 0) {
          const diff = Math.max(0, hls.liveSyncPosition - video.currentTime);
          lag = `${diff.toFixed(1)}s`;
        } else if (video.duration && isFinite(video.duration)) {
          const diff = Math.max(0, video.duration - video.currentTime);
          lag = `${diff.toFixed(1)}s`;
        }

        setMedia3Stats(prev => ({
          ...prev,
          bufferLength: `${bufLen.toFixed(1)}s`,
          liveLag: lag
        }));
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [isHlsStream, isPlaying]);

  // HLS.js Lifecycle: initialize live video stream with low-latency & 144p data saver level
  useEffect(() => {
    if (!isHlsStream || !activeHlsUrl) return;

    setHlsLoading(true);
    setHlsError(null);

    const video = hlsVideoRef.current;
    if (!video) return;

    video.volume = (volume ?? 100) / 100;
    video.muted = isMuted;

    if (Hls.isSupported()) {
      if (hlsInstanceRef.current) {
        hlsInstanceRef.current.destroy();
        hlsInstanceRef.current = null;
      }

      // Android Media3 ExoPlayer Profile Tuning with Extreme Data Saver
      const isMedia3 = iptvEngine === 'media3';
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 5,
        maxBufferLength: 4,
        maxMaxBufferLength: 8,
        maxBufferSize: 15 * 1000 * 1000, // 15MB max buffer cap
        maxBufferHole: 0.5,
        liveSyncDurationCount: 2,
        liveMaxLatencyDurationCount: 3,
        startLevel: 0 // Enforce lowest 144p data saver resolution
      });
      hls.autoLevelCapping = 0; // Strictly enforce capping to 144p lowest level
      hlsInstanceRef.current = hls;

      hls.loadSource(activeHlsUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setHlsLoading(false);
        failoverAttemptsRef.current = 0;
        // Strictly lock to 144p lowest video quality level
        try {
          if (hls.levels && hls.levels.length > 0) {
            hls.currentLevel = 0;
            hls.autoLevelCapping = 0;
            hls.loadLevel = 0;
          }
        } catch {}

        // User instruction: Do not play live tv videos automatically unless isPlaying is true
        if (isPlaying) {
          video.play().catch(() => {});
        }
      });

      hls.on(Hls.Events.LEVEL_LOADED, () => {
        try {
          if (hls.autoLevelCapping !== 0 && hls.levels && hls.levels.length > 0) {
            hls.autoLevelCapping = 0;
            hls.currentLevel = 0;
          }
        } catch {}
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          console.warn('HLS Fatal Error in Unified Web Player:', data.type, data.details);
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            // Attempt auto-failover across all available stream mirrors
            if (allStreams.length > 1 && failoverAttemptsRef.current < allStreams.length - 1) {
              failoverAttemptsRef.current += 1;
              const nextIndex = (activeStreamIndex + 1) % allStreams.length;
              setActiveStreamIndex(nextIndex);
              onShowToast?.(`Switching to backup live mirror (${nextIndex + 1}/${allStreams.length})...`, 'info');
              return;
            }
            hls.startLoad();
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            setHlsLoading(false);
            setHlsError('Live broadcast temporarily unavailable. Select another mirror or retry.');
            hls.destroy();
            hlsInstanceRef.current = null;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native Apple Safari / iOS HLS
      video.src = activeHlsUrl;
      const handleMetadata = () => {
        setHlsLoading(false);
        if (isPlaying) {
          video.play().catch(() => {});
        }
      };
      const handleError = () => {
        setHlsLoading(false);
        setHlsError('Native HLS stream error');
      };
      video.addEventListener('loadedmetadata', handleMetadata);
      video.addEventListener('error', handleError);

      return () => {
        video.removeEventListener('loadedmetadata', handleMetadata);
        video.removeEventListener('error', handleError);
      };
    } else {
      setHlsLoading(false);
      setHlsError('HLS streaming not supported on this browser');
    }

    return () => {
      if (hlsInstanceRef.current) {
        hlsInstanceRef.current.destroy();
        hlsInstanceRef.current = null;
      }
    };
  }, [isHlsStream, activeHlsUrl, allStreams.length, iptvEngine]);

  // Synchronize HLS video element playback with isPlaying state
  useEffect(() => {
    if (!isHlsStream) return;
    const video = hlsVideoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isHlsStream, isPlaying]);

  // Synchronize HLS video element volume and mute
  useEffect(() => {
    if (!isHlsStream) return;
    const video = hlsVideoRef.current;
    if (!video) return;
    video.volume = (volume ?? 100) / 100;
    video.muted = isMuted;
  }, [isHlsStream, volume, isMuted]);

  // Synchronize play/pause state from HLS video events to app state
  useEffect(() => {
    const video = hlsVideoRef.current;
    if (!video || !isHlsStream) return;

    const handlePlay = () => onSetPlaying?.(true);
    const handlePause = () => onSetPlaying?.(false);
    const handleWaiting = () => setHlsLoading(true);
    const handlePlaying = () => setHlsLoading(false);

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('waiting', handleWaiting);
    video.addEventListener('playing', handlePlaying);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('waiting', handleWaiting);
      video.removeEventListener('playing', handlePlaying);
    };
  }, [isHlsStream, onSetPlaying]);

  // Video ID and verified Metadata
  const videoId = isHlsStream ? '' : extractYouTubeId(track?.id || (track as any)?.youtubeUrl || '');
  const activeVideoId = videoId || (track?.id && track.id.length === 11 && !isHlsStream ? track.id : '');
  const title = decodeHtmlEntities(track?.title || (isHlsStream ? 'Live TV Broadcast' : 'YouTube Video'));
  const channel = decodeHtmlEntities(track?.channel || track?.artist || 'Live Channel');
  const channelHandle = `@${channel.toLowerCase().replace(/[^a-z0-9]/g, '') || 'channel'}`;
  const rawViews = isHlsStream ? (track?.views || 'Live Broadcast') : (track?.views || '3.1K views');
  const viewsFormatted = isHlsStream ? rawViews : (rawViews.toLowerCase().includes('view') ? rawViews : `${rawViews} views`);
  const timeAgo = isHlsStream ? 'Live Now' : (track?.publishedTime || '2h ago');
  const userInitial = (user?.displayName?.[0] || userName?.[0] || 'B').toUpperCase();

  // Lock initial autoplay per videoId so toggling isPlaying or switching Full <-> Mini NEVER changes iframeSrc!
  const videoAutoPlayMapRef = useRef<Record<string, number>>({});
  if (activeVideoId && videoAutoPlayMapRef.current[activeVideoId] === undefined) {
    videoAutoPlayMapRef.current[activeVideoId] = isPlaying ? 1 : 0;
  }

  // Embed source — defaults to vq=tiny (144p lowest data saver quality) and strictly depends ONLY on activeVideoId and isLooping
  const iframeSrc = useMemo(() => {
    if (isHlsStream || !activeVideoId) return '';
    const autoPlayVal = videoAutoPlayMapRef.current[activeVideoId] ?? 0;
    const loopVal = isLooping ? `&loop=1&playlist=${activeVideoId}` : '';
    return `https://www.youtube-nocookie.com/embed/${activeVideoId}?autoplay=${autoPlayVal}&vq=tiny&enablejsapi=1&rel=0&playsinline=1&controls=1&modestbranding=1${loopVal}`;
  }, [isHlsStream, activeVideoId, isLooping]);

  // Whenever isPlaying changes from external button click, command the live iframe without reloading it
  const prevIsPlayingRef = useRef<boolean>(isPlaying);
  useEffect(() => {
    if (prevIsPlayingRef.current !== isPlaying) {
      prevIsPlayingRef.current = isPlaying;
      if (!isHlsStream) {
        sendIframeCommand(isPlaying ? 'playVideo' : 'pauseVideo');
      }
    }
  }, [isPlaying, isHlsStream, sendIframeCommand]);

  // Ensure continuous uninterrupted playback when switching between Full Video Player and Mini Video Player
  const prevIsOpenRef = useRef<boolean>(isOpen);
  useEffect(() => {
    if (prevIsOpenRef.current !== isOpen) {
      prevIsOpenRef.current = isOpen;
      if (isPlaying) {
        if (isHlsStream) {
          hlsVideoRef.current?.play().catch(() => {});
          const timer = setTimeout(() => {
            hlsVideoRef.current?.play().catch(() => {});
          }, 120);
          return () => clearTimeout(timer);
        } else {
          sendIframeCommand('playVideo');
          // Follow-up command after layout transition to prevent any browser iframe pause on resize
          const timer = setTimeout(() => {
            sendIframeCommand('playVideo');
          }, 120);
          return () => clearTimeout(timer);
        }
      }
    }
  }, [isOpen, isPlaying, isHlsStream, sendIframeCommand]);

  // Queue generator
  const generateEndlessQueue = useCallback((baseTracks: Track[], currentTrackId?: string): Track[] => {
    const filtered = baseTracks.filter(t => t.id !== currentTrackId);
    if (filtered.length === 0) return [];
    const firstBatch = shuffleArray(filtered);
    let fullQueue = [...firstBatch];
    if (fullQueue.length < 20) {
      const secondBatch = shuffleArray(filtered).map((t, idx) => ({
        ...t,
        id: `${t.id}_stream_${idx}`
      }));
      fullQueue = [...fullQueue, ...secondBatch];
    }
    return fullQueue;
  }, []);

  // Fetch recommendations
  useEffect(() => {
    if (!track || !isOpen) return;
    let isMounted = true;

    const fetchRelated = async () => {
      let fetched: Track[] = [];
      try {
        const res = await fetch('/api/music/recommendations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trackTitle: track.title, channel: track.channel })
        });
        const data = await res.json();
        if (data.tracks && data.tracks.length > 0) {
          fetched = data.tracks.filter((t: Track) => t.id !== track.id);
        }
      } catch {}

      if (!isMounted) return;

      const combinedPool = [
        ...fetched,
        ...allTracks.filter(t => t.id !== track.id)
      ];

      setRelatedTracks(fetched);
      setRandomQueue(generateEndlessQueue(combinedPool, track.id));
    };

    fetchRelated();

    return () => {
      isMounted = false;
    };
  }, [track, isOpen, allTracks, generateEndlessQueue]);

  // Real-time comments listener
  useEffect(() => {
    if (!track?.id || !isOpen) return;

    const unsubscribe = subscribeToVideoComments(track.id, (comments) => {
      setRealtimeComments(comments);
    });

    return () => {
      unsubscribe();
    };
  }, [track?.id, isOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onTogglePlay?.();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        onToggleMute?.();
      } else if (e.key.toLowerCase() === 'i' || e.key.toLowerCase() === 'escape') {
        e.preventDefault();
        if (onMinimizeToMiniPlayer) onMinimizeToMiniPlayer();
        else onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onTogglePlay, onToggleMute, onMinimizeToMiniPlayer, onClose]);

  const handleToggleLike = () => {
    if (hasLiked) {
      setHasLiked(false);
      setLikesCount(prev => Math.max(0, prev - 1));
      if (track && onToggleFavorite) onToggleFavorite(track);
      onShowToast?.('Removed from Liked videos', 'info');
    } else {
      setHasLiked(true);
      setHasDisliked(false);
      setLikesCount(prev => prev + 1);
      if (track && onToggleFavorite) onToggleFavorite(track);
      onShowToast?.('Added to Liked videos 👍', 'success');
    }
  };

  const handleToggleDislike = () => {
    if (hasDisliked) {
      setHasDisliked(false);
    } else {
      setHasDisliked(true);
      if (hasLiked) {
        setHasLiked(false);
        setLikesCount(prev => Math.max(0, prev - 1));
      }
      onShowToast?.('Disliked feedback recorded', 'info');
    }
  };

  const handleShare = async () => {
    const shareUrl = `https://youtu.be/${activeVideoId}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Watch "${title}" on Ai Music Stream`,
          url: shareUrl
        });
        onShowToast?.('Shared successfully!', 'success');
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      onShowToast?.('Video link copied to clipboard! 📋', 'success');
    } catch {
      onShowToast?.(shareUrl, 'info');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !track?.id || isSubmittingComment) return;

    setIsSubmittingComment(true);
    const newComment = await postRealtimeComment(
      track.id,
      commentText.trim(),
      {
        displayName: user?.displayName || userName || 'Music Enthusiast',
        photoURL: user?.photoURL
      }
    );

    if (newComment) {
      setRealtimeComments(prev => [newComment, ...prev]);
      setCommentText('');
      onShowToast?.('Comment published!', 'success');
    } else {
      onShowToast?.('Failed to submit comment. Try again.', 'error');
    }
    setIsSubmittingComment(false);
  };

  const handleToggleLikeComment = async (commentId: string) => {
    if (!track?.id) return;
    const updatedLikes = await toggleCommentLike(track.id, commentId);
    setRealtimeComments(prev =>
      prev.map(c => c.id === commentId ? { ...c, likes: updatedLikes } : c)
    );
  };

  const formatTimeAgo = (timestamp: number) => {
    const diffSec = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  if (!track || (!isOpen && !isMiniPlayerVisible)) return null;

  const displayCommentsCount = realtimeComments.length > 0 ? realtimeComments.length : 3;

  const handleMiniTogglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    hasSessionStartedPlaybackRef.current = true;
    if (isHlsStream) {
      const video = hlsVideoRef.current;
      if (video) {
        if (video.paused) {
          video.play().catch(() => {});
          onSetPlaying?.(true);
        } else {
          video.pause();
          onSetPlaying?.(false);
        }
      } else {
        onTogglePlay?.();
      }
    } else {
      if (isPlaying) {
        sendIframeCommand('pauseVideo');
      } else {
        sendIframeCommand('playVideo');
      }
      onTogglePlay?.();
    }
  };

  const handleMiniToggleMute = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isHlsStream) {
      const video = hlsVideoRef.current;
      if (video) {
        video.muted = !isMuted;
      }
    } else {
      if (isMuted) {
        sendIframeCommand('unMute');
      } else {
        sendIframeCommand('mute');
      }
    }
    onToggleMute?.();
  };

  const handleExpandFromMini = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    hasSessionStartedPlaybackRef.current = true;
    if (isHlsStream) {
      hlsVideoRef.current?.play().catch(() => {});
    } else {
      sendIframeCommand('playVideo');
    }
    onSetPlaying?.(true);
    if (onExpandToFullPlayer) {
      onExpandToFullPlayer();
    }
  };

  const handleMinimizeFromFull = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    // Keep playing continuously when minimizing to mini player
    if (isPlaying || hasSessionStartedPlaybackRef.current) {
      if (isHlsStream) {
        hlsVideoRef.current?.play().catch(() => {});
      } else {
        sendIframeCommand('playVideo');
      }
    }
    if (onMinimizeToMiniPlayer) {
      onMinimizeToMiniPlayer();
    } else {
      onClose();
    }
  };

  return (
    <div
      style={
        !isOpen && miniPlayerLayout === 'dock'
          ? { bottom: 'calc(var(--bottom-dock-offset, 68px) + 2px)' }
          : undefined
      }
      className={
        isOpen
          ? 'fixed inset-0 z-50 overflow-hidden select-none font-sans bg-[#0f0f0f] text-white flex flex-col transform-gpu'
          : miniPlayerLayout === 'pip'
            ? 'fixed bottom-20 right-3 sm:bottom-6 sm:right-6 z-40 select-none w-[288px] sm:w-[324px] rounded-3xl bg-white/85 dark:bg-zinc-950/90 backdrop-blur-3xl border border-white/60 dark:border-white/20 shadow-2xl overflow-hidden flex flex-col pointer-events-auto transform-gpu transition-all duration-200 ring-1 ring-black/5 dark:ring-white/10'
            : 'fixed bottom-[68px] sm:bottom-[76px] left-2.5 right-2.5 sm:left-auto sm:right-6 sm:w-[460px] z-40 select-none rounded-2xl sm:rounded-3xl bg-white/85 dark:bg-[#121218]/92 backdrop-blur-3xl border border-white/70 dark:border-white/15 shadow-[0_12px_38px_rgba(0,0,0,0.18),inset_0_1px_1.5px_rgba(255,255,255,0.85)] dark:shadow-[0_18px_50px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,255,255,0.15)] overflow-hidden flex flex-col pointer-events-auto transform-gpu transition-all duration-200'
      }
    >
      {/* ========================================================================= */}
      {/* 0. FLOATING PIP HEADER BAR (Visible only in Floating PiP Mode)            */}
      {/* ========================================================================= */}
      <div
        className={
          !isOpen && miniPlayerLayout === 'pip'
            ? 'w-full px-3 py-1.5 bg-slate-100/70 dark:bg-white/[0.08] backdrop-blur-xl border-b border-black/5 dark:border-white/15 flex items-center justify-between gap-2 text-slate-800 dark:text-white'
            : 'hidden'
        }
      >
        <div
          onClick={handleExpandFromMini}
          className="flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer"
        >
          <GripHorizontal size={14} className="text-slate-400 dark:text-zinc-400 shrink-0 opacity-80" />
          <span className="text-[11px] font-semibold text-slate-800 dark:text-white truncate drop-shadow-xs" title={title}>
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={handleToggleMiniLayout}
            className="p-1 rounded-lg ios-glass-button text-slate-700 dark:text-zinc-200 hover:text-slate-950 dark:hover:text-white transition-all cursor-pointer active:scale-90"
            title="Dock to bottom player bar"
          >
            <PictureInPicture2 size={12} />
          </button>
          <button
            type="button"
            onClick={handleExpandFromMini}
            className="p-1 rounded-lg ios-glass-button text-slate-700 dark:text-zinc-200 hover:text-slate-950 dark:hover:text-white transition-all cursor-pointer active:scale-90"
            title="Expand to Full Video Player"
          >
            <Maximize2 size={12} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              sendIframeCommand('pauseVideo');
              stopSpeechSynthesis();
              if (onDismissMiniPlayer) {
                onDismissMiniPlayer();
              } else {
                onClose();
              }
            }}
            className="p-1 rounded-lg ios-glass-button hover:bg-rose-600/80 hover:text-white text-slate-700 dark:text-zinc-200 transition-all cursor-pointer active:scale-90"
            title="Close Mini Player"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. CONTINUOUS 16:9 VIDEO STAGE (Same DOM node in both Full & Mini Modes!) */}
      {/* ========================================================================= */}
      <div
        className={
          isOpen
            ? 'w-full bg-black shrink-0 z-30 flex flex-col items-center relative'
            : miniPlayerLayout === 'dock'
              ? 'w-full flex items-center p-2 sm:p-2.5 gap-2.5 sm:gap-3 relative'
              : 'w-full bg-black shrink-0 z-30 flex flex-col items-center relative'
        }
      >
        {/* 16:9 Live Video Aspect Box */}
        <div
          onClick={!isOpen && miniPlayerLayout === 'dock' ? handleExpandFromMini : undefined}
          className={
            isOpen
              ? 'w-full max-w-5xl aspect-video bg-black relative overflow-hidden group/player'
              : miniPlayerLayout === 'dock'
                ? 'w-[96px] sm:w-[116px] aspect-video rounded-xl sm:rounded-2xl overflow-hidden bg-black shrink-0 relative shadow-sm border border-black/10 dark:border-white/10 group cursor-pointer'
                : 'w-full aspect-video bg-black relative overflow-hidden group/player'
          }
        >
          {isHlsStream ? (
            <div className="w-full h-full relative bg-black flex items-center justify-center overflow-hidden">
              <video
                ref={hlsVideoRef}
                playsInline
                autoPlay
                className="w-full h-full object-contain pointer-events-auto bg-black"
              />

              {/* Red LIVE TV Badge */}
              <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-600/90 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-wider shadow-lg pointer-events-none">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span>LIVE TV</span>
              </div>

              {/* Media3 Jetpack Player Badge */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMedia3HudOpen(prev => !prev);
                }}
                className={`absolute top-2.5 left-24 z-20 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full backdrop-blur-md text-white text-[10px] font-black uppercase tracking-wider shadow-lg cursor-pointer transition-transform active:scale-95 border ${
                  iptvEngine === 'media3'
                    ? 'bg-emerald-600/90 border-emerald-400/50 hover:bg-emerald-500'
                    : 'bg-zinc-800/90 border-zinc-600/50 hover:bg-zinc-700'
                }`}
                title="Android Jetpack Media3 (ExoPlayer) Active • Tap for Diagnostics & Android Export"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${iptvEngine === 'media3' ? 'bg-white animate-ping' : 'bg-zinc-400'}`} />
                <Bot size={11} />
                <span>{iptvEngine === 'media3' ? 'Media3 Player' : 'HLS Engine'}</span>
              </button>

              {/* Data Saver Quality Indicator Badge */}
              <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-white text-[9px] font-mono font-bold border border-white/10 shadow-xs pointer-events-none">
                <span>144p Live Saver</span>
              </div>

              {/* Stream Loading Spinner */}
              {hlsLoading && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center pointer-events-none z-10 gap-2">
                  <div className="w-9 h-9 rounded-full border-2 border-red-500 border-t-transparent animate-spin" />
                  <span className="text-[11px] font-bold text-white tracking-wide">Connecting Live Feed...</span>
                </div>
              )}

              {/* Stream Error & Auto-Failover Overlay */}
              {hlsError && (
                <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 text-center z-20 space-y-2">
                  <AlertCircle size={26} className="text-red-500 animate-pulse" />
                  <p className="text-xs text-white font-bold max-w-xs">{hlsError}</p>
                  <div className="flex items-center gap-2 pt-1">
                    {allStreams.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const nextIdx = (activeStreamIndex + 1) % allStreams.length;
                          setActiveStreamIndex(nextIdx);
                          failoverAttemptsRef.current = 0;
                          setHlsError(null);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <RefreshCw size={12} />
                        <span>Try Mirror ({activeStreamIndex + 1}/{allStreams.length})</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setHlsError(null);
                        setHlsLoading(true);
                        const video = hlsVideoRef.current;
                        if (video) video.load();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>Retry</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <iframe
              ref={iframeRef}
              key={`yt-cinema-${activeVideoId}`}
              src={iframeSrc}
              title={title}
              onLoad={() => {
                try {
                  iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
                    '*'
                  );
                  applyIframeQuality(selectedQualityRef.current);
                  if (isPlaying || isOpen) {
                    sendIframeCommand('playVideo');
                  }
                  setTimeout(() => applyIframeQuality(selectedQualityRef.current), 400);
                } catch {}
              }}
              className="w-full h-full border-0 pointer-events-auto"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
            />
          )}

          {/* Hover overlay hint when in Docked Mini Mode */}
          {!isOpen && miniPlayerLayout === 'dock' && (
            <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
              <div className="p-1 rounded-full bg-black/60 text-white backdrop-blur-xs">
                <Maximize2 size={11} />
              </div>
            </div>
          )}

          {/* Subtle Corner Minimize Overlay (Visible in Full Mode) */}
          <div
            className={
              isOpen
                ? 'absolute top-2.5 left-2.5 z-20 flex items-center pointer-events-none opacity-85 hover:opacity-100 transition-opacity'
                : 'hidden'
            }
          >
            <button
              type="button"
              onClick={handleMinimizeFromFull}
              className="pointer-events-auto w-9 h-9 rounded-xl bg-black/55 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
              title="Minimize to Mini Player"
            >
              <ChevronDown size={20} />
            </button>
          </div>

          {/* Thin Bottom Edge Progress Hairline (Visible in Full Mode) */}
          <div
            className={
              isOpen
                ? 'absolute bottom-0 left-0 right-0 h-[2px] bg-white/30 pointer-events-none z-20'
                : 'hidden'
            }
          >
            <div className="h-full w-[38%] bg-white/90" />
          </div>
        </div>

        {/* Docked Mini Player Center Info & Right Control Row */}
        <div
          className={
            !isOpen && miniPlayerLayout === 'dock'
              ? 'flex-1 min-w-0 flex items-center justify-between gap-1 sm:gap-2'
              : 'hidden'
          }
        >
          {/* Middle: Title & Channel Info (Clickable to Expand) */}
          <div
            onClick={handleExpandFromMini}
            className="flex-1 min-w-0 flex flex-col justify-center cursor-pointer select-none pr-1"
          >
            <h4
              className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate tracking-tight hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
              title={title}
            >
              {title}
            </h4>
            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
              <span className="truncate">{channel}</span>
              {isLanguageTranslatorActive && (
                <span className="shrink-0 px-1.5 py-0.2 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold text-[9px] border border-rose-500/25">
                  🗣️ {selectedLanguage.nativeName}
                </span>
              )}
            </div>
          </div>

          {/* Right: Quick Action Controls */}
          <div
            className="flex items-center gap-1 sm:gap-1.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 1. Play / Pause Button */}
            <button
              type="button"
              onClick={handleMiniTogglePlay}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white flex items-center justify-center shadow-md active:scale-90 transition-all cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={14} className="fill-white" /> : <Play size={14} className="fill-white ml-0.5" />}
            </button>

            {/* 2. Next Track Button */}
            {onNextTrack && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNextTrack(randomQueue);
                }}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg ios-glass-button text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white flex items-center justify-center active:scale-90 cursor-pointer"
                title="Next Track"
              >
                <SkipForward size={14} />
              </button>
            )}

            {/* 3. Switch to Floating PiP Mode Button */}
            <button
              type="button"
              onClick={handleToggleMiniLayout}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg ios-glass-button text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white flex items-center justify-center active:scale-90 cursor-pointer"
              title="Switch to Floating PiP Window"
            >
              <PictureInPicture2 size={13} />
            </button>

            {/* 4. Expand Fullscreen Button */}
            <button
              type="button"
              onClick={handleExpandFromMini}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg ios-glass-button text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white flex items-center justify-center active:scale-90 cursor-pointer"
              title="Expand to Full Video Player"
            >
              <Maximize2 size={13} />
            </button>

            {/* 5. Dismiss / Close Mini Player Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sendIframeCommand('pauseVideo');
                stopSpeechSynthesis();
                if (onDismissMiniPlayer) {
                  onDismissMiniPlayer();
                } else {
                  onClose();
                }
              }}
              className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 dark:text-zinc-500 dark:hover:text-rose-400 transition-colors flex items-center justify-center active:scale-90 cursor-pointer"
              title="Close Mini Player"
            >
              <X size={13} />
            </button>
          </div>
        </div>

        {/* Real-Time Live Speech Translation & Voice Dubbing HUD (Mounted right beneath the video canvas in Full Mode) */}
        {isOpen && isLanguageTranslatorActive && (
          <VideoLiveTranslationHUD
            track={track}
            isPlaying={isPlaying}
            playbackTime={playbackSeconds}
            activeLanguage={selectedLanguage}
            onOpenLanguagePicker={() => setShowLanguageTranslatorModal(true)}
            onClose={() => {
              setIsLanguageTranslatorActive(false);
              stopSpeechSynthesis();
              onShowToast?.('Speech translator turned off', 'info');
            }}
            isVoiceDubbingEnabled={isVoiceDubbingEnabled}
            onToggleVoiceDubbing={handleToggleVoiceDubbing}
            videoDescription={track?.description || track?.aiMoodTags || ''}
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* 1B. FLOATING PIP BOTTOM CONTROL BAR (Visible only in Floating PiP Mode)   */}
      {/* ========================================================================= */}
      <div
        className={
          !isOpen && miniPlayerLayout === 'pip'
            ? `px-3 py-2 bg-white/75 dark:bg-black/65 backdrop-blur-2xl flex items-center justify-between gap-2 ${
                isLaxmiPuja
                  ? 'border-t border-amber-400/40 shadow-[0_-2px_12px_rgba(245,158,11,0.25)]'
                  : 'border-t border-black/5 dark:border-white/10'
              }`
            : 'hidden'
        }
        onClick={(e) => e.stopPropagation()}
      >
        <span
          onClick={handleExpandFromMini}
          className="text-[10px] text-slate-700 dark:text-zinc-300 font-medium truncate max-w-[100px] cursor-pointer hover:underline"
          title={`Expand: ${channel}`}
        >
          {channel}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Dock Button */}
          <button
            type="button"
            onClick={handleToggleMiniLayout}
            className="p-1.5 rounded-lg ios-glass-button text-slate-700 dark:text-zinc-200 hover:text-slate-950 dark:hover:text-white transition-all cursor-pointer active:scale-90"
            title="Dock to bottom player bar"
          >
            <PictureInPicture2 size={13} />
          </button>

          {/* Mute / Unmute */}
          <button
            type="button"
            onClick={handleMiniToggleMute}
            className={`p-1.5 rounded-lg ios-glass-button transition-all cursor-pointer active:scale-90 ${
              isLaxmiPuja
                ? 'border border-amber-400/30 text-amber-500 dark:text-amber-200'
                : 'text-slate-700 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white'
            }`}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX size={13} className="text-amber-500" /> : <Volume2 size={13} />}
          </button>

          {/* Play / Pause */}
          <button
            type="button"
            onClick={handleMiniTogglePlay}
            className="p-1.5 px-2.5 rounded-lg bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-sm transition-all cursor-pointer active:scale-90 flex items-center justify-center"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={13} className="fill-white" /> : <Play size={13} className="fill-white ml-0.5" />}
          </button>

          {/* Next Track */}
          {onNextTrack && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNextTrack(randomQueue);
              }}
              className="p-1.5 rounded-lg ios-glass-button text-slate-700 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer active:scale-90"
              title="Next Track"
            >
              <SkipForward size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Liquid Glass Progress Hairline (Visible in Docked Mini Mode) */}
      {!isOpen && miniPlayerLayout === 'dock' && (
        <div className="w-full h-[2.5px] bg-slate-200/80 dark:bg-white/10 overflow-hidden shrink-0">
          <div
            className="h-full bg-gradient-to-r from-rose-500 to-red-500 transition-all duration-300"
            style={{
              width: playbackSeconds > 0 ? `${Math.min(100, Math.max(5, (playbackSeconds % 200) / 2))}%` : '35%'
            }}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. SCROLLABLE WATCH FEED (Visible in Full Mode; hidden in Mini Mode)       */}
      {/* ========================================================================= */}
      <div
        ref={mainScrollRef}
        className={
          isOpen
            ? 'w-full flex-1 overflow-y-auto pb-16 z-10 relative custom-scrollbar bg-[#0f0f0f]'
            : 'hidden'
        }
      >
        <div className="w-full max-w-5xl mx-auto">
          {/* ------------------------------------------------------------------- */}
          {/* A. TITLE, @HANDLE METADATA LINE, CHANNEL & SINGLE-ROW ACTION BAR    */}
          {/* ------------------------------------------------------------------- */}
          <div className="px-3.5 pt-3 pb-2">
            {/* Title & Inline Metadata Block (Tap more or title to open video description bottom sheet) */}
            <div>
              {/* Single-Line / Compact Bold Title with subtle right fade */}
              <h1 
                onClick={() => setShowDescriptionDrawer(true)}
                className="text-[18px] sm:text-[20px] font-bold text-white leading-snug line-clamp-1 tracking-tight cursor-pointer hover:text-zinc-200 transition-colors"
                title="Tap to view video description"
              >
                {title}
              </h1>

              {/* Metadata Line */}
              {isHlsStream ? (
                <div className="mt-1.5 flex items-center gap-2 text-[12px] text-[#aaaaaa] whitespace-nowrap overflow-x-auto no-scrollbar">
                  <span className="text-red-500 font-bold flex items-center gap-1 shrink-0">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span>24/7 LIVE</span>
                  </span>
                  <span className="text-zinc-300 font-medium truncate max-w-[130px]">{channel}</span>
                  <span className="px-1.5 py-0.2 rounded bg-red-600/20 text-red-400 font-bold text-[10px] border border-red-500/30 shrink-0">
                    IPTV-Org Feed
                  </span>
                  <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-mono text-[10px] border border-purple-500/30 shrink-0">
                    IST (+05:30)
                  </span>
                  <span className="text-zinc-400 shrink-0">144p Data Saver</span>
                  {allStreams.length > 1 && (
                    <span className="px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 font-mono text-[10px] border border-blue-500/30 shrink-0">
                      Mirror {activeStreamIndex + 1}/{allStreams.length}
                    </span>
                  )}
                </div>
              ) : (
                <div className="mt-1.5 flex items-center gap-2 text-[12px] text-[#aaaaaa] whitespace-nowrap overflow-hidden">
                  <span className="text-[#aaaaaa] truncate max-w-[130px]">{channelHandle}</span>
                  <span>{likesCount} likes</span>
                  <span>{viewsFormatted}</span>
                  <span>{timeAgo}</span>
                  <span className="text-[#aaaaaa] truncate">#দুর্গাপূজা</span>
                  <button
                    type="button"
                    onClick={() => setShowDescriptionDrawer(true)}
                    className="font-semibold text-white/95 hover:text-white ml-auto pl-1 shrink-0 cursor-pointer underline-offset-2 hover:underline"
                  >
                    ...more
                  </button>
                </div>
              )}
            </div>

            {/* Live TV Server Mirror & Controls Bar */}
            {isHlsStream && (
              <div className="mt-3 p-2.5 rounded-2xl bg-zinc-900/90 border border-white/10 flex items-center justify-between gap-2 relative">
                {/* Server Mirror Selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowServerMenu(prev => !prev)}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all border border-white/10"
                    title="Switch Live Broadcast Server Mirror"
                  >
                    <Server size={13} className="text-red-400" />
                    <span className="truncate max-w-[140px] sm:max-w-[200px]">
                      {activeHlsStream.title || `Server ${activeStreamIndex + 1}`}
                    </span>
                    {allStreams.length > 1 && (
                      <span className="px-1 rounded bg-red-600 text-white text-[9px] font-mono">
                        {allStreams.length}
                      </span>
                    )}
                    <ChevronDown size={12} className="text-zinc-400" />
                  </button>

                  {/* Server Mirror Dropdown Menu */}
                  <AnimatePresence>
                    {showServerMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="absolute top-full left-0 mt-2 w-72 rounded-2xl bg-zinc-950/95 border border-white/15 shadow-2xl p-2 z-50 backdrop-blur-2xl space-y-1"
                      >
                        <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center justify-between">
                          <span>Broadcast Mirrors ({allStreams.length})</span>
                          <span className="text-[9px] font-mono text-emerald-400">Low-Latency HLS</span>
                        </div>
                        {allStreams.map((s, idx) => (
                          <button
                            key={`hls-stream-mirror-${idx}`}
                            type="button"
                            onClick={() => {
                              setActiveStreamIndex(idx);
                              failoverAttemptsRef.current = 0;
                              setShowServerMenu(false);
                              onShowToast?.(`Switched to ${s.title || `Server ${idx + 1}`}`, 'success');
                            }}
                            className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                              activeStreamIndex === idx
                                ? 'bg-red-600 text-white font-bold'
                                : 'text-zinc-300 hover:bg-white/10'
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <p className="truncate font-semibold">{s.title || `Server ${idx + 1}`}</p>
                              <p className="text-[10px] opacity-70 truncate font-mono">{s.url}</p>
                            </div>
                            {activeStreamIndex === idx && <Check size={14} className="shrink-0" />}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Right: Media3 Engine Controls & Quick Tools */}
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap sm:flex-nowrap">
                  {/* Media3 Engine Selector Pills */}
                  <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleIptvEngine('media3')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        iptvEngine === 'media3'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                      title="Android Jetpack Media3 (ExoPlayer) Low-Latency Live Engine"
                    >
                      <Bot size={12} />
                      <span>Media3</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleIptvEngine('hls')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        iptvEngine === 'hls'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                      title="HLS.js Standard Web Player Engine"
                    >
                      <Zap size={12} />
                      <span>HLS.js</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMedia3HudOpen(true)}
                      className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white/10 hover:bg-white/20 text-zinc-300 transition-colors cursor-pointer flex items-center gap-1"
                      title="View Media3 Live Diagnostics & Android Exporter"
                    >
                      <Activity size={11} className="text-emerald-400" />
                      <span className="hidden sm:inline">HUD</span>
                    </button>
                  </div>

                  {/* Open in External Android Media3 Player */}
                  <button
                    type="button"
                    onClick={handleOpenInAndroidMedia3}
                    className="p-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 hover:text-white border border-purple-500/30 transition-all cursor-pointer active:scale-95 flex items-center gap-1"
                    title="Open stream in native Android Media3 / ExoPlayer / VLC app"
                  >
                    <Smartphone size={13} />
                    <span className="text-[10px] font-bold hidden md:inline">Android</span>
                  </button>

                  {/* Copy Stream URL */}
                  <button
                    type="button"
                    onClick={() => {
                      if (activeHlsUrl) {
                        navigator.clipboard?.writeText(activeHlsUrl);
                        setIsCopiedStream(true);
                        setTimeout(() => setIsCopiedStream(false), 2000);
                        onShowToast?.('Copied live stream HLS URL to clipboard', 'info');
                      }
                    }}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-300 hover:text-white transition-all cursor-pointer active:scale-95"
                    title="Copy stream .m3u8 URL"
                  >
                    {isCopiedStream ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  </button>

                  {/* Reconnect Broadcast */}
                  <button
                    type="button"
                    onClick={() => {
                      setHlsError(null);
                      setHlsLoading(true);
                      const video = hlsVideoRef.current;
                      if (video) video.load();
                      onShowToast?.('Reconnecting live stream...', 'info');
                    }}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-300 hover:text-white transition-all cursor-pointer active:scale-95"
                    title="Reconnect live broadcast"
                  >
                    <RefreshCw size={14} className={hlsLoading ? 'animate-spin text-red-500' : ''} />
                  </button>
                </div>
              </div>
            )}

            {/* Unified Single-Row Channel & Icon Action Bar (Matches Screenshot) */}
            <div className="mt-3.5 flex items-center justify-between gap-2">
              {/* Left: Channel Avatar + Subscribe / Bell Pill */}
              <div className="flex items-center gap-2.5 min-w-0 shrink-0">
                <img
                  src={getChannelAvatar(channel)}
                  alt={channel}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = getFallbackChannelAvatar(channel);
                  }}
                  className="w-9 h-9 rounded-2xl object-cover shrink-0 bg-zinc-800 border border-white/10"
                />

                {onToggleSubscribe && (
                  <button
                    type="button"
                    onClick={() => onToggleSubscribe(channel)}
                    className={`h-9 px-3.5 rounded-2xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-all active:scale-95 cursor-pointer ${
                      isSubscribed
                        ? 'bg-[#272727] hover:bg-[#333333] text-white'
                        : 'bg-[#272727] hover:bg-[#333333] text-white'
                    }`}
                    title={isSubscribed ? `Subscribed to ${channel}` : `Subscribe to ${channel}`}
                  >
                    <Bell size={17} className={isSubscribed ? 'text-white' : 'text-zinc-200'} />
                    <ChevronDown size={15} className="text-zinc-300" />
                  </button>
                )}
              </div>

              {/* Right: 5 Clean Outline Action Icons on the Same Row */}
              <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                {/* 1. Like Button */}
                <button
                  type="button"
                  onClick={handleToggleLike}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform active:scale-90 cursor-pointer ${
                    hasLiked ? 'text-white' : 'text-white/90 hover:text-white'
                  }`}
                  title="Like"
                >
                  <ThumbsUp
                    size={21}
                    strokeWidth={1.9}
                    className={hasLiked ? 'fill-white text-white' : ''}
                  />
                </button>

                {/* 2. Dislike Button */}
                <button
                  type="button"
                  onClick={handleToggleDislike}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform active:scale-90 cursor-pointer ${
                    hasDisliked ? 'text-white' : 'text-white/90 hover:text-white'
                  }`}
                  title="Dislike"
                >
                  <ThumbsDown
                    size={21}
                    strokeWidth={1.9}
                    className={hasDisliked ? 'fill-white text-white' : ''}
                  />
                </button>

                {/* 3. Share Button (Authentic Curved Forward Arrow matching Screenshot) */}
                <button
                  type="button"
                  onClick={handleShare}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white/90 hover:text-white transition-transform active:scale-90 cursor-pointer"
                  title="Share"
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 14l5-5-5-5" />
                    <path d="M20 9H11a7 7 0 0 0-7 7v2" />
                  </svg>
                </button>

                {/* 4. Four-Point Star Icon (Smart Video Highlights & Festive Blessing Sheet) */}
                <button
                  type="button"
                  onClick={() => setShowHighlightsSheet(prev => !prev)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform active:scale-90 cursor-pointer ${
                    showHighlightsSheet
                      ? 'text-amber-400 bg-amber-500/15'
                      : isLaxmiPuja
                        ? 'text-white hover:text-amber-300'
                        : 'text-white/90 hover:text-white'
                  }`}
                  title="Video Highlights & Details"
                >
                  <svg
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z" />
                  </svg>
                </button>

                {/* 5. Three-Dots More Menu Icon */}
                <button
                  type="button"
                  onClick={() => setShowMoreMenu(prev => !prev)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white/90 hover:text-white transition-transform active:scale-90 cursor-pointer"
                  title="More actions"
                >
                  <MoreHorizontal size={21} strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* 4-Point Star Smart Highlights & Laxmi Puja Sheet */}
            <AnimatePresence>
              {showHighlightsSheet && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="mt-3 p-3.5 rounded-2xl bg-[#1f1f1f] border border-white/10 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <span>✦</span>
                      <span>Video Details & Highlights</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowHighlightsSheet(false)}
                      className="text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <p className="text-zinc-300 leading-relaxed">
                    Playing <strong className="text-white">{title}</strong> from <strong className="text-white">{channel}</strong> ({viewsFormatted} · {timeAgo}).
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {isLaxmiPuja && (
                      <button
                        type="button"
                        onClick={() => {
                          onShowToast?.('🪷 শুভ কোজাগরী লক্ষ্মী পূজা! May Goddess Lakshmi bless you with prosperity ✨', 'success');
                          setShowHighlightsSheet(false);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 font-semibold cursor-pointer active:scale-95"
                      >
                        🪷 শুভ লক্ষ্মী পূজা Blessing
                      </button>
                    )}
                    {onNextTrack && (
                      <button
                        type="button"
                        onClick={() => {
                          onNextTrack(randomQueue);
                          setShowHighlightsSheet(false);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold flex items-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <Shuffle size={13} />
                        <span>Play Next Recommended</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Three-Dots More Actions Drawer (Description, Download, Save to Playlist, Loop, Quality) */}
            <AnimatePresence>
              {showMoreMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="mt-3 p-2.5 rounded-2xl bg-[#1f1f1f] border border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs"
                >
                  {/* 1. Real-time Language Translator Option */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowLanguageTranslatorModal(true);
                      setShowMoreMenu(false);
                    }}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl font-semibold cursor-pointer active:scale-95 transition-all border ${
                      isLanguageTranslatorActive
                        ? 'bg-gradient-to-r from-indigo-600/50 via-purple-600/40 to-rose-600/50 border-indigo-400 text-white shadow-sm'
                        : 'bg-indigo-950/40 hover:bg-indigo-900/50 text-indigo-200 border-indigo-500/30'
                    }`}
                    title="Real-time Speech Translator: All Indian & Regional Languages"
                  >
                    <Languages size={15} className="text-indigo-400" />
                    <span className="truncate">
                      {isLanguageTranslatorActive ? `Translator (${selectedLanguage.nativeName})` : 'Language Translator'}
                    </span>
                  </button>

                  {/* 2. Video Description */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowDescriptionDrawer(true);
                      setShowMoreMenu(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/20 text-white font-semibold cursor-pointer active:scale-95 border border-white/10"
                  >
                    <FileText size={15} />
                    <span>Description</span>
                  </button>
                  {onDownload && (
                    <button
                      type="button"
                      onClick={() => {
                        onDownload(track);
                        setShowMoreMenu(false);
                      }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#2c2c2c] hover:bg-[#383838] text-white font-medium cursor-pointer active:scale-95"
                    >
                      <Download size={15} />
                      <span>Download</span>
                    </button>
                  )}

                  {onOpenAddToPlaylist && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAddToPlaylist(track);
                        setShowMoreMenu(false);
                      }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#2c2c2c] hover:bg-[#383838] text-white font-medium cursor-pointer active:scale-95"
                    >
                      <ListPlus size={15} />
                      <span>Save to Playlist</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const next = !isLooping;
                      setIsLooping(next);
                      onShowToast?.(next ? 'Loop Video ON 🔁' : 'Loop Video OFF', 'info');
                      setShowMoreMenu(false);
                    }}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl font-medium cursor-pointer active:scale-95 ${
                      isLooping ? 'bg-red-600/30 text-red-300 border border-red-500/40' : 'bg-[#2c2c2c] hover:bg-[#383838] text-white'
                    }`}
                  >
                    <Repeat size={15} />
                    <span>{isLooping ? 'Loop: ON' : 'Loop Video'}</span>
                  </button>

                  {onToggleAutoplayUpNext && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleAutoplayUpNext();
                        setShowMoreMenu(false);
                      }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#2c2c2c] hover:bg-[#383838] text-white font-medium cursor-pointer active:scale-95"
                    >
                      <Check size={15} className={isAutoplayUpNext ? 'text-emerald-400' : 'text-zinc-500'} />
                      <span>Autoplay: {isAutoplayUpNext ? 'ON' : 'OFF'}</span>
                    </button>
                  )}

                  {/* Video Quality Selector (144p Lowest Quality) */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedQuality('144p');
                      applyIframeQuality('144p');
                      onShowToast?.('⚡ Video playback set to 144p Lowest Data Saver', 'info');
                    }}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl font-semibold cursor-pointer active:scale-95 border bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                    title="Video playback locked to 144p lowest data saver"
                  >
                    <Zap size={15} className="text-emerald-400 shrink-0 fill-current" />
                    <span className="truncate">
                      Quality: 144p (Lowest)
                    </span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ------------------------------------------------------------------- */}
            {/* B. ROUNDED DARK COMMENTS CARD (Matches Screenshot)                  */}
            {/* ------------------------------------------------------------------- */}
            <div className="mt-4 bg-[#1f1f1f] rounded-2xl p-3.5">
              {/* Top Row: "Comments 3" on left, pill+dot indicator on right */}
              <div
                onClick={() => setIsCommentsExpanded(!isCommentsExpanded)}
                className="flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[14px] font-medium text-white">Comments</span>
                  <span className="text-[13px] text-[#aaaaaa]">{displayCommentsCount}</span>
                </div>

                {/* Carousel Pill + Dot Indicator (Matches Screenshot) */}
                <div className="flex items-center gap-1">
                  <span className="w-3.5 h-1.5 rounded-xs bg-white inline-block" />
                  <span className="w-1.5 h-1.5 rounded-xs bg-white/30 inline-block" />
                </div>
              </div>

              {/* Bottom Row: User Badge "B" + "Comment..." Pill Input */}
              <form onSubmit={handleAddComment} className="mt-3 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-[#c2185b] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {userInitial}
                </div>

                <div className="flex-1 relative flex items-center">
                  <input
                    ref={commentInputRef}
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onFocus={() => setIsCommentsExpanded(true)}
                    placeholder="Comment..."
                    className="w-full bg-[#2c2c2c] hover:bg-[#343434] focus:bg-[#343434] text-[13px] text-white placeholder:text-[#aaaaaa] px-3.5 py-1.5 rounded-2xl focus:outline-none transition-colors"
                  />
                  {commentText.trim() && (
                    <button
                      type="submit"
                      disabled={isSubmittingComment}
                      className="absolute right-1.5 p-1 text-white hover:text-rose-400 cursor-pointer disabled:opacity-50"
                      title="Post comment"
                    >
                      <Send size={14} />
                    </button>
                  )}
                </div>
              </form>

              {/* Expandable Comments Stream */}
              <AnimatePresence>
                {isCommentsExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-3.5 mt-3 border-t border-white/10 space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
                      {realtimeComments.length > 0 ? (
                        realtimeComments.map((comm, commIdx) => (
                          <div key={`yt-comm-${comm.id || 'c'}-${commIdx}`} className="flex items-start gap-2.5 text-xs">
                            <div className="w-7 h-7 rounded-xl bg-zinc-800 flex items-center justify-center text-white font-bold shrink-0 text-[11px]">
                              {(comm.userName?.[0] || 'U').toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-zinc-300 text-[11px]">@{comm.userName}</span>
                                <span className="text-[10px] text-zinc-500">{formatTimeAgo(comm.timestamp)}</span>
                              </div>
                              <p className="text-white text-xs mt-0.5 leading-relaxed break-words">{comm.text}</p>
                              <div className="flex items-center gap-3 pt-1 text-zinc-400">
                                <button
                                  type="button"
                                  onClick={() => handleToggleLikeComment(comm.id)}
                                  className="flex items-center gap-1 hover:text-white cursor-pointer"
                                >
                                  <ThumbsUp size={12} className={comm.likes > 0 ? 'fill-white text-white' : ''} />
                                  {comm.likes > 0 && <span>{comm.likes}</span>}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-zinc-400 py-2 text-center">
                          Write a comment above to start the conversation.
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>



          {/* ------------------------------------------------------------------- */}
          {/* C. EDGE-TO-EDGE RECOMMENDED VIDEO FEED (Matches Screenshot)         */}
          {/* ------------------------------------------------------------------- */}
          <div className="mt-2 space-y-4">
            {randomQueue.map((item, index) => {
              const itemId = extractYouTubeId(item.id || (item as any).youtubeUrl || '');
              const itemThumb = item.thumbnail || (itemId ? `https://i.ytimg.com/vi/${itemId}/hqdefault.jpg` : '');
              const itemChannel = decodeHtmlEntities(item.channel || item.artist || 'Channel');
              const itemTitle = decodeHtmlEntities(item.title);
              const itemViews = (item.views || '5.1M').replace(/\s*views/i, '');
              const itemAge = item.publishedTime || '3d ago';

              return (
                <div
                  key={`${item.id}_feed_${index}`}
                  onClick={() => {
                    setRandomQueue(prev => prev.filter((_, i) => i !== index));
                    onPlayTrack(item);
                    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full cursor-pointer group bg-[#0f0f0f]"
                >
                  {/* Full-Bleed Edge-to-Edge 16:9 Thumbnail */}
                  <div className="relative w-full aspect-video bg-zinc-900 overflow-hidden">
                    {itemThumb && (
                      <img
                        src={itemThumb}
                        alt={itemTitle}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        loading="lazy"
                      />
                    )}

                    {/* Duration Badge at Bottom-Right (e.g. 39:45) */}
                    <div className="absolute bottom-2 right-2 bg-black/80 text-white text-[12px] font-medium px-1.5 py-0.5 rounded-md tabular-nums">
                      {item.duration || '39:45'}
                    </div>

                    {/* Thin Bottom Progress Hairline (Matches Screenshot) */}
                    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/35">
                      <div className="h-full w-full bg-white/80" />
                    </div>
                  </div>

                  {/* Below-Thumbnail Metadata Row: Avatar + 2-Line Title + Subtitle + 3-Dots */}
                  <div className="px-3.5 pt-3 pb-2 flex items-start gap-3">
                    <img
                      src={getChannelAvatar(itemChannel)}
                      alt={itemChannel}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getFallbackChannelAvatar(itemChannel);
                      }}
                      className="w-9 h-9 rounded-2xl object-cover shrink-0 bg-zinc-800 border border-white/10 mt-0.5"
                    />

                    <div className="flex-1 min-w-0">
                      <h4 className="text-[15px] sm:text-base font-normal text-white line-clamp-2 leading-snug">
                        {itemTitle}
                      </h4>
                      <div className="mt-1 flex items-center gap-2.5 text-[12px] text-[#aaaaaa] truncate">
                        <span className="truncate">{itemChannel}</span>
                        <span className="inline-flex items-center gap-1 shrink-0">
                          <Play size={10} className="text-[#aaaaaa]" />
                          <span>{itemViews}</span>
                        </span>
                        <span className="shrink-0">{itemAge}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onOpenAddToPlaylist) onOpenAddToPlaylist(item);
                        else onShowToast?.(`Options for ${itemTitle}`, 'info');
                      }}
                      className="p-1.5 text-white/90 hover:text-white rounded-xl shrink-0 cursor-pointer"
                      title="More options"
                    >
                      <MoreHorizontal size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. YOUTUBE MOBILE AUTHENTIC VIDEO DESCRIPTION BOTTOM SHEET DRAWER         */}
      {/* Matches user's screenshot IMG-20261018-WA0003_1e87d351.jpg                */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showDescriptionDrawer && (
          <>
            {/* Backdrop Scrim */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDescriptionDrawer(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs"
            />

            {/* Bottom Sheet Drawer */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 380 }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[72vh] sm:max-h-[66vh] bg-[#0f0f0f] border-t border-white/10 rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Drag Handle Bar */}
              <div className="w-12 h-1 bg-zinc-600/90 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />

              {/* Header: Full Bold Video Title + Close Button */}
              <div className="px-4 pt-2 pb-2.5 flex items-start justify-between gap-3 border-b border-white/5">
                <h2 className="text-base sm:text-[17px] font-bold text-white leading-snug line-clamp-2 pr-2">
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowDescriptionDrawer(false)}
                  className="p-1 text-white hover:text-zinc-300 rounded-xl cursor-pointer transition-colors shrink-0"
                  title="Close description"
                >
                  <X size={22} />
                </button>
              </div>

              {/* Scrollable Body Content */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 custom-scrollbar text-white">
                {/* Channel Profile Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={getChannelAvatar(channel)}
                      alt={channel}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getFallbackChannelAvatar(channel);
                      }}
                      className="w-9 h-9 rounded-xl object-cover shrink-0 bg-zinc-800 border border-white/10"
                    />
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-white block truncate">{channel}</span>
                      <span className="text-xs text-zinc-400 block">16.8M subscribers</span>
                    </div>
                  </div>

                  {onToggleSubscribe && (
                    <button
                      type="button"
                      onClick={() => onToggleSubscribe(channel)}
                      className="px-3.5 py-1.5 rounded-2xl bg-[#272727] hover:bg-[#333333] text-white flex items-center gap-1.5 text-xs font-semibold cursor-pointer active:scale-95 transition-all"
                    >
                      <Bell size={15} />
                      <ChevronDown size={14} />
                    </button>
                  )}
                </div>

                {/* 3 Metrics / Stat Summary Row (Likes, Views, Ago - Matches Screenshot 1) */}
                <div className="grid grid-cols-3 py-2 text-center border-y border-white/10">
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-lg font-bold text-white tabular-nums">{likesCount}</span>
                    <span className="text-xs text-zinc-400 mt-0.5">Likes</span>
                  </div>
                  <div className="flex flex-col items-center justify-center border-x border-white/10">
                    <span className="text-lg font-bold text-white tabular-nums">{viewsFormatted.replace(' views', '')}</span>
                    <span className="text-xs text-zinc-400 mt-0.5">Views</span>
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-lg font-bold text-white">{timeAgo}</span>
                    <span className="text-xs text-zinc-400 mt-0.5">Ago</span>
                  </div>
                </div>

                {/* Description Text Box (Matches Screenshot 1) */}
                <div className="bg-[#201c18] dark:bg-[#1a1816] rounded-2xl p-4 text-xs sm:text-sm text-zinc-200 space-y-2.5 border border-white/5">
                  <p className="font-semibold text-white leading-relaxed">
                    {title}
                  </p>
                  <p className="text-zinc-300 leading-relaxed">
                    {channel} পরিবারের পক্ষ থেকে সকল দর্শককে জানাই দুর্গাপুজোর প্রীতি ও শুভেচ্ছা।
                  </p>
                  <div className="pt-1 flex flex-wrap gap-1.5 text-xs text-[#3ea6ff] font-medium">
                    <span>#দুর্গাপূজা</span>
                    <span>#DurgaPuja</span>
                    <span>#স্টারজলসা</span>
                    <span>#StarJalsha</span>
                    <span>#DurgaPuja2026</span>
                    <span>#BengaliFestival</span>
                    <span>#MaaDurga</span>
                    <span>#durgapujavibes</span>
                    <span>#Entertainment</span>
                  </div>
                </div>

                {/* Transcript Section with "Summarize the video" Button (Matches Screenshot) */}
                <div className="pt-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white">Transcript</h3>
                      <p className="text-xs text-zinc-400">Follow along using the transcript.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTranscript(prev => !prev)}
                      className="text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      {showTranscript ? 'Hide transcript' : 'Show transcript'}
                    </button>
                  </div>

                  {/* Interactive Transcript Lines if shown */}
                  <AnimatePresence>
                    {showTranscript && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-zinc-900/90 rounded-2xl p-3 text-xs space-y-2 border border-white/10 max-h-48 overflow-y-auto custom-scrollbar"
                      >
                        <div className="flex gap-2">
                          <span className="text-rose-400 font-mono">0:00</span>
                          <span className="text-zinc-300">শুভ শক্তির জয়গানে, উৎসবের রঙে আনন্দ...</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="text-rose-400 font-mono">0:12</span>
                          <span className="text-zinc-300">স্টার জলসা পরিবারের পক্ষ থেকে শুভেচ্ছা...</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="text-rose-400 font-mono">0:24</span>
                          <span className="text-zinc-300">পূজোর রঙিন মুহূর্ত ও পারিবারিক মিলনমেলা...</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Summarize the video Button (Matches Screenshot pill) */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsSummarizing(true);
                      setTimeout(() => {
                        setVideoSummary(`✨ Video Summary: "${title}" celebrates festive harmony, family reunions, and festive joy by ${channel}. Featuring traditional arrangements and seasonal greetings.`);
                        setIsSummarizing(false);
                        onShowToast?.('✨ Summary generated for video', 'success');
                      }, 400);
                    }}
                    className="w-full bg-[#242424] hover:bg-[#2c2c2c] text-white border border-white/10 rounded-2xl py-3 px-4 flex items-center justify-center gap-2 text-sm font-medium cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <Sparkles size={16} className={`text-zinc-300 ${isSummarizing ? 'animate-spin' : ''}`} />
                    <span>{isSummarizing ? 'Summarizing...' : 'Summarize the video'}</span>
                  </button>

                  {/* Generated AI Summary */}
                  {videoSummary && (
                    <div className="p-3 bg-zinc-900/80 rounded-2xl border border-white/10 text-xs text-zinc-200 leading-relaxed mt-2">
                      <p>{videoSummary}</p>
                    </div>
                  )}
                </div>

                {/* Video Details Section (Matches Screenshot 2) */}
                <div className="pt-2 pb-6 space-y-2.5">
                  <h3 className="text-base font-bold text-white">Video details</h3>
                  <div className="space-y-2 text-xs text-zinc-300">
                    <div className="flex items-center justify-between py-1 border-b border-white/5">
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Calendar size={15} />
                        <span>Date</span>
                      </div>
                      <span className="text-white font-medium">Oct 18, 2026</span>
                    </div>

                    <div className="flex items-center justify-between py-1 border-b border-white/5">
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Play size={15} />
                        <span>Views</span>
                      </div>
                      <span className="text-white font-medium">{viewsFormatted}</span>
                    </div>

                    <div className="flex items-center justify-between py-1">
                      <div className="flex items-center gap-2 text-zinc-400">
                        <ThumbsUp size={15} />
                        <span>Likes</span>
                      </div>
                      <span className="text-white font-medium">{likesCount}</span>
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Android Jetpack Media3 (ExoPlayer) Diagnostics & Controller Modal */}
      <AnimatePresence>
        {isMedia3HudOpen && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-zinc-900 border border-emerald-500/30 text-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="bg-zinc-950 p-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    <Bot size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">Android Jetpack Media3 Player</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        ExoPlayer 1.3.1
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      IPTV-Org Live TV Engine • Low Latency & Screen WakeLock
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsMedia3HudOpen(false)}
                  className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Body */}
              <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
                {/* Engine Mode Switcher Bar */}
                <div className="p-3 rounded-2xl bg-zinc-950/70 border border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white block">Active Player Engine</span>
                    <span className="text-[11px] text-zinc-400">
                      {iptvEngine === 'media3' ? 'Android Jetpack Media3 (ExoPlayer)' : 'HLS.js Standard Web Player'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => handleToggleIptvEngine('media3')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        iptvEngine === 'media3' ? 'bg-emerald-600 text-white shadow-xs' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Media3
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleIptvEngine('hls')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        iptvEngine === 'hls' ? 'bg-blue-600 text-white shadow-xs' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      HLS.js
                    </button>
                  </div>
                </div>

                {/* Real-time Diagnostics Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-zinc-950/60 border border-white/10 space-y-1">
                    <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                      <Activity size={13} className="text-emerald-400" />
                      <span>Live Edge Lag</span>
                    </div>
                    <span className="text-base font-bold font-mono text-emerald-400 block">
                      {media3Stats.liveLag}
                    </span>
                    <span className="text-[10px] text-zinc-500">Target live synchronization</span>
                  </div>

                  <div className="p-3 rounded-2xl bg-zinc-950/60 border border-white/10 space-y-1">
                    <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                      <Layers size={13} className="text-blue-400" />
                      <span>Buffer Length</span>
                    </div>
                    <span className="text-base font-bold font-mono text-blue-400 block">
                      {media3Stats.bufferLength}
                    </span>
                    <span className="text-[10px] text-zinc-500">Low-latency live window</span>
                  </div>

                  <div className="p-3 rounded-2xl bg-zinc-950/60 border border-white/10 space-y-1">
                    <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                      <Cpu size={13} className="text-amber-400" />
                      <span>Screen WakeLock</span>
                    </div>
                    <span className={`text-xs font-bold font-mono block ${media3Stats.wakeLock ? 'text-emerald-400' : 'text-zinc-400'}`}>
                      {media3Stats.wakeLock ? 'KEEP SCREEN ON (ACTIVE)' : 'STANDBY'}
                    </span>
                    <span className="text-[10px] text-zinc-500">PlayerView.keepScreenOn</span>
                  </div>

                  <div className="p-3 rounded-2xl bg-zinc-950/60 border border-white/10 space-y-1">
                    <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                      <Radio size={13} className="text-rose-400" />
                      <span>Video Quality</span>
                    </div>
                    <span className="text-xs font-bold font-mono text-rose-400 block">
                      144p Live Saver
                    </span>
                    <span className="text-[10px] text-zinc-500">Ultra-low bandwidth forced</span>
                  </div>
                </div>

                {/* Active Stream URL Card */}
                <div className="p-3 rounded-2xl bg-zinc-950/60 border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="font-semibold uppercase tracking-wider text-[10px]">Active Stream Endpoint</span>
                    <span className="font-mono text-emerald-400 text-[10px]">HLS .m3u8</span>
                  </div>
                  <p className="text-xs font-mono text-zinc-300 break-all select-all bg-black/40 p-2 rounded-xl border border-white/5">
                    {activeHlsUrl || 'No active HLS URL'}
                  </p>
                </div>

                {/* Actions: Open in Android App & Copy Kotlin Code & Copy Gradle */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleOpenInAndroidMedia3}
                    className="py-2.5 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md active:scale-95"
                  >
                    <Smartphone size={14} />
                    <span>Open App</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyMedia3Kotlin}
                    className="py-2.5 px-3 rounded-2xl bg-zinc-800 hover:bg-zinc-750 text-zinc-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-white/10 cursor-pointer transition-all active:scale-95"
                  >
                    <Copy size={14} />
                    <span>Kotlin Code</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyMedia3Dependencies}
                    className="py-2.5 px-3 rounded-2xl bg-zinc-800 hover:bg-zinc-750 text-emerald-400 hover:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 border border-emerald-500/30 cursor-pointer transition-all active:scale-95"
                    title="Copy Media3 Gradle dependencies"
                  >
                    <Cpu size={14} />
                    <span>Media3 Gradle</span>
                  </button>
                </div>
              </div>

              {/* Footer */}
              <div className="p-3 bg-zinc-950 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-400">
                <span className="truncate font-mono">androidx.media3:media3-exoplayer:1.3.1</span>
                <button
                  type="button"
                  onClick={() => setIsMedia3HudOpen(false)}
                  className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Real-Time Indian Language Translator Selection Bottom Sheet */}
      <VideoLanguageTranslatorModal
        isOpen={isOpen && showLanguageTranslatorModal}
        onClose={() => setShowLanguageTranslatorModal(false)}
        selectedLanguage={selectedLanguage}
        onSelectLanguage={handleSelectLanguage}
        isVoiceDubbingEnabled={isVoiceDubbingEnabled}
        onToggleVoiceDubbing={handleToggleVoiceDubbing}
      />
    </div>
  );
};
